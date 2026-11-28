/**
 * ECOSAR backend — Google Apps Script web app (bound to a Google Sheet).
 *
 * What it does
 *   POST  type:"order"   -> validates, saves a row in the "Orders" tab, emails the owner
 *   POST  type:"review"  -> saves a row in "Reviews" (Status = Pending), emails the owner
 *   POST  type:"contact" -> saves a row in "Messages", emails the owner
 *   GET   ?action=reviews -> returns ONLY reviews whose Status is "Approved" (public data only)
 *
 * The Google Sheet is the owner's dashboard: change a Status dropdown to approve a review
 * or mark an order Confirmed / Dispatched / Delivered. Nothing private is ever sent back to
 * the website, except the approved reviews' name, city, product, rating, text and date.
 *
 * Setup: see README.md in this folder. Edit ONLY the CONFIG block, then run setup() once.
 */

var CONFIG = {
  OWNER_EMAIL: "",                       // <-- where alerts go, e.g. "owner@gmail.com"
  SHEET_ID: "",                          // <-- ONLY needed if this script was NOT opened from the sheet via Extensions > Apps Script.
                                         //     Copy the long ID from the sheet URL: docs.google.com/spreadsheets/d/<THIS PART>/edit
  TIMEZONE: "Asia/Karachi",
  ALLOWED_PAYMENTS: ["cod", "bank", "online"], // payment ids the site may send (must match config.js)
  MAX_ORDERS_PER_PHONE_PER_HOUR: 5,
  MAX_ITEMS_PER_ORDER: 20,
  // Delivery rules. MUST match "delivery" in the website's js/config.js (the server re-checks every order).
  // Tip: open tools/sync-backend.html on your site to generate this block automatically.
  DELIVERY: { flatRate: 400, freeAbove: 6000, cityRates: { "Chakwal": 200, "Karachi": 400, "Rawalpindi": 350, "Kamra": 350 } },
  REVIEWS_CACHE_SECONDS: 60              // approved reviews are cached briefly to stay fast
};

// Starting catalogue = the products and bundles in the website's config.js. Loaded into the Products tab by
// setup() / resetProducts(). Columns: id, name, size, price (PKR), inStock.
var PRODUCT_SEED = [
  ["ecosar-500ml", "ECOSAR Mustard Cooking Oil", "500 ml", 400, true],
  ["ecosar-1l", "ECOSAR Mustard Cooking Oil", "1 litre", 800, true],
  ["ecosar-2.8l", "ECOSAR Mustard Cooking Oil", "2.8 litre", 2300, true],
  ["ecosar-3l", "ECOSAR Mustard Cooking Oil", "3 litre", 2400, true],
  ["ecosar-5l", "ECOSAR Mustard Cooking Oil", "5 litre", 4000, true],
  ["bundle-everyday", "Everyday Kitchen Pack", "Bundle", 1600, true],
  ["bundle-family", "Family Cooking Pack", "Bundle", 3200, true],
  ["bundle-stock", "Stock-Up Pack", "Bundle", 6400, true]
];
var PAYMENT_STATUSES = ["COD", "Awaiting payment", "Proof received", "Paid", "Refunded"];

var SHEETS = {
  orders:   { name: "Orders",   headers: ["Time", "Ref", "Status", "Name", "Phone", "City", "Area", "Address", "Items", "Subtotal", "Delivery", "Total", "Payment", "Notes", "Price check", "Owner alert", "Message customer", "Payment status", "Payment ref"] },
  reviews:  { name: "Reviews",  headers: ["Time", "Status", "Name", "City", "Product", "Rating", "Review", "Verified purchase", "Date"] },
  messages: { name: "Messages", headers: ["Time", "Status", "Name", "Contact", "Message"] },
  products: { name: "Products", headers: ["id", "name", "size", "price", "inStock"] }
};

/* ------------------------------------------------------------------ */
/* Web app entry points                                                */
/* ------------------------------------------------------------------ */

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw) throw userError_("Empty request.");
    if (raw.length > 30000) throw userError_("Request too large.");
    var body;
    try { body = JSON.parse(raw); } catch (err) { throw userError_("Invalid request."); }
    if (!body || typeof body !== "object") throw userError_("Invalid request.");

    // Spam trap: real visitors never see or fill this hidden field.
    var trap = body.website || (body.customer && body.customer.website) || "";
    if (String(trap).trim() !== "") return json_({ ok: true }); // pretend success, store nothing

    lock.waitLock(20000);
    locked = true;

    if (body.type === "order") return json_(handleOrder_(body));
    if (body.type === "review") return json_(handleReview_(body));
    if (body.type === "contact") return json_(handleContact_(body));
    throw userError_("Unknown request type.");
  } catch (err) {
    if (err && err.userFacing) return json_({ ok: false, error: err.message });
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: "Something went wrong on our side. Please try again, or contact us on WhatsApp." });
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (ignore) {} }
  }
}

