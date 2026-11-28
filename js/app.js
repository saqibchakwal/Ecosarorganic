/* ECOSAR — shared site logic. No build step required. */
(function () {
  "use strict";
  var C = window.ECOSAR;
  var DEMO = !!C.demoMode;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var fmt = function (n) { return "Rs. " + Number(n).toLocaleString("en-PK"); };
  var P = function (id) { return C.products.filter(function (p) { return p.id === id; })[0]; };
  var B = function (id) { return C.bundles.filter(function (b) { return b.id === id; })[0]; };
  var R = function (id) { return C.recipes.filter(function (r) { return r.id === id; })[0]; };
  var param = function (k) { return new URLSearchParams(location.search).get(k); };

  /* ---------- backend (Google Apps Script web app, see backend/README.md) ---------- */
  // Each form uses its own endpoint if set, otherwise the single backendUrl.
  function endpoint(kind) { return C[kind + "Endpoint"] || C.backendUrl || ""; }
  // Apps Script cannot answer CORS preflight requests, so we send a "simple" request
  // (Content-Type: text/plain) that contains JSON. The server parses it as JSON.
  function post(kind, data) {
    var url = endpoint(kind);
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 25000);
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(Object.assign({ type: kind }, data)),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      clearTimeout(timer);
      if (!j || !j.ok) { var e = new Error((j && j.error) || "Request failed"); e.server = !!(j && j.error); throw e; }
      return j;
    }, function (err) { clearTimeout(timer); throw err; });
  }
  function failText(err, fallback) { return err && err.server ? esc(err.message) : fallback; }
  // Hidden spam-trap field: real visitors never fill it; bots usually do.
  var HP = '<div aria-hidden="true" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden"><label>Leave this field empty<input name="website" tabindex="-1" autocomplete="off"></label></div>';

  /* ---------- icons ---------- */
  var ICONS = {
    press: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21h16M6 17h12M8 17V9h8v8M12 3v6M9 6l3 3 3-3"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.8-8 11-8 11z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.5 11h10L20 7H6"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
    flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3v6L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1l-6-11V3"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5a8 8 0 01-11.8 7L4 20l1.5-4.1A8 8 0 1120 11.5z"/><path d="M9 9.5c0 3 2.500 5.500 5.500 5.500l1.200-1.300-1.800-.9-.8.700c-1-.4-1.900-1.300-2.300-2.300l.7-.8-.9-1.800z"/></svg>'
  };

  /* ---------- placeholder bottle illustration ---------- */
 function bottle(vol) {
    return '<div class="bottle-container">' +
        '<img class="bottle" src="assets/products/3L.png" alt="ECOSAR cold pressed mustard oil ' + esc(vol || "3L") + '">' +
        '<p>' + esc(vol || "") + '</p>' +
    '</div>';
}
  function pImg(p, i) {
    var src = p.images && p.images[i || 0];
    return src ? '<img src="' + esc(src) + '" alt="' + esc(p.name + " " + p.size) + ' bottle" loading="lazy" width="400" height="400">' : bottle(p.size);
  }

  /* ---------- cart ---------- */
  var KEY = "ecosar_cart_v1";
  var pendingRef = null; // reused if the same order is retried, so the server can ignore duplicates
  var Cart = {
    get: function () { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } },
    save: function (items) { pendingRef = null; try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} Cart.badge(); },
    add: function (id, qty) {
      var it = Cart.get(), f = it.filter(function (x) { return x.id === id; })[0];
      if (f) f.qty = Math.min(99, f.qty + qty); else it.push({ id: id, qty: qty });
      Cart.save(it);
    },
    set: function (id, qty) {
      var it = Cart.get().map(function (x) { return x.id === id ? { id: id, qty: Math.max(1, Math.min(99, qty)) } : x; });
      Cart.save(it);
    },
    remove: function (id) { Cart.save(Cart.get().filter(function (x) { return x.id !== id; })); },
    clear: function () { Cart.save([]); },
    count: function () { return Cart.get().reduce(function (n, x) { return n + x.qty; }, 0); },
    badge: function () {
      var n = Cart.count();
      $$("[data-cart-count]").forEach(function (b) { b.textContent = n; b.hidden = n === 0; });
    },
    resolve: function (id) {
      if (id.indexOf("bundle-") === 0) {
        var b = B(id); if (!b) return null;
        return { id: id, name: b.name, size: "Bundle", price: b.price, inStock: b.inStock, bundle: b,
          desc: b.items.map(function (i) { var p = P(i.id); return i.qty + " × " + (p ? p.size : i.id); }).join(", ") };
      }
      var p = P(id); if (!p) return null;
      return { id: id, name: p.name, size: p.size, price: p.price, inStock: p.inStock, product: p, desc: p.size };
    },
    lines: function () {
      return Cart.get().map(function (x) { var r = Cart.resolve(x.id); return r ? Object.assign({ qty: x.qty }, r) : null; }).filter(Boolean);
    },
    subtotal: function () { return Cart.lines().reduce(function (s, l) { return s + (l.price || 0) * l.qty; }, 0); },
    shipping: function (city) {
      var d = C.delivery, sub = Cart.subtotal();
      if (sub === 0) return 0;
      if (d.freeAbove != null && sub >= d.freeAbove) return 0;
      if (city && d.cityRates) { var k = Object.keys(d.cityRates).filter(function (x) { return x.toLowerCase() === String(city).toLowerCase(); })[0]; if (k !== undefined && d.cityRates[k] != null) return d.cityRates[k]; }
      return d.flatRate || 0;
    }
  };

  /* ---------- helpers ---------- */
  function waNumber() { return String(C.contact.whatsapp || "").replace(/\D/g, ""); }
  function waLink(msg) {
    var n = waNumber();
    if (!n) return "contact.html?wa=missing";
    return "https://wa.me/" + n + "?text=" + encodeURIComponent(msg || C.contact.whatsappMessage);
  }
  function toast(msg) {
    var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3200);
  }
  function priceHTML(p) {
    if (p.price == null) return '<span class="price">Price on request</span>';
    var s = '<span class="price">' + fmt(p.price) + (p.compareAt && p.compareAt > p.price ? "<s>" + fmt(p.compareAt) + "</s>" : "") + "</span>";
    if (DEMO && !p.priceConfirmed) s += ' <span class="tag demo">Demo price</span>';
    return s;
  }
  function stockTag(p) { return p.inStock ? '<span class="tag">In stock</span>' : '<span class="tag out">Out of stock</span>'; }
  function pageUrl(file) { return (C.siteUrl ? C.siteUrl.replace(/\/$/, "") + "/" : "") + file; }
  function shown(item) { return DEMO || item.confirmed !== false; }

  /* ---------- modal ---------- */
  var lastFocus = null;
  function openModal(html, cls) {
    closeModal(true);
    lastFocus = document.activeElement;
    var back = document.createElement("div"); back.className = "modal-back"; back.id = "modal";
    back.innerHTML = '<div class="modal ' + (cls || "") + '" role="dialog" aria-modal="true"><button class="icon-btn modal-x" data-close aria-label="Close dialog">' + ICONS.close + "</button>" + html + "</div>";
    document.body.appendChild(back);
    document.body.style.overflow = "hidden";
    var x = $(".modal-x", back); x && x.focus();
    return back;
  }
  function closeModal(silent) {
    var m = $("#modal"); if (!m) return;
    m.remove(); document.body.style.overflow = "";
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- header / footer ---------- */
  var NAV = [["Home", "index.html", "home"], ["Shop Oil", "shop.html", "shop"], ["Our Story", "story.html", "story"], ["Cold-Press Process", "process.html", "process"], ["Recipes", "recipes.html", "recipes"], ["Reviews", "reviews.html", "reviews"], ["Contact", "contact.html", "contact"]];
  
function logoHTML() {
    return (
        (C.brand.logo
            ? '<img class="brand-logo" src="' + esc(C.brand.logo) +
              '" alt="ECOSAR logo">'
            : '') +
        '<span class="wordmark">' +
            'ECOSAR' +
            '<small>' + esc(C.brand.slogan || 'The Taste of Home') + '</small>' +
        '</span>'
    );
}

  function renderChrome() {
    var page = document.body.getAttribute("data-page");
    var a = $("#site-announce");
    if (a && C.announcement) { a.className = "announce"; a.textContent = C.announcement; }
    else if (a) a.remove();
    var h = $("#site-header");
    if (h) {
      h.className = "header";
      h.innerHTML = '<div class="container header-in"><a class="logo" href="index.html" aria-label="ECOSAR home">' + logoHTML() + "</a>" +
        '<nav class="nav" id="nav" aria-label="Main">' + NAV.map(function (n) {
          return '<a href="' + n[1] + '"' + (n[2] === page ? ' aria-current="page"' : "") + ">" + n[0] + "</a>";
        }).join("") + "</nav>" +
        '<div class="hdr-actions"><button class="icon-btn" data-search aria-label="Search">' + ICONS.search + "</button>" +
        '<a class="icon-btn" href="cart.html" aria-label="Shopping cart">' + ICONS.cart + '<span class="badge" data-cart-count hidden>0</span></a>' +
        '<a class="btn btn-primary btn-sm hdr-shop" href="shop.html">Shop Now</a>' +
        '<button class="icon-btn burger" id="burger" aria-label="Open menu" aria-expanded="false" aria-controls="nav">' + ICONS.menu + "</button></div></div>";
      var setH = function () { document.documentElement.style.setProperty("--hh", h.getBoundingClientRect().bottom + "px"); };
      setH(); window.addEventListener("resize", setH);
      $("#burger").addEventListener("click", function () {
        var open = $("#nav").classList.toggle("open"); setH();
        this.setAttribute("aria-expanded", open); this.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      });
    }
    var f = $("#site-footer");
    if (f) {
      f.className = "footer";
      var ct = C.contact, so = C.social;
      var socials = [["Instagram", so.instagram], ["Facebook", so.facebook], ["YouTube", so.youtube], ["TikTok", so.tiktok]].filter(function (s) { return s[1]; });
      var pays = C.payments.filter(function (p) { return p.enabled; }).map(function (p) { return p.label; });
      f.innerHTML = '<div class="container"><div class="f-grid">' +
        '<div><a class="logo" href="index.html" style="display:flex">' + logoHTML() + '</a><p style="margin-top:1rem;font-weight:600;color:#fff">' + esc(C.brand.slogan) + "</p><p>" + esc(C.brand.description) + "</p></div>" +
        "<div><h4>Shop</h4>" + C.products.map(function (p) { return '<a href="product.html?id=' + p.id + '">' + esc(p.size) + "</a>"; }).join("") + '<a href="shop.html">All products</a></div>' +
        '<div><h4>Explore</h4><a href="story.html">Our Story</a><a href="process.html">Cold-Press Process</a><a href="recipes.html">Recipes</a><a href="reviews.html">Customer Reviews</a><a href="faq.html">FAQs</a></div>' +
        '<div><h4>Customer Care</h4><a href="contact.html">Contact Us</a><a href="' + waLink() + '" data-wa>WhatsApp</a><a href="policy.html?p=shipping">Shipping Policy</a><a href="policy.html?p=returns">Return &amp; Replacement Policy</a><a href="policy.html?p=privacy">Privacy Policy</a><a href="policy.html?p=terms">Terms &amp; Conditions</a></div>' +
        '</div><div class="f-bottom"><div>' +
        (ct.phone ? "Phone: " + esc(ct.phone) + " · " : "") + (ct.email ? "Email: " + esc(ct.email) + " · " : "") + (ct.address ? esc(ct.address) : "") +
        (socials.length ? "<br>" + socials.map(function (s) { return '<a style="display:inline;margin-right:1rem" href="' + esc(s[1]) + '" rel="noopener" target="_blank">' + s[0] + "</a>"; }).join("") : "") +
        "</div><div>" + (pays.length ? "Payment accepted: " + esc(pays.join(", ")) + "<br>" : "") + "© " + new Date().getFullYear() + " ECOSAR. All rights reserved.</div></div></div>";
    }
    if (!$(".fab-wa")) {
      var w = document.createElement("a"); w.className = "fab-wa"; w.href = waLink(); w.setAttribute("data-wa", ""); w.setAttribute("aria-label", "Chat with ECOSAR on WhatsApp");
      w.target = "_blank"; w.rel = "noopener"; w.innerHTML = ICONS.wa; document.body.appendChild(w);
    }
    Cart.badge();
  }

  /* ---------- section renderers ---------- */
  var S = {};

  S.hero = function () {
    var img = C.images.hero;
    return '<section class="hero"><div class="container hero-grid"><div class="hero-copy">' +
      '<p class="eyebrow reveal">Cold-Pressed Mustard Cooking Oil</p>' +
      '<h1 class="reveal d2">The Taste of Home, in Every Drop.</h1>' +
      '<p class="lead reveal d2">Discover ECOSAR Cold-Pressed Mustard Cooking Oil — inspired by the mustard fields of Chakwal and made for the meals that bring families together.</p>' +
      '<div class="btns reveal d3"><a class="btn btn-primary" href="shop.html">Shop ECOSAR Oil</a><a class="btn btn-ghost" href="process.html">Discover Our Process</a></div></div>' +
      '<div class="hero-art">' + (img ? '<img class="hero-img" src="' + esc(img) + '" alt="ECOSAR mustard oil bottle on a wooden kitchen surface with mustard flowers" width="600" height="750" fetchpriority="high">'
        : bottle("1 litre") + '<div class="hero-bowl" aria-hidden="true"></div>' + (DEMO ? '<div class="demo-note" style="position:absolute;bottom:-6px">Illustration placeholder — add real photography in config.js</div>' : "")) +
      '</div></div><a class="scroll" href="#trust" aria-label="Scroll to content"><span></span></a></section>';
  };

  S.trust = function () {
    return '<section class="section" id="trust" style="padding:2.5rem 0"><div class="container"><div class="trust">' +
      C.trust.map(function (t) { return '<div class="trust-item"><div class="ic">' + ICONS[t.icon] + "</div><h3>" + esc(t.title) + "</h3><p>" + esc(t.text) + "</p></div>"; }).join("") +
      "</div></div></section>";
  };

  function productCard(p) {
    var disabled = !p.inStock || p.price == null;
    return '<article class="card"><a class="p-img" href="product.html?id=' + p.id + '" aria-label="' + esc(p.name + " " + p.size) + '">' + pImg(p) + "</a>" +
      '<div class="p-body"><span class="p-size">' + esc(p.size) + '</span><h3><a href="product.html?id=' + p.id + '">' + esc(p.name) + "</a></h3>" +
      "<div>" + priceHTML(p) + "</div><div>" + stockTag(p) + "</div>" +
      '<div class="p-row"><div class="qty"><button type="button" data-qty="-1" aria-label="Decrease quantity">−</button><input type="number" min="1" max="99" value="1" aria-label="Quantity" inputmode="numeric"><button type="button" data-qty="1" aria-label="Increase quantity">+</button></div>' +
      '<button class="btn btn-green btn-sm" style="flex:1" data-add="' + p.id + '"' + (disabled ? " disabled" : "") + ">Add to Cart</button></div>" +
      '<div class="p-links"><a href="product.html?id=' + p.id + '">View Details</a><button type="button" data-quick="' + p.id + '">Quick view</button></div></div></article>';
  }
  S.products = function (el) {
    var lim = +el.getAttribute("data-limit") || 99;
    var head = el.hasAttribute("data-nohead") ? "" : '<div class="section-head"><p class="eyebrow">Shop</p><h2>Our Mustard Oil</h2><p>Choose the bottle size that fits your kitchen. Prices are in PKR.</p></div>';
    return '<section class="section"><div class="container">' + head + '<div class="grid grid-4 scroller" id="product-grid">' + C.products.slice(0, lim).map(productCard).join("") + "</div></div></section>";
  };

  S.story = function () {
    var img = C.images.story;
    return '<section class="section alt"><div class="container split"><div><p class="eyebrow">Our Story</p><h2>Rooted in the Land. Made for Your Home.</h2>' +
      "<p>ECOSAR is inspired by the mustard fields and food traditions of Chakwal, Pakistan. We believe the ingredients that enter your kitchen deserve care, honesty, and attention. Our mission is to bring the familiar character of mustard cooking oil to everyday Pakistani meals while building a brand grounded in quality, transparency, and trust.</p>" +
      '<a class="btn btn-green" href="story.html">Learn Our Story</a></div>' +
      '<div class="photo">' + (img ? '<img src="' + esc(img) + '" alt="Mustard fields near Chakwal" loading="lazy" width="640" height="512">' : '<span class="ph-label">' + (DEMO ? "Placeholder — add real photos of Chakwal mustard fields" : "Chakwal, Pakistan") + "</span>") + "</div></div></section>";
  };

  S.process = function (el) {
    var full = el.hasAttribute("data-full");
    return '<section class="section"><div class="container"><div class="section-head"><p class="eyebrow">Cold-Press Process</p><h2>How ECOSAR Oil Is Made</h2><p>From seed to bottle, in four simple stages.</p></div>' +
      (DEMO && !C.processConfirmed ? '<div class="notice">Draft captions — replace with ECOSAR\'s actual process in config.js and set <code>processConfirmed: true</code>. Hidden warning in production.</div>' : "") +
      '<ol class="steps" style="list-style:none;margin:0;padding-left:0">' + C.process.map(function (s) {
        return '<li class="step"><div class="photo">' + (s.img ? '<img src="' + esc(s.img) + '" alt="' + esc(s.title) + '" loading="lazy" width="400" height="300">' : '<span class="ph-label">' + (DEMO ? "Photo slot" : esc(s.title)) + "</span>") + '</div><div class="n">' + s.n + "</div><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></li>";
      }).join("") + "</ol>" +
      '<div class="btns" style="justify-content:center;margin-top:2rem"><button class="btn btn-primary" data-video="v2">Watch Our Process</button>' + (full ? "" : '<a class="btn btn-ghost" href="process.html">Full process</a>') + "</div></div></section>";
  };

  function videoThumb(v) {
    var r = v.ratio === "9:16";
    return '<button class="vcard" data-video="' + v.id + '" aria-label="Play video: ' + esc(v.title) + '"><div class="vthumb' + (r ? " r916" : "") + '">' +
      (v.poster ? '<img src="' + esc(v.poster) + '" alt="" loading="lazy">' : "") + '<span class="play">' + ICONS.play + "</span>" +
      (v.type === "none" && DEMO ? '<span class="slot">Video slot — not yet supplied</span>' : "") + (v.duration ? '<span class="dur">' + esc(v.duration) + "</span>" : "") +
      '</div><div class="vbody"><span class="tag">' + esc(v.cat) + "</span><h3 style='margin-top:.5rem'>" + esc(v.title) + "</h3><p>" + esc(v.desc) + "</p></div></button>";
  }
  S.videos = function () {
    var vids = C.videos.filter(function (v) { return DEMO || v.type !== "none"; });
    if (!vids.length) return "";
    return '<section class="section alt"><div class="container"><div class="section-head"><p class="eyebrow">Watch</p><h2>See the Care Behind Every Bottle</h2><p>Short films from the fields, the press and real kitchens.</p></div><div class="vgrid scroller">' + vids.map(videoThumb).join("") + "</div></div></section>";
  };

  function playerHTML(v) {
    var cls = v.ratio === "9:16" ? "r916" : "";
    if (v.type === "youtube" && v.src) return '<div class="vplayer ' + cls + '"><iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.src) + '?rel=0&autoplay=1" title="' + esc(v.title) + '" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>';
    if (v.type === "mp4" && v.src) return '<div class="vplayer ' + cls + '"><video controls playsinline preload="none"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : "") + ' src="' + esc(v.src) + '"' + (v.captions ? "" : "") + '>' + (v.captions ? '<track kind="captions" src="' + esc(v.captions) + '" srclang="en" label="English" default>' : "") + '</video></div>';
    return '<div class="vplayer ' + cls + '"><div class="vfallback"><div><p><strong>Video coming soon</strong></p><p>This video slot has not been filled yet. Add a YouTube ID or MP4 path in config.js.</p></div></div></div>';
  }
  function openVideo(id) {
    var v = C.videos.filter(function (x) { return x.id === id; })[0] || (C.customerVideos || []).filter(function (x) { return x.id === id; })[0];
    if (!v) return;
    var m = openModal("<h3 style='padding-right:3rem'>" + esc(v.title || v.name) + "</h3>" + playerHTML(v) + (v.desc ? "<p class='meta' style='margin-top:.8rem'>" + esc(v.desc) + "</p>" : ""));
    var vid = $("video", m);
    if (vid) vid.addEventListener("error", function () { vid.parentNode.innerHTML = '<div class="vfallback"><p>Sorry, this video could not be loaded.</p></div>'; }, true);
  }

  S.why = function () {
    var rows = C.why.filter(shown);
    return '<section class="section"><div class="container"><div class="section-head"><p class="eyebrow">Why ECOSAR</p><h2>Know What Goes Into Your Kitchen.</h2><p>Questions worth asking about any cooking oil — and how we answer them.</p></div><div class="table-wrap"><table class="cmp"><thead><tr><th scope="col">What to look for</th><th scope="col">Ask any supplier</th><th scope="col">ECOSAR</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><th scope="row">' + esc(r.criterion) + "</th><td>" + esc(r.ask) + '</td><td class="eco">' + (r.confirmed ? esc(r.ecosar) : (DEMO ? esc(r.ecosar) + ' <span class="tag demo">To confirm</span>' : "Ask us on WhatsApp for details.")) + "</td></tr>"; }).join("") +
      "</tbody></table></div></div></section>";
  };

  function stars(n) { return n ? '<div class="stars" role="img" aria-label="' + n + ' out of 5 stars">' + "★".repeat(n) + "☆".repeat(5 - n) + "</div>" : ""; }
  function reviewCard(r) {
    var p = r.product && P(r.product);
    return '<article class="card rev">' + (r.demo ? '<span class="tag demo">DEMO placeholder — not a real review</span>' : "") + stars(r.rating) +
      "<blockquote>“" + esc(r.text) + "”</blockquote>" + '<div class="who"><strong>' + esc(r.name) + "</strong>" + (r.city ? ", " + esc(r.city) : "") + (p ? " · " + esc(p.size) : "") + (r.date ? " · " + esc(r.date) : "") + (r.verified ? ' <span class="verified">Verified purchase</span>' : "") + "</div></article>";
  }
  function allReviews(productId) {
    var list = C.reviews.slice();
    if (DEMO) list = list.concat(C.demoReviews.map(function (r) { return Object.assign({ demo: true }, r); }));
    return productId ? list.filter(function (r) { return r.product === productId; }) : list;
  }
  S.reviews = function (el) {
    var preview = el.hasAttribute("data-preview");
    var vids = (C.customerVideos || []);
    var list = allReviews(); if (preview) list = list.slice(0, 3);
    var out = '<section class="section alt"><div class="container"><div class="section-head"><p class="eyebrow">Reviews</p><h2>Real Kitchens. Real Experiences.</h2><p>Discover what ECOSAR customers say about ordering, packaging, and bringing mustard oil into their kitchens.</p></div>';
    if (!preview) {
      out += '<h3 class="subhead">Customer video testimonials</h3>';
      out += vids.length ? '<div class="grid grid-3 scroller">' + vids.map(function (v, i) { v.id = v.id || "cv" + i; v.title = v.name + (v.city ? ", " + v.city : ""); return '<div class="card">' + videoThumb(Object.assign({ cat: "Customer", desc: "“" + (v.quote || "") + "”" }, v)) + "</div>"; }).join("") + "</div>"
        : '<div class="empty">' + (DEMO ? "Demo slot — customer video testimonials (with consent) will appear here." : "Customer videos are coming soon.") + "</div>";
      out += '<h3 class="subhead">Written reviews</h3>';
    }
    out += list.length ? '<div class="grid grid-3 scroller">' + list.map(reviewCard).join("") + "</div>" : '<div class="empty">Be the first to share your ECOSAR experience.</div>';
    if (!preview) out += '<h3 class="subhead">Customer voices</h3><div class="empty">WhatsApp feedback, customer photos and short audio testimonials appear here once customers have given consent. Private details are always removed.</div>';
    out += '<div class="btns" style="justify-content:center;margin-top:2rem">' + (preview ? '<a class="btn btn-ghost" href="reviews.html">All reviews</a>' : "") + '<a class="btn btn-green" href="reviews.html#share">Share Your Experience</a></div></div></section>';
    return out;
  };

  function recipeCard(r) {
    return '<article class="card"><a href="recipe.html?id=' + r.id + '" class="recipe-img" aria-label="' + esc(r.title) + '">' + (r.img ? '<img src="' + esc(r.img) + '" alt="' + esc(r.title) + '" loading="lazy" width="480" height="360">' : "<span>" + (DEMO ? "Food photo slot" : esc(r.cat)) + "</span>") + '</a><div class="p-body"><span class="tag">' + esc(r.cat) + "</span><h3><a href='recipe.html?id=" + r.id + "' style='text-decoration:none'>" + esc(r.title) + '</a></h3><p style="margin:0;color:var(--muted);font-size:.93rem">' + esc(r.desc) + '</p><p class="meta" style="margin:0">' + esc(r.time) + '</p><a class="btn btn-ghost btn-sm" href="recipe.html?id=' + r.id + '" style="margin-top:auto">View recipe</a></div></article>';
  }
  S.recipes = function (el) {
    var lim = +el.getAttribute("data-limit") || 99;
    var cats = ["All"].concat(C.recipes.map(function (r) { return r.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
    return '<section class="section"><div class="container"><div class="section-head"><p class="eyebrow">Recipes</p><h2>Made for the Meals That Bring Us Together.</h2><p>Everyday kitchen inspiration with mustard oil.</p></div>' +
      (lim === 99 ? '<div class="filters" role="group" aria-label="Recipe categories">' + cats.map(function (c, i) { return '<button class="chip" data-cat="' + esc(c) + '" aria-pressed="' + (i === 0) + '">' + esc(c) + "</button>"; }).join("") + "</div>" : "") +
      (DEMO ? '<div class="notice">Editorial draft recipes — cook and verify each before publishing. Add food photographs in config.js.</div>' : "") +
      '<div class="grid grid-3 scroller" id="recipe-grid">' + C.recipes.slice(0, lim).map(recipeCard).join("") + "</div>" +
      (lim !== 99 ? '<div class="btns" style="justify-content:center;margin-top:2rem"><a class="btn btn-ghost" href="recipes.html">All recipes</a></div>' : "") + "</div></section>";
  };

  S.bundles = function () {
    return '<section class="section alt"><div class="container"><div class="section-head"><p class="eyebrow">Packs</p><h2>Choose the Pack That Fits Your Kitchen.</h2><p>Bundles of our most popular sizes.</p></div><div class="grid grid-3 scroller">' + C.bundles.map(function (b) {
      var sum = b.items.reduce(function (s, i) { var p = P(i.id); return s + (p && p.price ? p.price * i.qty : 0); }, 0);
      var save = sum - b.price;
      return '<article class="card bundle"><h3>' + esc(b.name) + '</h3><p style="margin:0;color:var(--muted)">' + esc(b.blurb) + "</p><ul>" + b.items.map(function (i) { var p = P(i.id); return "<li>" + i.qty + " × " + esc(p ? p.name + " " + p.size : i.id) + "</li>"; }).join("") + "</ul>" +
        '<div><span class="price">' + fmt(b.price) + "</span>" + (DEMO ? ' <span class="tag demo">Demo price</span>' : "") + "</div>" + (save > 0 ? '<div class="save">You save ' + fmt(save) + "</div>" : "") +
        '<button class="btn btn-green" data-add="' + b.id + '" data-q="1"' + (b.inStock ? "" : " disabled") + ">Shop Bundle</button></article>";
    }).join("") + "</div></div></section>";
  };

  S.faq = function (el) {
    var lim = +el.getAttribute("data-limit") || 99;
    var list = C.faqs.filter(shown).slice(0, lim);
    return '<section class="section"><div class="container" style="max-width:820px"><div class="section-head"><p class="eyebrow">FAQ</p><h2>Frequently Asked Questions</h2></div><div class="faq">' +
      list.map(function (f) { return "<details><summary>" + esc(f.q) + '</summary><div class="ans">' + esc(f.a) + (f.confirmed === false && DEMO ? ' <span class="tag demo">Owner to confirm</span>' : "") + "</div></details>"; }).join("") + "</div>" +
      '<p style="text-align:center;margin-top:1.5rem">' + (lim !== 99 ? '<a class="btn btn-ghost" href="faq.html">All FAQs</a> ' : "") + 'See also: <a href="policy.html?p=shipping">Shipping</a> · <a href="policy.html?p=returns">Returns</a> · <a href="policy.html?p=privacy">Privacy</a> · <a href="policy.html?p=terms">Terms</a></p></div></section>';
  };

  S.social = function () {
    var so = C.social, posts = so.posts || [];
    var links = [["Instagram", so.instagram], ["Facebook", so.facebook], ["YouTube", so.youtube], ["TikTok", so.tiktok]].filter(function (l) { return l[1]; });
    if (!posts.length && !links.length && !DEMO) return "";
    var tiles = posts.length ? posts.map(function (p) { return '<a class="social-tile" href="' + esc(p.url) + '" target="_blank" rel="noopener"><img src="' + esc(p.img || p.poster) + '" alt="' + esc(p.alt || "ECOSAR social post") + '" loading="lazy" width="200" height="200"></a>'; }).join("")
      : ["Product photos", "Mustard fields", "Cooking clips", "Customer feedback", "Packaging", "Behind the scenes"].map(function (t) { return '<div class="social-tile">' + t + "<br>(slot)</div>"; }).join("");
    return '<section class="section alt"><div class="container"><div class="section-head"><p class="eyebrow">Social</p><h2>Follow the ECOSAR Journey</h2></div>' + (posts.length || DEMO ? '<div class="social-grid">' + tiles + "</div>" : "") +
      '<div class="btns" style="justify-content:center;margin-top:1.5rem">' + (links.length ? links.map(function (l) { return '<a class="btn btn-ghost btn-sm" href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + l[0] + "</a>"; }).join("") : (DEMO ? '<span class="meta">Add social profile URLs in config.js</span>' : "")) + "</div></div></section>";
  };

  S.cta = function () {
    return '<section class="section"><div class="container"><div class="final"><div class="final-in"><div><h2>Bring the Taste of Home to Your Kitchen.</h2><p>Explore ECOSAR Cold-Pressed Mustard Cooking Oil and find the pack that fits your family.</p><div class="btns"><a class="btn btn-primary" href="shop.html">Shop Now</a><a class="btn btn-light" href="' + waLink() + '" data-wa target="_blank" rel="noopener">Order on WhatsApp</a></div></div><div>' + bottle("ECOSAR") + "</div></div></div></div></section>";
  };

  S.pagehead = function (el) {
    return '<div class="page-head"><div class="container"><div class="crumbs"><a href="index.html">Home</a> / ' + esc(el.getAttribute("data-title")) + "</div><h1>" + esc(el.getAttribute("data-title")) + "</h1>" + (el.getAttribute("data-sub") ? '<p style="max-width:640px;margin:0 auto;color:var(--muted)">' + esc(el.getAttribute("data-sub")) + "</p>" : "") + "</div></div>";
  };

  S.about = function () {
    return '<section class="section"><div class="container prose"><h2>Why ECOSAR began</h2><p>Add the owner\'s real story here: why ECOSAR was established and what inspired it.</p>' +
      "<h2>Chakwal and mustard</h2><p>ECOSAR is inspired by the mustard-growing region of Chakwal and the food traditions of Pakistani homes.</p>" +
      "<h2>Careful extraction</h2><p>Describe the actual production and packaging practices here — only what ECOSAR genuinely does.</p>" +
      "<h2>Honest product information</h2><p>We share sizes, prices, storage guidance and policies openly, and we only publish claims we can stand behind.</p>" +
      "<h2>The people behind ECOSAR</h2><p>" + (DEMO ? "Add approved founder and team photographs and bios here." : "") + "</p>" +
      "<h2>Our vision</h2><p>Add the long-term vision for ECOSAR here.</p>" +
      '<div class="btns"><a class="btn btn-green" href="shop.html">Shop ECOSAR</a><a class="btn btn-ghost" href="process.html">See the process</a></div></div></section>';
  };

  /* ---------- pages with their own logic ---------- */
  function mountProduct(el) {
    var p = P(param("id")) || C.products[0];
    document.title = p.name + " " + p.size + " | ECOSAR – The Taste of Home";
    var md = $('meta[name="description"]'); if (md) md.content = p.description;
    var disabled = !p.inStock || p.price == null;
    var waMsg = "Assalam-o-Alaikum ECOSAR! I would like to order: " + p.name + " " + p.size + ".";
    var imgs = (p.images && p.images.length) ? p.images : [null];
    var html = '<section class="section"><div class="container"><div class="crumbs"><a href="index.html">Home</a> / <a href="shop.html">Shop</a> / ' + esc(p.size) + '</div><div class="pd"><div>' +
      '<div class="gallery-main" id="gmain" tabindex="0" role="button" aria-label="Zoom image">' + pImg(p, 0) + "</div>" +
      (imgs.length > 1 ? '<div class="thumbs">' + imgs.map(function (s, i) { return '<button data-thumb="' + i + '" aria-label="Image ' + (i + 1) + '"' + (i === 0 ? ' aria-current="true"' : "") + '><img src="' + esc(s) + '" alt="" loading="lazy"></button>'; }).join("") + "</div>" : "") +
      "</div><div><p class='eyebrow'>ECOSAR · " + esc(p.size) + "</p><h1 style='font-size:2.2rem'>" + esc(p.name) + " — " + esc(p.size) + "</h1><div>" + priceHTML(p) + "</div><p style='margin-top:.6rem'>" + stockTag(p) + "</p><p>" + esc(p.description) + "</p>" +
      '<div class="p-row" style="margin:1.2rem 0"><div class="qty"><button type="button" data-qty="-1" aria-label="Decrease quantity">−</button><input type="number" min="1" max="99" value="1" aria-label="Quantity"><button type="button" data-qty="1" aria-label="Increase quantity">+</button></div><button class="btn btn-green" style="flex:1" data-add="' + p.id + '"' + (disabled ? " disabled" : "") + ">Add to Cart</button></div>" +
      '<div class="btns"><button class="btn btn-primary" data-buy="' + p.id + '"' + (disabled ? " disabled" : "") + '>Buy Now</button><a class="btn btn-wa" data-wa target="_blank" rel="noopener" href="' + waLink(waMsg) + '">Order on WhatsApp</a></div>' +
      '<ul class="facts"><li><span>Size</span><span>' + esc(p.size) + "</span></li><li><span>Origin</span><span>Inspired by Chakwal, Pakistan</span></li><li><span>Process</span><span>Cold-pressed</span></li><li><span>Best before</span><span>" + (p.bestBefore ? esc(p.bestBefore) : "Printed on the bottle") + "</span></li><li><span>Batch</span><span>" + (p.batch ? esc(p.batch) : (DEMO ? "Not yet supplied" : "Printed on the bottle")) + "</span></li></ul>" +
      '<div class="faq"><details open><summary>Storage</summary><div class="ans">' + esc(p.storage) + "</div></details><details><summary>Extraction &amp; sourcing</summary><div class=\"ans\">" + (C.processConfirmed || !DEMO ? "Cold-pressed mustard oil inspired by Chakwal. See our <a href='process.html'>process page</a>." : "Owner to confirm sourcing and extraction details. See the <a href='process.html'>process page</a>.") + "</div></details><details><summary>Packaging &amp; delivery</summary><div class=\"ans\">" + (C.delivery.estimate ? "Delivery: " + esc(C.delivery.estimate) + ". " : "") + 'Delivery charges are calculated at checkout. See the <a href="policy.html?p=shipping">shipping policy</a>.</div></details></div>' +
      "</div></div></div></section>";
    var rv = allReviews(p.id);
    html += '<section class="section alt"><div class="container"><h2>Customer reviews</h2>' + (rv.length ? '<div class="grid grid-3">' + rv.map(reviewCard).join("") + "</div>" : '<div class="empty">No reviews for this size yet. <a href="reviews.html#share">Share your experience</a>.</div>') + "</div></section>";
    html += '<section class="section"><div class="container"><h2>Related products</h2><div class="grid grid-3">' + C.products.filter(function (x) { return x.id !== p.id; }).slice(0, 3).map(productCard).join("") + "</div></div></section>";
    el.innerHTML = html;
    var g = $("#gmain");
    g.addEventListener("click", function () { g.classList.toggle("zoom"); });
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); g.classList.toggle("zoom"); } });
    $$("[data-thumb]").forEach(function (b) { b.addEventListener("click", function () { g.innerHTML = pImg(p, +b.getAttribute("data-thumb")); $$("[data-thumb]").forEach(function (x) { x.removeAttribute("aria-current"); }); b.setAttribute("aria-current", "true"); }); });
    // structured data (real prices only)
    if (!DEMO && p.price != null) addLD("ld-product", { "@context": "https://schema.org", "@type": "Product", name: p.name + " " + p.size, description: p.description, brand: { "@type": "Brand", name: "ECOSAR" }, offers: { "@type": "Offer", priceCurrency: "PKR", price: String(p.price), availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: location.href } });
  }
  function addLD(id, obj) {
    var old = document.getElementById(id); if (old) old.remove();
    var s = document.createElement("script"); s.type = "application/ld+json"; s.id = id; s.textContent = JSON.stringify(obj); document.head.appendChild(s);
  }

  function mountRecipe(el) {
    var r = R(param("id")) || C.recipes[0];
    document.title = r.title + " | ECOSAR Recipes";
    var p = r.product && P(r.product);
    el.innerHTML = '<section class="section"><div class="container prose"><div class="crumbs"><a href="index.html">Home</a> / <a href="recipes.html">Recipes</a> / ' + esc(r.title) + "</div><span class='tag'>" + esc(r.cat) + "</span><h1 style='margin-top:.6rem'>" + esc(r.title) + "</h1><p>" + esc(r.desc) + "</p><p class='meta'>" + esc(r.time) + " · Serves " + esc(r.serves) + "</p>" +
      (DEMO ? '<div class="notice">Draft recipe — please cook and verify before publishing.</div>' : "") +
      "<h2>Ingredients</h2><ul class='clean'>" + r.ingredients.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul><h2>Method</h2><ol class='clean'>" + r.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol><h2>Serving suggestion</h2><p>" + esc(r.serving) + "</p><p class='meta'><strong>Food safety:</strong> " + esc(r.safety) + "</p>" +
      (p ? '<a class="btn btn-green" href="product.html?id=' + p.id + '">Shop ECOSAR ' + esc(p.size) + "</a>" : "") + "</div></section>";
  }

  function mountPolicy(el) {
    var pol = C.policies[param("p")] || C.policies.shipping;
    document.title = pol.title + " | ECOSAR";
    el.innerHTML = '<div class="page-head"><div class="container"><div class="crumbs"><a href="index.html">Home</a> / ' + esc(pol.title) + "</div><h1>" + esc(pol.title) + '</h1></div></div><section class="section"><div class="container prose">' + pol.body.map(function (b) { return "<p>" + esc(b) + "</p>"; }).join("") +
      (DEMO ? '<div class="notice">Placeholder text — edit in config.js → policies.</div>' : "") + "</div></section>";
  }

  /* ----- cart & checkout page ----- */
  var submitting = false;
  function mountCart(el) {
    var lines = Cart.lines();
    if (!lines.length) {
      el.innerHTML = '<section class="section"><div class="container"><div class="empty"><h2>Your cart is empty</h2><p>Browse our mustard oil sizes and add your favourites.</p><a class="btn btn-green" href="shop.html">Shop ECOSAR Oil</a></div></div></section>';
      return;
    }
    var pays = C.payments.filter(function (p) { return p.enabled; });
    el.innerHTML = '<section class="section"><div class="container"><h1 style="font-size:2.2rem">Your cart</h1><div class="cart-grid"><div><div class="card">' +
      lines.map(function (l) {
        return '<div class="line"><div class="mini">' + bottle(l.bundle ? "Pack" : l.size) + '</div><div><h3>' + esc(l.name) + " — " + esc(l.size) + '</h3><div class="meta">' + esc(l.desc) + " · " + (l.price == null ? "Price on request" : fmt(l.price)) + '</div><button class="rm" data-remove="' + l.id + '">Remove</button></div><div class="qty" data-line="' + l.id + '"><button type="button" data-lq="-1" aria-label="Decrease quantity">−</button><input type="number" min="1" max="99" value="' + l.qty + '" aria-label="Quantity"><button type="button" data-lq="1" aria-label="Increase quantity">+</button></div></div>';
      }).join("") + '</div><div class="card" style="margin-top:1.5rem;padding:1.5rem"><h2 style="font-size:1.5rem">Delivery details</h2><div id="co-msg" role="alert" aria-live="polite"></div>' +
      '<form id="checkout" novalidate>' + HP + '<div class="form-row"><div class="field"><label for="f-name">Full name</label><input id="f-name" name="name" autocomplete="name" required><div class="err">Please enter your full name.</div></div><div class="field"><label for="f-phone">Mobile number</label><input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="03XX XXXXXXX" required><div class="err">Enter a valid Pakistani mobile number, e.g. 0300 1234567.</div></div></div>' +
      '<div class="field"><label for="f-addr">Delivery address</label><textarea id="f-addr" name="address" autocomplete="street-address" required></textarea><div class="err">Please enter your full delivery address.</div></div>' +
      '<div class="form-row"><div class="field"><label for="f-city">City</label><select id="f-city" name="city" required><option value="">Select city</option>' + C.delivery.cities.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("") + '</select><div class="err">Please select your city.</div></div><div class="field"><label for="f-area">Area / locality</label><input id="f-area" name="area" required><div class="err">Please enter your area.</div></div></div>' +
      '<div class="field"><label for="f-notes">Order notes (optional)</label><textarea id="f-notes" name="notes"></textarea></div>' +
      '<div class="field"><label for="f-pay">Payment method</label><select id="f-pay" name="payment" required>' + (pays.length ? pays.map(function (p) { return '<option value="' + p.id + '">' + esc(p.label) + "</option>"; }).join("") : '<option value="">No payment method configured</option>') + '</select><div class="err">Please choose a payment method.</div></div><div id="pay-extra"></div>' +
      '<div class="btns"><button class="btn btn-green" type="submit" id="co-submit">Place order</button><a class="btn btn-wa" id="co-wa" target="_blank" rel="noopener" href="#">Send order via WhatsApp</a></div><p class="meta" style="margin-top:.8rem">Opening WhatsApp does not confirm an order — ECOSAR confirms it once it receives and acknowledges your message.</p></form></div></div>' +
      '<aside class="card summary" aria-label="Order summary"><h2 style="font-size:1.4rem">Order summary</h2><div id="sum"></div></aside></div></div></section>';
    updateSummary();
    $("#f-city").addEventListener("change", updateSummary);
    $("#f-pay").addEventListener("change", payExtra); payExtra();
    $("#checkout").addEventListener("submit", submitOrder);
    $("#co-wa").addEventListener("click", function (e) {
      var f = readForm(); var v = validate(f, true);
      if (!v) { e.preventDefault(); return; }
      if (!waNumber()) { e.preventDefault(); toast("WhatsApp number is not configured yet."); return; }
      this.href = waLink(orderSummary(f, null));
    });
  }
  function updateSummary() {
    var city = $("#f-city") ? $("#f-city").value : "";
    var sub = Cart.subtotal(), ship = Cart.shipping(city);
    $("#sum").innerHTML = '<div class="sum-row"><span>Subtotal</span><span>' + fmt(sub) + '</span></div><div class="sum-row"><span>Delivery</span><span>' + (ship === 0 ? "Free" : fmt(ship)) + '</span></div><div class="sum-row total"><span>Total</span><span>' + fmt(sub + ship) + "</span></div>" +
      (city ? "" : '<p class="meta">Delivery is calculated using the default rate until you choose a city.</p>') + (DEMO ? '<p class="meta"><span class="tag demo">Demo prices &amp; delivery</span></p>' : "");
  }
  function readForm() {
    var f = {}; $$("#checkout [name]").forEach(function (i) { f[i.name] = i.value.trim(); }); return f;
  }
  function validate(f, quiet) {
    var ok = true;
    var phone = (f.phone || "").replace(/[\s\-()]/g, "");
    var rules = { name: f.name.length >= 2, phone: /^(\+92|0092|92|0)?3\d{9}$/.test(phone), address: f.address.length >= 10, city: !!f.city, area: f.area.length >= 2, payment: !!f.payment };
    Object.keys(rules).forEach(function (k) {
      var inp = $('#checkout [name="' + k + '"]'); if (!inp) return;
      inp.parentNode.classList.toggle("invalid", !rules[k]); inp.setAttribute("aria-invalid", !rules[k]);
      if (!rules[k]) { if (ok) inp.focus(); ok = false; }
    });
    if (Cart.lines().some(function (l) { return !l.inStock || l.price == null; })) { msg("bad", "An item in your cart is unavailable. Please remove it to continue."); ok = false; }
    return ok;
  }
  function msg(kind, text) { var m = $("#co-msg"); if (m) m.innerHTML = '<div class="notice ' + kind + '">' + text + "</div>"; }
  function orderRef() { var d = new Date(); return "ECO-" + d.getFullYear().toString().slice(2) + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2) + "-" + (Math.random().toString(36) + "00000").slice(2, 7).toUpperCase(); }
  function orderSummary(f, ref) {
    var ship = Cart.shipping(f.city), sub = Cart.subtotal();
    return "Assalam-o-Alaikum ECOSAR! I would like to place an order" + (ref ? " (Ref " + ref + ")" : "") + ":\n" +
      Cart.lines().map(function (l) { return "• " + l.qty + " × " + l.name + " " + l.size + " — " + fmt((l.price || 0) * l.qty); }).join("\n") +
      "\nSubtotal: " + fmt(sub) + "\nDelivery: " + (ship ? fmt(ship) : "Free") + "\nTotal: " + fmt(sub + ship) +
      "\n\nName: " + f.name + "\nPhone: " + f.phone + "\nAddress: " + f.address + ", " + f.area + ", " + f.city + (f.notes ? "\nNotes: " + f.notes : "");
  }
  /* ----- payment method help (shown under the payment selector) ----- */
  // Any method other than cash on delivery is "manual": the customer pays, sends the receipt
  // on WhatsApp, and the owner marks the order Paid in the Orders sheet after checking it.
  function payExtra() {
    var sel = $("#f-pay"), box = $("#pay-extra"); if (!sel || !box) return;
    var m = C.payments.filter(function (p) { return p.id === sel.value; })[0];
    if (!m || m.id === "cod") { box.innerHTML = ""; return; }
    box.innerHTML = '<div class="notice">' + (m.details ? "<strong>Payment details:</strong><br>" + esc(m.details).replace(/\n/g, "<br>") : "Payment details will be shared with you on WhatsApp after you place the order.") +
      "<br>Your order is confirmed after ECOSAR verifies your payment.</div>" +
      '<div class="field"><label for="f-payref">Transaction ID / reference (optional — only if you have already paid)</label><input id="f-payref" name="paymentRef" maxlength="60" autocomplete="off"></div>';
  }
  function orderDone(f, ref, total, method) {
    var manual = method.id !== "cod";
    var receiptMsg = "Assalam-o-Alaikum ECOSAR! I have placed order " + ref + " (total " + fmt(total) + "). I am sending my payment receipt here.";
    return '<section class="section"><div class="container prose" style="text-align:center"><div class="notice ok"><h1 style="font-size:2rem">Thank you, ' + esc(f.name.split(" ")[0]) + '!</h1><p>Your order has been received. Your order reference is <strong>' + esc(ref) + "</strong>. ECOSAR will contact you on " + esc(f.phone) + " to confirm it.</p></div>" +
      "<p>Total: <strong>" + fmt(total) + "</strong> (" + esc(method.label) + ")</p>" +
      (manual
        ? '<div class="notice"><strong>Next step: complete your payment.</strong><br>' + (method.details ? esc(method.details).replace(/\n/g, "<br>") : "ECOSAR will share the payment details with you on WhatsApp.") + "<br>Please send your payment receipt on WhatsApp with reference <strong>" + esc(ref) + "</strong>. Your order is confirmed after the payment is verified.</div>" +
          '<p><a class="btn btn-wa" data-wa target="_blank" rel="noopener" href="' + waLink(receiptMsg) + '">Send payment receipt on WhatsApp</a></p>'
        : "<p>Please keep the amount ready — you pay in cash when the parcel is delivered.</p>") +
      '<a class="btn btn-green" href="shop.html">Continue shopping</a></div></section>';
  }
  function submitOrder(e) {
    e.preventDefault();
    if (submitting) return;
    var f = readForm(); if (!validate(f)) return;
    if (!endpoint("order")) {
      msg("bad", "<strong>Online order submission is not set up yet.</strong> Your order has NOT been placed. Please use “Send order via WhatsApp”, or contact us directly.");
      return;
    }
    var ref = pendingRef || (pendingRef = orderRef()), btn = $("#co-submit");
    submitting = true; btn.disabled = true; btn.textContent = "Placing order…";
    var website = f.website || ""; delete f.website;
    var ship = Cart.shipping(f.city), sub = Cart.subtotal();
    var payload = { ref: ref, website: website, customer: f, items: Cart.lines().map(function (l) { return { id: l.id, name: l.name, size: l.size, qty: l.qty, unitPrice: l.price }; }), subtotal: sub, delivery: ship, total: sub + ship, currency: "PKR", createdAt: new Date().toISOString() };
    post("order", payload)
      .then(function (res) {
        var finalRef = res.ref || ref, total = res.total != null ? res.total : payload.total;
        var method = C.payments.filter(function (p) { return p.id === f.payment; })[0] || { id: f.payment, label: f.payment };
        Cart.clear();
        $("main").innerHTML = orderDone(f, finalRef, total, method);
        window.scrollTo(0, 0);
        submitting = false;
      })
      .catch(function (err) {
        submitting = false; btn.disabled = false; btn.textContent = "Place order";
        if (err && err.server) pendingRef = null; // the server rejected this order; a corrected retry is a new attempt
        msg("bad", failText(err, "We couldn't confirm that your order was received. Please check your connection and try again — it is safe to retry, duplicates are ignored. Or send it via WhatsApp."));
      });
  }

  /* ----- review + contact forms ----- */
  function mountReviewForm(el) {
    el.innerHTML = '<section class="section" id="share"><div class="container prose"><h2>Share Your Experience</h2><p>Tell us about ordering, packaging and cooking with ECOSAR. Reviews are published only after approval, and only with your consent.</p><div id="rv-msg" role="alert" aria-live="polite"></div>' +
      '<form id="rv-form" novalidate>' + HP + '<div class="form-row"><div class="field"><label for="r-name">Display name</label><input id="r-name" name="name" required><div class="err">Please enter a name.</div></div><div class="field"><label for="r-city">City (optional)</label><input id="r-city" name="city"></div></div>' +
      '<div class="form-row"><div class="field"><label for="r-prod">Product purchased</label><select id="r-prod" name="product">' + C.products.map(function (p) { return '<option value="' + p.id + '">' + esc(p.size) + "</option>"; }).join("") + '</select></div><div class="field"><label for="r-rate">Rating (optional)</label><select id="r-rate" name="rating"><option value="">No rating</option><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></div></div>' +
      '<div class="field"><label for="r-text">Your review</label><textarea id="r-text" name="text" required></textarea><div class="err">Please write a few words about your experience.</div></div>' +
      '<div class="field"><label><input type="checkbox" name="consent" id="r-consent" style="width:auto;min-height:0"> I agree that ECOSAR may publish this review with the name above.</label><div class="err">Consent is required to publish a review.</div></div>' +
      '<button class="btn btn-green" type="submit" id="rv-submit">Submit review</button></form></div></section>';
    var busy = false;
    $("#rv-form").addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var fm = e.target, d = {}; $$("[name]", fm).forEach(function (i) { d[i.name] = i.type === "checkbox" ? i.checked : i.value.trim(); });
      var ok = true;
      [["name", d.name.length > 1], ["text", d.text.length > 9], ["consent", d.consent]].forEach(function (c) { var i = $('[name="' + c[0] + '"]', fm); i.closest(".field").classList.toggle("invalid", !c[1]); if (!c[1]) ok = false; });
      if (!ok) return;
      var m = $("#rv-msg");
      if (!endpoint("review")) { m.innerHTML = '<div class="notice bad">Review submission is not set up yet, so your review has NOT been sent. ' + (waNumber() ? '<a href="' + waLink("Review for ECOSAR (" + d.product + ", rating " + (d.rating || "n/a") + ") from " + d.name + ": " + d.text) + '" target="_blank" rel="noopener">Send it to us on WhatsApp instead</a>.' : "") + "</div>"; return; }
      busy = true; var btn = $("#rv-submit"); btn.disabled = true; btn.textContent = "Sending…";
      post("review", d)
        .then(function () { m.innerHTML = '<div class="notice ok">Thank you! Your review has been received and will appear once ECOSAR has approved it.</div>'; fm.reset(); })
        .catch(function (err) { m.innerHTML = '<div class="notice bad">' + failText(err, "Sorry, we could not send your review. Please check your connection and try again.") + "</div>"; })
        .then(function () { busy = false; btn.disabled = false; btn.textContent = "Submit review"; });
    });
  }
  function mountContact(el) {
    var ct = C.contact;
    el.innerHTML = '<section class="section"><div class="container split" style="align-items:start"><div><h2>Get in touch</h2>' +
      (param("wa") === "missing" ? '<div class="notice bad">The WhatsApp number has not been configured yet. Please use the form or the details below.</div>' : "") +
      (DEMO && !ct.whatsapp && !ct.phone && !ct.email ? '<div class="notice">Add contact details in config.js → contact.</div>' : "") +
      "<ul class='clean' style='list-style:none;padding:0'>" + (ct.phone ? "<li><strong>Phone:</strong> " + esc(ct.phone) + "</li>" : "") + (ct.email ? "<li><strong>Email:</strong> " + esc(ct.email) + "</li>" : "") + (ct.address ? "<li><strong>Address:</strong> " + esc(ct.address) + "</li>" : "") + (ct.hours ? "<li><strong>Hours:</strong> " + esc(ct.hours) + "</li>" : "") + "</ul>" +
      '<a class="btn btn-wa" data-wa target="_blank" rel="noopener" href="' + waLink() + '">Chat on WhatsApp</a></div>' +
      '<div class="card" style="padding:1.5rem"><div id="ct-msg" role="alert" aria-live="polite"></div><form id="ct-form" novalidate>' + HP + '<div class="field"><label for="c-name">Name</label><input id="c-name" name="name" required><div class="err">Please enter your name.</div></div><div class="field"><label for="c-contact">Phone or email</label><input id="c-contact" name="contact" required><div class="err">Please tell us how to reach you.</div></div><div class="field"><label for="c-msg">Message</label><textarea id="c-msg" name="message" required></textarea><div class="err">Please write a message.</div></div><button class="btn btn-green" type="submit" id="ct-submit">Send message</button></form></div></div></section>';
    var busy = false;
    $("#ct-form").addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var fm = e.target, d = {}; $$("[name]", fm).forEach(function (i) { d[i.name] = i.value.trim(); });
      var ok = true; ["name", "contact", "message"].forEach(function (k) { var bad = d[k].length < 2; $('[name="' + k + '"]', fm).closest(".field").classList.toggle("invalid", bad); if (bad) ok = false; });
      if (!ok) return; var m = $("#ct-msg");
      if (!endpoint("contact")) { m.innerHTML = '<div class="notice bad">The contact form is not connected yet, so your message has NOT been sent. ' + (waNumber() ? '<a href="' + waLink("Hi ECOSAR, I'm " + d.name + " (" + d.contact + "). " + d.message) + '" target="_blank" rel="noopener">Send it via WhatsApp</a>.' : "Please use the phone or email details above.") + "</div>"; return; }
      busy = true; var btn = $("#ct-submit"); btn.disabled = true; btn.textContent = "Sending…";
      post("contact", d)
        .then(function () { m.innerHTML = '<div class="notice ok">Thank you — we\'ll get back to you soon.</div>'; fm.reset(); })
        .catch(function (err) { m.innerHTML = '<div class="notice bad">' + failText(err, "Sorry, we could not send your message. Please check your connection and try again.") + "</div>"; })
        .then(function () { busy = false; btn.disabled = false; btn.textContent = "Send message"; });
    });
  }

  S.product = mountProduct; S.recipe = mountRecipe; S.policy = mountPolicy; S.cart = mountCart; S.reviewform = mountReviewForm; S.contact = mountContact;

  /* ---------- search ---------- */
  function openSearch() {
    var m = openModal('<h3>Search</h3><label class="sr-only" for="q">Search ECOSAR</label><div class="field"><input id="q" type="search" placeholder="Search oil sizes, recipes…" autocomplete="off"></div><div class="search-results" id="sr"></div>', "narrow");
    var q = $("#q", m); q.focus();
    q.addEventListener("input", function () {
      var t = q.value.toLowerCase().trim(), out = [];
      if (t.length > 1) {
        C.products.forEach(function (p) { if ((p.name + " " + p.size + " " + p.description).toLowerCase().indexOf(t) > -1) out.push(['product.html?id=' + p.id, p.name + " " + p.size, "Product"]); });
        C.recipes.forEach(function (r) { if ((r.title + " " + r.desc).toLowerCase().indexOf(t) > -1) out.push(["recipe.html?id=" + r.id, r.title, "Recipe"]); });
      }
      $("#sr", m).innerHTML = t.length < 2 ? "" : out.length ? out.map(function (o) { return '<a href="' + o[0] + '"><strong>' + esc(o[1]) + '</strong> <span class="meta">· ' + o[2] + "</span></a>"; }).join("") : '<p class="meta">No results found.</p>';
    });
  }

  function quickView(id) {
    var p = P(id); if (!p) return;
    var disabled = !p.inStock || p.price == null;
    openModal('<div class="pd" style="gap:1.5rem"><div class="gallery-main" style="cursor:default">' + pImg(p) + '</div><div><h3 style="padding-right:2rem">' + esc(p.name) + " — " + esc(p.size) + "</h3><div>" + priceHTML(p) + "</div><p style='margin-top:.6rem'>" + stockTag(p) + "</p><p>" + esc(p.description) + '</p><div class="p-row"><div class="qty"><button type="button" data-qty="-1" aria-label="Decrease quantity">−</button><input type="number" min="1" max="99" value="1" aria-label="Quantity"><button type="button" data-qty="1" aria-label="Increase quantity">+</button></div><button class="btn btn-green" style="flex:1" data-add="' + p.id + '"' + (disabled ? " disabled" : "") + '>Add to Cart</button></div><p style="margin-top:1rem"><a href="product.html?id=' + p.id + '">View full details →</a></p></div></div>');
  }

  /* ---------- global events ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, a, [data-close]"); if (!t) { if (e.target.id === "modal") closeModal(); return; }
    if (t.hasAttribute("data-close") || (t.id === "modal")) return closeModal();
    if (t.hasAttribute("data-wa") && !waNumber()) { e.preventDefault(); toast("WhatsApp number isn't configured yet."); return; }
    if (t.hasAttribute("data-search")) return openSearch();
    if (t.hasAttribute("data-video")) return openVideo(t.getAttribute("data-video"));
    if (t.hasAttribute("data-quick")) return quickView(t.getAttribute("data-quick"));
    if (t.hasAttribute("data-qty")) { var i = $("input", t.parentNode); i.value = Math.max(1, Math.min(99, (+i.value || 1) + +t.getAttribute("data-qty"))); return; }
    if (t.hasAttribute("data-lq")) { var wrap = t.closest("[data-line]"), inp = $("input", wrap); Cart.set(wrap.getAttribute("data-line"), (+inp.value || 1) + +t.getAttribute("data-lq")); return mountCart($("#cart-mount")); }
    if (t.hasAttribute("data-remove")) { Cart.remove(t.getAttribute("data-remove")); return mountCart($("#cart-mount")); }
    if (t.hasAttribute("data-add")) {
      var id = t.getAttribute("data-add"), box = t.closest(".p-row"), qi = box && $("input", box), qty = qi ? Math.max(1, +qi.value || 1) : 1;
      Cart.add(id, qty); var r = Cart.resolve(id); toast("Added " + qty + " × " + (r ? r.name + " " + r.size : "item") + " to cart"); return;
    }
    if (t.hasAttribute("data-buy")) { var q = t.closest(".pd"), qq = q && $(".qty input", q); Cart.add(t.getAttribute("data-buy"), qq ? Math.max(1, +qq.value || 1) : 1); location.href = "cart.html"; return; }
    if (t.hasAttribute("data-cat")) {
      var c = t.getAttribute("data-cat"); $$("[data-cat]").forEach(function (b) { b.setAttribute("aria-pressed", b === t); });
      $("#recipe-grid").innerHTML = C.recipes.filter(function (r) { return c === "All" || r.cat === c; }).map(recipeCard).join(""); return;
    }
  });
  document.addEventListener("change", function (e) {
    var inp = e.target; if (inp.closest && inp.closest("[data-line]") && inp.tagName === "INPUT") { Cart.set(inp.closest("[data-line]").getAttribute("data-line"), +inp.value || 1); mountCart($("#cart-mount")); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeModal(); var n = $("#nav"); if (n) n.classList.remove("open"); }
    if (e.key === "Tab") { var m = $(".modal"); if (m) { var f = $$("button,a[href],input,select,textarea,iframe,video", m).filter(function (x) { return !x.disabled; }); if (f.length) { var first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } } }
  });
  window.addEventListener("storage", Cart.badge);

  /* ---------- approved reviews from the backend ---------- */
  // The owner approves a review by setting its Status to "Approved" in the Reviews sheet.
  function loadRemoteReviews() {
    var url = C.reviewsEndpoint || C.reviewEndpoint || C.backendUrl;
    if (!url) return;
    var need = $$("[data-mount]").filter(function (el) { return /^(reviews|product)$/.test(el.getAttribute("data-mount")); });
    if (!need.length) return;
    fetch(url + (url.indexOf("?") > -1 ? "&" : "?") + "action=reviews")
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.reviews || !j.reviews.length) return;
        C.reviews = C.reviews.concat(j.reviews);
        need.forEach(function (el) { var out = S[el.getAttribute("data-mount")](el); if (typeof out === "string") el.innerHTML = out; });
      })
      .catch(function () { /* reviews are optional; the page already works without them */ });
  }

  /* ---------- boot ---------- */
  function boot() {
    renderChrome();
    $$("[data-mount]").forEach(function (el) {
      var fn = S[el.getAttribute("data-mount")]; if (!fn) return;
      var out = fn(el); if (typeof out === "string") el.innerHTML = out;
    });
    if (C.siteUrl) {
      var path = location.pathname.split("/").pop() || "index.html";
      var can = $('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement("link"), { rel: "canonical" }));
      can.href = pageUrl(path + (path === "product.html" || path === "recipe.html" || path === "policy.html" ? location.search : ""));
    }
    if (!DEMO && document.body.getAttribute("data-page") === "home") {
      addLD("ld-org", { "@context": "https://schema.org", "@type": "Organization", name: "ECOSAR", url: C.siteUrl || location.origin, slogan: C.brand.slogan, logo: C.brand.logo || undefined });
    }
    if (DEMO) { var d = document.createElement("div"); d.style.cssText = "background:#fff1c4;color:#5a4300;text-align:center;font-size:.75rem;padding:.3rem"; d.textContent = "DEMO MODE — placeholder content and demo prices are visible. Set demoMode: false in js/config.js before launch."; document.body.insertBefore(d, document.body.firstChild); }
    if (location.hash && $(location.hash)) $(location.hash).scrollIntoView();
    loadRemoteReviews();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