function doGet(e) {
  try {
    var action = e && e.parameter ? e.parameter.action : "";
    if (action === "reviews") return json_({ ok: true, reviews: approvedReviews_() });
    return json_({ ok: true, service: "ECOSAR backend" });
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: "Unavailable." });
  }
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

function handleOrder_(b) {
  var c = b.customer || {};
  var ref = String(b.ref || "");
  if (!/^ECO-\d{6}-[A-Z0-9]{5}$/.test(ref)) throw userError_("Invalid order reference. Please refresh the page and try again.");

  var name = text_(c.name, 2, 80, "your name");
  var phone = phone_(c.phone);
  var address = text_(c.address, 10, 300, "your delivery address");
  var city = text_(c.city, 2, 60, "your city");
  var area = text_(c.area, 2, 80, "your area");
  var notes = optText_(c.notes, 500);
  var payment = String(c.payment || "");
  if (CONFIG.ALLOWED_PAYMENTS.indexOf(payment) === -1) throw userError_("Please choose a valid payment method.");
  var paymentRef = optText_(c.paymentRef, 60);   // transaction id typed by the customer (not verified)
  // COD is collected on delivery. Every other method is paid manually and checked by the owner.
  var payStatus = payment === "cod" ? "COD" : (paymentRef ? "Proof received" : "Awaiting payment");

  var sheet = sheet_("orders");

  // Retry-safe: if this reference was already saved, return it instead of creating a duplicate.
  var existing = findRow_(sheet, 2, ref);
  if (existing) {
    var row = sheet.getRange(existing, 1, 1, SHEETS.orders.headers.length).getValues()[0];
    return { ok: true, ref: ref, total: Number(row[11]), duplicate: true };
  }

  throttle_("order:" + phone, CONFIG.MAX_ORDERS_PER_PHONE_PER_HOUR, 3600, "Too many orders from this number. Please contact us on WhatsApp.");

  // Items & prices
  var items = b.items;
  if (!items || !items.length || items.length > CONFIG.MAX_ITEMS_PER_ORDER) throw userError_("Your cart is empty or invalid.");
  var catalogue = catalogue_();
  var check = [];
  var subtotal = 0;
  var lines = [];
  items.forEach(function (it) {
    var id = String(it.id || "");
    if (!/^[a-z0-9.-]{1,40}$/.test(id)) throw userError_("Invalid item in cart.");
    var qty = Math.floor(Number(it.qty));
    if (!(qty >= 1 && qty <= 99)) throw userError_("Invalid quantity in cart.");
    var unit, label;
    if (catalogue) {
      var p = catalogue[id];
      if (!p) throw userError_("An item in your cart is no longer available. Please refresh the page.");
      if (!p.inStock) throw userError_((p.name + " " + p.size).trim() + " is currently out of stock.");
      unit = p.price;
      label = (p.name + " " + p.size).trim();
      if (Number(it.unitPrice) !== unit) check.push(id + ": price corrected to Rs. " + unit + " (site sent " + Number(it.unitPrice) + ")");
    } else {
      unit = Number(it.unitPrice);
      if (!(unit >= 0 && unit <= 1000000)) throw userError_("Invalid price in cart.");
      label = text_(((it.name || id) + " " + (it.size || "")).trim(), 1, 120, "item name");
    }
    subtotal += unit * qty;
    lines.push(qty + " x " + label + " @ Rs. " + unit + " = Rs. " + (unit * qty));
  });

  var delivery = expectedDelivery_(subtotal, city);
  if (Number(b.delivery) !== delivery) check.push("delivery corrected to Rs. " + delivery + " (site sent " + Number(b.delivery) + ")");
  var total = subtotal + delivery;
  if (Number(b.total) !== total) check.push("total corrected to Rs. " + total + " (site sent " + Number(b.total) + ")");
  var priceCheck = catalogue
    ? (check.length ? "CHECK: " + check.join("; ") : "Prices and delivery verified")
    : "NOT verified (Products tab is empty) - confirm prices with customer" + (check.length ? "; " + check.join("; ") : "");

  var now = new Date();
  var waText = "Assalam-o-Alaikum " + name.split(" ")[0] + "! This is ECOSAR. We have received your order " + ref +
    " (total Rs. " + total + "). We will confirm delivery details shortly. Thank you!";
  var waUrl = "https://wa.me/" + waDigits_(phone) + "?text=" + encodeURIComponent(waText);

  sheet.appendRow([
    now, ref, "New", cell_(name), phone, cell_(city), cell_(area), cell_(address), cell_(lines.join("\n")),
    subtotal, delivery, total, payment, cell_(notes), priceCheck, "", "", payStatus, cell_(paymentRef)
  ]);
  var rowNum = sheet.getLastRow();
  sheet.getRange(rowNum, 17).setFormula('=HYPERLINK("' + waUrl + '","WhatsApp customer")');

  var emailed = notify_(
    "New ECOSAR order " + ref + " - Rs. " + total,
    "<h2>New order " + esc_(ref) + "</h2>" +
    "<p><b>" + esc_(name) + "</b><br>Phone: " + esc_(phone) + "<br>" + esc_(address) + ", " + esc_(area) + ", " + esc_(city) + "</p>" +
    "<pre style='font-family:inherit'>" + esc_(lines.join("\n")) + "</pre>" +
    "<p>Subtotal Rs. " + subtotal + " + delivery Rs. " + delivery + " = <b>Rs. " + total + "</b><br>Payment: <b>" + esc_(payment) + "</b> &mdash; " + esc_(payStatus) + (paymentRef ? " (customer reference: " + esc_(paymentRef) + ")" : "") + "</p>" +
    (payment !== "cod" ? "<p><b>Action:</b> wait for the customer's payment receipt on WhatsApp, check it in your bank/wallet app, then set <i>Payment status</i> to <b>Paid</b> in the Orders sheet.</p>" : "") +
    (notes ? "<p>Notes: " + esc_(notes) + "</p>" : "") +
    "<p><i>" + esc_(priceCheck) + "</i></p>" +
    "<p><a href='" + waUrl + "'>Confirm to the customer on WhatsApp</a> &middot; <a href='" + sheetUrl_() + "'>Open orders sheet</a></p>"
  );
  sheet.getRange(rowNum, 16).setValue(emailed ? "Sent" : "Email failed / not configured");

  return { ok: true, ref: ref, total: total, paymentStatus: payStatus };
}

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

function handleReview_(b) {
  var name = text_(b.name, 2, 60, "your name");
  var city = optText_(b.city, 60);
  var textv = text_(b.text, 10, 1000, "your review");
  if (b.consent !== true) throw userError_("Consent is required to publish a review.");
  var product = String(b.product || "");
  if (product && !/^[a-z0-9.-]{1,40}$/.test(product)) throw userError_("Invalid product.");
  var ratingRaw = b.rating === "" || b.rating == null ? "" : Number(b.rating);
  if (ratingRaw !== "" && !(ratingRaw >= 1 && ratingRaw <= 5 && Math.floor(ratingRaw) === ratingRaw)) throw userError_("Invalid rating.");

  throttle_("review:" + name.toLowerCase(), 3, 3600, "You have submitted several reviews recently. Please try again later.");

  var sheet = sheet_("reviews");
  var now = new Date();
  sheet.appendRow([now, "Pending", cell_(name), cell_(city), product, ratingRaw, cell_(textv), "", Utilities.formatDate(now, CONFIG.TIMEZONE, "yyyy-MM-dd")]);

  notify_(
    "New ECOSAR review awaiting approval",
    "<h2>New review (Pending)</h2><p><b>" + esc_(name) + "</b>" + (city ? ", " + esc_(city) : "") + " &middot; " + esc_(product) +
    (ratingRaw !== "" ? " &middot; " + ratingRaw + "/5" : "") + "</p><p>" + esc_(textv) + "</p>" +
    "<p>To publish it, open the <a href='" + sheetUrl_() + "'>Reviews sheet</a> and set Status to <b>Approved</b>. " +
    "Tick Verified purchase only if you have confirmed the order.</p>"
  );
  return { ok: true };
}

function approvedReviews_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get("approved_reviews");
  if (hit) return JSON.parse(hit);
  var sheet = sheet_("reviews");
  var n = sheet.getLastRow() - 1;
  var out = [];
  if (n > 0) {
    var rows = sheet.getRange(2, 1, n, SHEETS.reviews.headers.length).getValues();
    rows.forEach(function (r) {
      if (String(r[1]).trim().toLowerCase() !== "approved") return;
      var rating = Number(r[5]);
      out.push({
        name: String(r[2]), city: String(r[3]), product: String(r[4]),
        rating: rating >= 1 && rating <= 5 ? rating : null,
        text: String(r[6]), date: String(r[8] instanceof Date ? Utilities.formatDate(r[8], CONFIG.TIMEZONE, "yyyy-MM-dd") : r[8]),
        verified: r[7] === true || String(r[7]).toLowerCase() === "true" || String(r[7]).toLowerCase() === "yes"
      });
    });
  }
  out.reverse();            // newest first
  out = out.slice(0, 100);
  cache.put("approved_reviews", JSON.stringify(out), CONFIG.REVIEWS_CACHE_SECONDS);
  return out;
}

/* ------------------------------------------------------------------ */
/* Contact messages                                                    */
/* ------------------------------------------------------------------ */

function handleContact_(b) {
  var name = text_(b.name, 2, 80, "your name");
  var contact = text_(b.contact, 3, 120, "your phone or email");
  var message = text_(b.message, 5, 1500, "your message");
  throttle_("contact:" + contact.toLowerCase(), 5, 3600, "You have sent several messages recently. Please try again later.");

  var sheet = sheet_("messages");
  sheet.appendRow([new Date(), "New", cell_(name), cell_(contact), cell_(message)]);

  var reply = "";
  var digits = contact.replace(/[\s\-()]/g, "");
  if (/^(\+92|0092|92|0)?3\d{9}$/.test(digits)) reply = "<a href='https://wa.me/" + waDigits_(phone_(digits)) + "'>Reply on WhatsApp</a>";
  else if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) reply = "<a href='mailto:" + esc_(contact) + "'>Reply by email</a>";
  notify_(
    "New ECOSAR website message from " + name,
    "<h2>New message</h2><p><b>" + esc_(name) + "</b> (" + esc_(contact) + ")</p><p>" + esc_(message).replace(/\n/g, "<br>") + "</p><p>" + reply + " &middot; <a href='" + sheetUrl_() + "'>Open sheet</a></p>"
  );
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* One-time setup — run this once from the Apps Script editor          */
/* ------------------------------------------------------------------ */

function setup() {
  var ss = ss_();
  var props = PropertiesService.getScriptProperties();
  props.setProperty("SHEET_ID", ss.getId());   // lets the deployed web app find this sheet
  Object.keys(SHEETS).forEach(function (k) {
    var def = SHEETS[k];
    var sh = ss.getSheetByName(def.name) || ss.insertSheet(def.name);
    // Always (re)write the header row: safe, and adds any new columns after an update.
    sh.getRange(1, 1, 1, def.headers.length).setValues([def.headers]).setFontWeight("bold").setBackground("#244B32").setFontColor("#FFFFFF");
    sh.setFrozenRows(1);
  });
  dropdown_("orders", 3, ["New", "Confirmed", "Dispatched", "Delivered", "Cancelled"]);
  dropdown_("orders", 18, PAYMENT_STATUSES);
  dropdown_("reviews", 2, ["Pending", "Approved", "Rejected"]);
  dropdown_("reviews", 8, ["Yes", "No"]);
  dropdown_("messages", 2, ["New", "Replied"]);

  if (sheet_("products").getLastRow() < 2) writeProducts_();
  var first = ss.getSheetByName("Sheet1");
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);

  // One test email, so Google asks for mail permission now and not on the first customer order.
  if (CONFIG.OWNER_EMAIL && !props.getProperty("SETUP_MAIL_SENT")) {
    MailApp.sendEmail(CONFIG.OWNER_EMAIL, "ECOSAR backend is set up", "Your ECOSAR order, review and contact backend is ready. Next step: deploy it as a Web app.");
    props.setProperty("SETUP_MAIL_SENT", "1");
  }
  console.log("Setup complete. Now deploy as a Web app (or deploy a New version if you already have one).");
}

// Overwrites the Products tab with PRODUCT_SEED (the catalogue in this file). Run it after editing PRODUCT_SEED.
function resetProducts() {
  writeProducts_();
  console.log("Products tab reset from PRODUCT_SEED.");
}

function writeProducts_() {
  var sh = sheet_("products");
  var old = sh.getLastRow() - 1;
  if (old > 0) sh.getRange(2, 1, old, 5).clearContent();
  sh.getRange(2, 1, PRODUCT_SEED.length, 5).setValues(PRODUCT_SEED);
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function userError_(msg) { var e = new Error(msg); e.userFacing = true; return e; }

// Finds the spreadsheet: the one this script is attached to, else CONFIG.SHEET_ID, else the ID saved by setup().
function ss_() {
  var active = null;
  try { active = SpreadsheetApp.getActiveSpreadsheet(); } catch (ignore) {}
  if (active) return active;
  var id = CONFIG.SHEET_ID || PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (!id) throw new Error("This script is not linked to a spreadsheet. Set CONFIG.SHEET_ID (the ID from your Google Sheet's URL) and save.");
  return SpreadsheetApp.openById(id);
}

function sheet_(key) {
  var def = SHEETS[key];
  var sh = ss_().getSheetByName(def.name);
  if (!sh) throw new Error("Sheet '" + def.name + "' is missing. Run setup() once from the Apps Script editor.");
  return sh;
}
function sheetUrl_() { return ss_().getUrl(); }

function findRow_(sheet, col, value) {
  var last = sheet.getLastRow();
  if (last < 2) return 0;
  var vals = sheet.getRange(2, col, last - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) if (String(vals[i][0]) === value) return i + 2;
  return 0;
}

// Returns { id: {name,size,price,inStock} } from the Products tab, or null if the tab is empty.
function catalogue_() {
  var sh = ss_().getSheetByName(SHEETS.products.name);
  if (!sh || sh.getLastRow() < 2) return null;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
  var map = {}, count = 0;
  rows.forEach(function (r) {
    var id = String(r[0]).trim();
    var price = Number(r[3]);
    if (!id || !(price >= 0)) return;
    map[id] = { name: String(r[1]), size: String(r[2]), price: price, inStock: String(r[4]).toLowerCase() !== "false" };
    count++;
  });
  return count ? map : null;
}

function text_(v, min, max, label) {
  var s = clean_(v);
  if (s.length < min) throw userError_("Please enter " + label + ".");
  if (s.length > max) throw userError_("Text is too long for " + label + ".");
  return s;
}
function optText_(v, max) {
  var s = clean_(v);
  if (s.length > max) throw userError_("Text is too long.");
  return s;
}
function clean_(v) {
  return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
}
// Stops spreadsheet formula injection: text starting with = + - @ is stored as plain text.
function cell_(v) {
  var s = String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}
function esc_(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
}
// Pakistani mobile -> 03XXXXXXXXX
function phone_(v) {
  var d = String(v == null ? "" : v).replace(/[\s\-()+]/g, "");
  if (d.indexOf("0092") === 0) d = "0" + d.slice(4);
  else if (d.indexOf("92") === 0) d = "0" + d.slice(2);
  else if (d.charAt(0) !== "0") d = "0" + d;
  if (!/^03\d{9}$/.test(d)) throw userError_("Please enter a valid Pakistani mobile number, e.g. 0300 1234567.");
  return d;
}
// Same rule as the website: free above a threshold, else a per-city rate, else the flat rate.
function expectedDelivery_(subtotal, city) {
  var d = CONFIG.DELIVERY;
  if (subtotal <= 0) return 0;
  if (d.freeAbove != null && subtotal >= d.freeAbove) return 0;
  var keys = Object.keys(d.cityRates || {});
  for (var i = 0; i < keys.length; i++) if (keys[i].toLowerCase() === String(city).toLowerCase()) return d.cityRates[keys[i]];
  return d.flatRate;
}
function waDigits_(phone03) { return "92" + phone03.slice(1); }

// Allows at most `limit` hits per key per `seconds`. Called inside the script lock.
function throttle_(key, limit, seconds, message) {
  var cache = CacheService.getScriptCache();
  var k = "t:" + key.slice(0, 200);
  var n = Number(cache.get(k) || 0);
  if (n >= limit) throw userError_(message);
  cache.put(k, String(n + 1), seconds);
}

// Email the owner. Never throws: a mail problem must not lose the order.
function notify_(subject, html) {
  if (!CONFIG.OWNER_EMAIL) return false;
  try {
    MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: subject, htmlBody: html, name: "ECOSAR Website" });
    return true;
  } catch (err) {
    console.error("Email failed: " + err);
    return false;
  }
}

function dropdown_(key, col, values) {
  var sh = sheet_(key);
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(false).build();
  sh.getRange(2, col, 1000, 1).setDataValidation(rule);
}
