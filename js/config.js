/* =====================================================================
   ECOSAR — CENTRAL CONFIGURATION
   Everything the owner needs to edit lives in this file:
   prices, stock, contact details, delivery rules, FAQs, videos,
   recipes, bundles, approved reviews, social links.

   demoMode: true  -> shows clearly labelled placeholders & demo prices.
   demoMode: false -> PRODUCTION: hides all demo content, unconfirmed
                      claims and placeholder reviews.
   ===================================================================== */
window.ECOSAR = {
  demoMode: false,

  siteUrl: "https://www.ecosarorganic.com", // e.g. "https://www.ecosar.pk" (used for canonical / OG URLs)

  brand: {
    name: "ECOSAR",
    slogan: "The Taste of Home",
    description:
      "ECOSAR Cold-Pressed Mustard Cooking Oil — inspired by the mustard fields and food traditions of Chakwal, Pakistan.",
    logo: "assets/images/Logo.png", // path to real logo, e.g. "assets/logo.svg". Empty = text wordmark.
  },

  // Thin bar above the header. Only add a delivery offer if it is genuine.
  announcement:
    "Bringing the Taste of Home to Your Kitchen | Order ECOSAR Online",

  contact: {
    whatsapp: "923145044259", // international format, digits only, e.g. "923001234567"
    phone: "923145044259",
    email: "info@ecosarorganic.gmail.com",
    address: "Chakwal,Pakistan",
    hours: "",
    whatsappMessage:
      "Assalam-o-Alaikum ECOSAR! I would like to know more about your mustard cooking oil and available bottle sizes.",
  },

  social: {
  facebook: "https://www.facebook.com/profile.php?id=61588753165290",
  instagram: "https://www.instagram.com/ecosarorganic/",
  youtube: "",
  posts: [
    {
      url: "https://www.facebook.com/share/v/1d8sCyRvcv/",
      alt: "How to cook Pakoras in ECOSAR Cooking Oil",
      poster: "assets/videos/cooking.png"
    },
    {
      url: "https://www.facebook.com/share/r/1FTFQykYhT/",
      alt: "FROM OUR FIELDS TO YOUR FAMILY TABLE – THE ECOSAR JOURNEY!",
      poster: "assets/videos/tractor.jpg"
    },
    {
      url: "https://www.facebook.com/share/p/1KHu7yT6vR/",
      alt: "FROM OUR FIELDS TO YOUR FAMILY TABLE – THE ECOSAR JOURNEY!",
      poster: "assets/videos/customer.png"
    },
    {
      url: "https://www.facebook.com/share/r/152GHhKDosX/",
      alt: "Desi Daal Tarka — The Taste of Home!",
      poster: "assets/images/500 ml bottle with breakfast.jpg"
      
    },
    {
      url: "https://www.facebook.com/share/p/1EAmmXSj4R/",
      alt: "Curious about what makes EcoSar Mustard Cooking Oil special?",
      poster: "assets/images/curious.jpg"
    },
    {
      url: "https://www.facebook.com/share/p/1EDjNtPYD7/",
      alt:"Daadi ne sikhaya tha — Tel wahi jo beej se seedha aaye, chakki se pise, bina kuch milaye.",
      poster: "assets/images/daadi.jpg"
    }
  ]
},

  // Optional real photography. Leave "" to use clearly-marked illustrations.
  images: {
    hero: "assets/images/500 ml bottle splash.jpg",
    story: "assets/images/500 ml bottle with breakfast.jpg",
    chakwal: "",
  },

  // ---- Backend hooks (see README). Leave "" if no backend yet. ----
  // POST JSON to these endpoints (e.g. your server, Formspree, Make/Zapier webhook).
  // ONE backend URL (Google Apps Script web app) handles orders, reviews and the contact form.
  // After you redeploy the script as a "New version" this URL stays the same.
  backendUrl: "https://script.google.com/macros/s/AKfycbwiifkd7lhs8Y4lxe2XzVfEctKPdOkfPjxF2qJqBiCg72Ih0ydJpQYkxxHzek7yMjwweA/exec",
  // Optional: give a single form its own URL. Leave "" to use backendUrl.
  orderEndpoint: "",
  reviewEndpoint: "",
  contactEndpoint: "",

  payments: [
    { id: "cod", label: "Cash on delivery", enabled: true },
    // Every method except "cod" works as MANUAL PAYMENT: the customer pays, sends the receipt on WhatsApp with
    // the order reference, and you mark the order "Paid" in the Orders sheet once you have checked it.
    // `details` is shown to the customer after ordering (account title, IBAN, Easypaisa/JazzCash number...).
    // Leave "" to tell customers the details will be shared on WhatsApp.
    { id: "bank", label: "Bank transfer (details shared after order)", enabled: true, details: "" },
    { id: "online", label: "Online card / wallet payment", enabled: true, details: "" },
  ],

  // Delivery rules — edit to match real arrangements.
  delivery: {
    flatRate: 400, // PKR, DEMO value
    freeAbove: 6000, // e.g. 5000 — only set if genuine
    cityRates: { "Chakwal": 200, "Karachi": 400, "Rawalpindi": 350, "Kamra": 350 }, // e.g. { "Chakwal": 150, "Karachi": 350 }
    cities: ["Islamabad", "Rawalpindi", "Lahore", "Karachi", "Chakwal", "Faisalabad", "Peshawar", "Multan", "Kamra", "Attock", "Quetta"],
    estimate: "4-5 working days", // e.g. "2–4 working days" — fill in when confirmed
  },

  // ---- PRODUCT CATALOGUE ---------------------------------------------
  // price: PKR number or null (null = "Price on request", cannot be added to cart)
  // priceConfirmed: set true once the real price is entered.
  products: [
    {
      id: "ecosar-500ml", name: "ECOSAR Mustard Cooking Oil", size: "500 ml",
      price: 400, compareAt: null, priceConfirmed: true, inStock: true,
      images: ["assets/products/500ml.png"], // ["assets/products/500ml-1.webp"]
      short: "A kitchen-friendly size to try ECOSAR mustard oil.",
      description:
        "ECOSAR Cold-Pressed Mustard Cooking Oil in a 500 ml bottle — a convenient size for first-time orders and smaller households.",
      storage: "Store in a cool, dry place away from direct sunlight. Close the cap tightly after use.",
      bestBefore: "", batch: "",
    },
    {
      id: "ecosar-1l", name: "ECOSAR Mustard Cooking Oil", size: "1 litre",
      price: 800, compareAt: null, priceConfirmed: true, inStock: true, images: ["assets/products/1l2.png"],
      short: "The everyday pack for regular home cooking.",
      description:
        "ECOSAR Cold-Pressed Mustard Cooking Oil in a 1 litre bottle — the everyday size for family meals.",
      storage: "Store in a cool, dry place away from direct sunlight. Close the cap tightly after use.",
      bestBefore: "", batch: "",
    },
    {
      id: "ecosar-2.8l", name: "ECOSAR Mustard Cooking Oil", size: "2.8 litre",
      price: 2300, compareAt: null, priceConfirmed: true, inStock: true, images: ["assets/products/2.8.png"],
      short: "A larger pack for busy family kitchens.",
      description:
        "ECOSAR Cold-Pressed Mustard Cooking Oil in a 3 litre pack for families who cook with mustard oil often.",
      storage: "Store in a cool, dry place away from direct sunlight. Close the cap tightly after use.",
      bestBefore: "", batch: "",
    },
    {
      id: "ecosar-3l", name: "ECOSAR Mustard Cooking Oil", size: "3 litre",
      price: 2400, compareAt: null, priceConfirmed: true, inStock: true, images: ["assets/products/3L.png"],
      short: "A larger pack for busy family kitchens.",
      description:
        "ECOSAR Cold-Pressed Mustard Cooking Oil in a 3 litre pack for families who cook with mustard oil often.",
      storage: "Store in a cool, dry place away from direct sunlight. Close the cap tightly after use.",
      bestBefore: "", batch: "",
    },
    {
      id: "ecosar-5l", name: "ECOSAR Mustard Cooking Oil", size: "5 litre",
      price: 4000, compareAt: null, priceConfirmed: true, inStock: true, images: ["assets/products/5LL.png"],
      short: "The stock-up pack for large households.",
      description:
        "ECOSAR Cold-Pressed Mustard Cooking Oil in a 5 litre pack — for large households and regular stock-ups.",
      storage: "Store in a cool, dry place away from direct sunlight. Close the cap tightly after use.",
      bestBefore: "", batch: "",
    },
  ],

  // ---- BUNDLES ---------------------------------------------------------
  // Savings are computed automatically and only shown when price < sum of items.
  bundles: [
    { id: "bundle-everyday", name: "Everyday Kitchen Pack", blurb: "Two 1 litre bottles for regular cooking.", items: [{ id: "ecosar-1l", qty: 2 }], price: 1600, inStock: true },
    { id: "bundle-family", name: "Family Cooking Pack", blurb: "A 3 litre pack plus a 1 litre bottle.", items: [{ id: "ecosar-3l", qty: 1 }, { id: "ecosar-1l", qty: 1 }], price: 3200, inStock: true },
    { id: "bundle-stock", name: "Stock-Up Pack", blurb: "A 5 litre pack plus a 3 litre pack.", items: [{ id: "ecosar-5l", qty: 1 }, { id: "ecosar-3l", qty: 1 }], price: 6400, inStock: true },
  ],

  // ---- TRUST POINTS ----------------------------------------------------
  trust: [
    { icon: "press", title: "Cold-Pressed Process", text: "Mechanically temperature controlled  pressed mustard oil." },
    { icon: "pin", title: "Origin: Chakwal, Pakistan", text: "Inspired by the mustard fields of Chakwal." },
    { icon: "box", title: "Carefully Packed", text: "Packed with care for your kitchen." },
    { icon: "heart", title: "Inspired by Tradition", text: "A taste rooted in home cooking." },
    { icon: "flask", title: "NIH pakistan Lab Tested ", text: "lab tested and verified for purity." },
  ],

  // ---- PROCESS ---------------------------------------------------------
  // Captions are DRAFTS. Replace with the real ECOSAR process, then set confirmed: true.
  processConfirmed: true,
  process: [
    { n: "01", title: "Mustard Seed Selection", text: "Our journey begins with carefully selected mustard seeds sourced from the agricultural lands of Chakwal, Pakistan. We focus on good-quality, mature mustard seeds, checking their condition before they enter the extraction process.\nWe believe that great-quality oil starts with great-quality seeds.\nThat's why we give importance to the raw material that goes into every drop of ECOSAR mustard oil.\n\nOur promise: Quality begins at the source, not at the bottle.", img: "assets/images/story/mustard_seed.jpg" },
    { n: "02", title: "Cold-Press Extraction", text: "Our selected mustard seeds are processed using a mechanical cold-press extraction method. The machine gently crushes and presses the seeds to release their natural oil without chemical extraction solvents.\nWe avoid boiling the oil or adding unnecessary chemical processing agents. Our focus is to keep the extraction process simple and preserve the natural character, aroma, and distinctive taste of mustard oil.\nOur promise: Nothing unnecessary added. Just the natural oil extracted from mustard seeds.", img: "assets/images/story/extraction.jpg" },
    { n: "03", title: "Quality & Packaging", text: "After extraction, our mustard oil is carefully handled and prepared for packaging. We pay attention to cleanliness, proper storage, and secure bottling to help protect the oil from contamination during handling.\nEach bottle is packed to bring the natural goodness of Chakwal's mustard seeds safely to your home.\n\nOur promise: Clean handling, careful packaging, and honesty in every bottle.", img: "assets/images/story/filled.jpg" },
    { n: "04", title: "Ready for Your Kitchen", text: "Your ECOSAR mustard oil is ready to become part of your everyday cooking. Enjoy its naturally bold aroma, distinctive mustard flavour, and traditional character in your favourite homemade recipes.\nFrom preparing everyday meals to cooking traditional Pakistani dishes, we bring you mustard oil with a simple purpose: to keep the taste of home alive.\n\nOur promise: From our fields to your kitchen, the taste of home.", img: "assets/images/story/kitchen.jpg" },
  ],

  // ---- VIDEOS ----------------------------------------------------------
  // type: "youtube" (src = video ID) | "mp4" (src = file path) | "none" (placeholder slot)
  videos: [
    { id: "v1", cat: "Brand story", title: "From Chakwal's Mustard Fields", desc: "Mustard crops, seeds and their connection to ECOSAR.", type: "mp4", src: "assets/videos/complete_process.mp4", poster: "assets/videos/mustard_chakwal.jpg", ratio: "16:9", duration: "01:01" },
    { id: "v2", cat: "Process", title: "Inside the Cold-Press Process", desc: "The extraction process and oil handling.", type: "mp4", src: "assets/videos/machine_video.mp4", poster: "assets/videos/extraction.jpg", ratio: "16:9", duration: "00:44" },
    { id: "v3", cat: "Brand story", title: "Meet ECOSAR", desc: "The owner explains the brand's purpose and quality commitments.", type: "mp4", src: "assets/videos/Bottle_video.mp4", poster: "assets/videos/bottle.png", ratio: "16:9", duration: "00:14" },
    { id: "v4", cat: "Complete process", title: "From Chakwal's Mustard Fields to your kitchen", desc: "Mustard crops, seeds and their connection to ECOSAR.", type: "mp4", src: "assets/videos/process.mp4", poster: "assets/videos/tractor.jpg", ratio: "16:9", duration: "01:01" },
    { id: "v5", cat: "Cooking", title: "From Bottle to Kitchen", desc: "ECOSAR in authentic Pakistani dishes.", type: "mp4", src: "assets/videos/cooking_video.mp4", poster: "assets/videos/cooking.png", ratio: "16:9", duration: "02:37" },
    { id: "v6", cat: "Customers", title: "Real Customer Stories", desc: "Customer-recorded videos (with consent).", type: "mp4", src: "assets/videos/customer.mp4", poster: "assets/videos/customer.png", ratio: "9:16", duration: "00:44" },
    { id: "v7", cat: "Behind the scenes", title: "Behind the Scenes", desc: "Packaging, preparing orders and dispatching parcels.", type: "mp4", src: "assets/videos/bottles.mp4", poster: "assets/videos/best.jpeg", ratio: "16:9", duration: "00:31" },
    
  ],

  // ---- REVIEWS (approved only) -----------------------------------------
  // Add ONLY genuine, consented reviews. Fields:
  // { name, city, product: "ecosar-1l", rating: 5 (optional), text, date: "2026-10-01", verified: true|false }
  reviews: [ {
      name: "Arbaab khan", city: "Wahh cantt", product: "ecosar-5l", rating: 5, text: "Good  product i personally used it. Product quality is up to standard and taste is good. I highly recommend it.", date: "23 Aug, 2026", verified: true
    },
    {name: "Mustansir Ahmed", city: "Rawalpindi ", product: "ecosar-5l", rating: 5, text: "If you’re looking to ditch heavily refined oils and upgrade to something genuinely wholesome, Ecosar Organic Cooking Oil is an absolute must-try. You can immediately notice the superior grade the second you start cooking with it.\nWhat stands out most is how clean it feels—it handles daily cooking and high-heat prep seamlessly without smoking, heavy foaming, or leaving a greasy, weighed-down feeling afterward. It enhances the natural flavors of food rather than masking them with a heavy, artificial aftertaste. Plus, having the peace of mind that it’s purely organic and free from harmful chemical solvents makes it a no-brainer for my family's health.\nExceptional quality from bottle to pan. Highly recommended for anyone taking their wellness and nutrition seriously.", date: "03 Oct,2026", verified: true },
    { name: "Muhammad Imran ", city: "kamra ", product: "ecosar-2.8l", rating: 4, text: "Mashallah great so nice main use kar rah han well done", date: "23,Nov,2026", verified: true },
    { name: "Aamir kallar kahar", city: "kallar kahar ", product: "ecosar-3l", rating: 5, text: "i am currently using Ecosar Mustard cold press cooking oil and food is very delicious.I recommend everyone to try Ecosar organic porducts and iam sure everyone will also like it .", date: "21 Aug,2026", verified: true },
    { name: "Sohail Safdar ", city: "islamabad ", product: "ecosar-3l", rating: 5, text: "Bhut umdaa oil hy m use kia bhut acha oil hy", date: "25 Aug,2026", verified: true },
    { name: "Ayzaaz khan ", city: "Rawalpindi ", product: "ecosar-5l", rating: 5, text: "Bhai Main ne initially ek jagah se ye Mustard Cooking Oil test basis par buy kiya tha. Honestly, mujhe khud kaafi acha laga aur meri family ko bhi iska taste aur aroma bohat pasand aya. Quality aur overall cooking experience expected se kaafi better raha. Ab definitely isay regular use ke liye consider kar raha hoon quality conscious families ke liye worth trying. ", date: "23 Aug,2026", verified: true },
    { name: "Raya Raj ", city: "Balkasar ", product: "ecosar-5l", rating: 5, text: "I absolutely loved this cooking oil!The taste is really good, the aroma is so pleasant, and the cooking results were excellent.The quality is excellent, it feels light, and the taste is wonderful.\nI’m really happy with my purchase.Definitely something I would happily recommend to others.A big thumbs up from me!.", date: "21 Sep,2026", verified: true },
  ],
 
  // Customer video testimonials (approved): { name, city, quote, type, src, poster, duration, product }
  customerVideos: [],
  // Shown ONLY when demoMode is true. Never published in production.
  demoReviews: [
    {
      name: "Arbaab khan", city: "Wahh cantt", product: "ecosar-5l", rating: 5, text: "Good  product i personally used it. Product quality is up to standard and taste is good. I highly recommend it.", date: "23 Aug, 2026", verified: true
    },
    {name: "Mustansir Ahmed", city: "Rawalpindi ", product: "ecosar-5l", rating: 5, text: "If you’re looking to ditch heavily refined oils and upgrade to something genuinely wholesome, Ecosar Organic Cooking Oil is an absolute must-try. You can immediately notice the superior grade the second you start cooking with it.\nWhat stands out most is how clean it feels—it handles daily cooking and high-heat prep seamlessly without smoking, heavy foaming, or leaving a greasy, weighed-down feeling afterward. It enhances the natural flavors of food rather than masking them with a heavy, artificial aftertaste. Plus, having the peace of mind that it’s purely organic and free from harmful chemical solvents makes it a no-brainer for my family's health.\nExceptional quality from bottle to pan. Highly recommended for anyone taking their wellness and nutrition seriously.", date: "03 Oct,2026", verified: true },
    { name: "Muhammad Imran ", city: "kamra ", product: "ecosar-2.8l", rating: 4, text: "Mashallah great so nice main use kar rah han well done", date: "23,Nov,2026", verified: true },
    { name: "Aamir kallar kahar", city: "kallar kahar ", product: "ecosar-3l", rating: 5, text: "i am currently using Ecosar Mustard cold press cooking oil and food is very delicious.I recommend everyone to try Ecosar organic porducts and iam sure everyone will also like it .", date: "21 Aug,2026", verified: true },
    { name: "Muhammad Imran ", city: "kamra ", product: "ecosar-2.8l", rating: 4, text: "Mashallah great so nice main use kar rah han well done", date: "23 Nov,2026", verified: true },
  ],

  // ---- RECIPES ---------------------------------------------------------
  // Editorial drafts: the owner should cook and verify each before publishing.
  recipes: [
    {
      id: "aloo-gosht", cat: "Traditional Pakistani Cooking", title: "Homemade Aloo Gosht",
      desc: "A comforting mutton-and-potato curry for  dinners.", time: "Prep 20 min · Cook 75 min", serves: "4–5", img: "assets/images/recipe/Aluu_ghost.jpg", product: "ecosar-1l",
      ingredients: ["500 g mutton or beef, bone-in", "3 medium potatoes, quartered", "2 onions, sliced", "2 tomatoes, chopped", "1 tbsp ginger-garlic paste", "1 tsp each: red chilli, coriander, salt", "½ tsp each: turmeric, garam masala", "4 tbsp ECOSAR mustard oil"],
      steps: ["Heat the mustard oil in a heavy pot until it is hot and lightly smoking, then lower the heat and let it cool slightly.", "Fry the onions until golden. Add ginger-garlic paste and cook for a minute.", "Add the meat, spices and tomatoes. Cook on medium heat until the oil separates.", "Add 2 cups of water, cover and simmer until the meat is tender.", "Add potatoes and cook until soft. Finish with garam masala and rest for 10 minutes."],
      serving: "Serve hot with roti or plain rice.", safety: "Cook meat thoroughly until no pink remains.",
    },
    {
      id: "sarson-ka-saag", cat: "Regional Food Traditions", title: "Traditional Sarson Ka Saag",
      desc: "Slow-cooked mustard greens, a winter classic.", time: "Prep 30 min · Cook 90 min", serves: "4", img: "assets/images/recipe/SarsonkaSaag.jpg", product: "ecosar-1l",
      ingredients: ["1 kg mustard greens (sarson), washed", "250 g spinach", "1 small bunch bathua or fenugreek (optional)", "2 green chillies", "1 tbsp ginger, chopped", "2 tbsp maize flour (makki ka atta)", "Salt to taste", "3 tbsp ECOSAR mustard oil", "1 tbsp butter or ghee (optional)"],
      steps: ["Chop the greens and cook with chillies, ginger and a little water until very soft.", "Blend coarsely, return to the pot, and stir in maize flour.", "Simmer on low heat, stirring often, for 30–40 minutes.", "In a small pan, heat the mustard oil and a little garlic; pour over the saag."],
      serving: "Serve with makki ki roti and a little white butter.", safety: "Wash greens thoroughly before cooking.",
    },
    {
      id: "aloo-bhujia", cat: "Everyday Kitchen Inspiration", title: "Aloo Bhujia",
      desc: "A quick, dry potato side for weekday lunches.", time: "Prep 10 min · Cook 20 min", serves: "3–4", img: "assets/images/recipe/Aluu_bhujia.jpg", product: "ecosar-500ml",
      ingredients: ["4 potatoes, thinly sliced", "1 tsp cumin seeds", "½ tsp turmeric", "1 tsp red chilli powder", "Salt to taste", "2 tbsp ECOSAR mustard oil"],
      steps: ["Heat the mustard oil until hot, then reduce the heat slightly.", "Add cumin seeds, then the potatoes and spices.", "Cover and cook on low heat, stirring now and then, until tender and lightly crisp."],
      serving: "Serve with parathas, roti or daal.", safety: "Keep the heat moderate so the oil does not burn.",
    },
  ],

  // ---- FAQ -------------------------------------------------------------
  // confirmed:false answers are hidden in production until you confirm and edit them.
  faqs: [
    { q: "What is ECOSAR mustard cooking oil?", a: "ECOSAR is a Pakistani brand of cold-pressed mustard cooking oil, inspired by the mustard-growing region of Chakwal.", confirmed: true },
    { q: "Where are the mustard seeds sourced?", a: "from chakwal fields.", confirmed: true },
    { q: "What does cold-pressed mean?", a: "Cold-pressed generally means oil is extracted by mechanical pressing without added solvents through controlled temperature around 30-40 degree which preserve the essential nutrients in oil.", confirmed: true },
    { q: "How is the oil extracted?", a: "Through cold press extraction process with controlled temperature.", confirmed: true },
    { q: "Which bottle sizes are available?", a: "500 ml, 1 litre, 3 litre and 5 litre. Availability is shown on each product page.", confirmed: true },
    { q: "What are the current prices?", a: "Current prices are listed on the Shop page and each product page.", confirmed: true },
    { q: "How can I place an order?", a: "Add products to your cart and check out on the website, or message us on WhatsApp. An order is confirmed only once ECOSAR acknowledges it.", confirmed: true },
    { q: "Is cash on delivery available?", a: "Yes available.", confirmed: true },
    { q: "Which cities and areas do you deliver to?", a: "All over Pakistan.", confirmed: true },
    { q: "How long does delivery take?", a: "4-5 working days.", confirmed: true },
    { q: "How should mustard oil be stored?", a: "Store in a cool, dry place away from direct sunlight, and keep the cap closed after use.", confirmed: true },
    { q: "What is the best-before date?", a: "The best-before date is printed on each bottle. shelf life of musatrd oil is around 1.5 to 2 years as per WHO.", confirmed: true },
    { q: "How can I contact ECOSAR?", a: "Use the Contact page or the WhatsApp button on this site.", confirmed: true },
    { q: "What should I do if my parcel arrives damaged?", a: "Add your confirmed damaged-parcel process here (e.g. photo within 24 hours via WhatsApp).", confirmed: true },
    { q: "What is the return or replacement policy?", a: "At ECOSAR Organic, we take care to deliver fresh, properly packed mustard cooking oil to our customers.Customer satisfaction and product quality are important to us.If your parcel arrives damaged, leaking, incorrectly packed or with the wrong product, please contact us through WhatsApp as soon as possible after delivery.\nPlease share clear photographs or a short video of the parcel, packaging and affected product so that our team can review the issue.\nFor verified delivery or packaging issues, ECOSAR will assess the case and arrange an appropriate replacement or refund, as applicable.\nFor food safety and hygiene reasons, opened or used oil bottles cannot be returned simply because of a change of mind.\nPlease contact our customer support team before sending any product back. Return or replacement arrangements will be communicated after reviewing your complaint.", confirmed:true },
  ],

  // ---- COMPARISON ("Know what goes into your kitchen") -----------------
  why: [
    { criterion: "Declared seed source", ask: "Where do the seeds come from?", ecosar: "Inspired by Chakwal fields source pure Desi sarson.", confirmed: true },
    { criterion: "Clearly explained extraction", ask: "How exactly is the oil extracted?", ecosar: "Cold-pressed. Full process on our Process page.", confirmed: true },
    { criterion: "Transparent product information", ask: "Is size, price and storage clearly stated?", ecosar: "Sizes, prices and storage shown on every product page.", confirmed: true },
    { criterion: "Storage guidance", ask: "How should I store it?", ecosar: "Guidance on every product page.", confirmed: true },
    { criterion: "Batch / best-before information", ask: "Can I see the batch and best-before date?", ecosar: "batch detail available on each bottle .", confirmed: true },
    { criterion: "Customer support", ask: "Can I reach a real person?", ecosar: "WhatsApp and contact form.", confirmed: true },
    { criterion: "Honest pricing", ask: "Is the price clear before I order?", ecosar: "Prices in PKR, with delivery shown at checkout.", confirmed: true },
  ],

  // ---- POLICIES (edit text; shown on policy.html) -----------------------
  policies: {
   
shipping: {
  title: "Shipping Policy",
  body: [
    "ECOSAR Organic delivers its cold-pressed mustard cooking oil to customers across our available delivery locations in Pakistan. We take care to pack every order securely so that your product reaches you in good condition.",
    "Delivery charges are calculated at checkout according to the delivery location and applicable shipping rates.",
    "Delivery timelines may vary depending on your city, location, courier availability and order confirmation. Customers will be informed if there is an unexpected delay.",
    "Please ensure that your name, contact number and complete delivery address are correct when placing an order. Our team may contact you to confirm order details before dispatch.",
    "For delivery questions or order updates, contact ECOSAR Organic through our official WhatsApp number."
  ]
},

returns: {
  title: "Return and Replacement Policy",
  body: [
    "At ECOSAR Organic, we take care to deliver fresh, properly packed mustard cooking oil to our customers. Customer satisfaction and product quality are important to us.",
    "If your parcel arrives damaged, leaking, incorrectly packed or with the wrong product, please contact us through WhatsApp as soon as possible after delivery.",
    "Please share clear photographs or a short video of the parcel, packaging and affected product so that our team can review the issue.",
    "For verified delivery or packaging issues, ECOSAR will assess the case and arrange an appropriate replacement or refund, as applicable.",
    "For food safety and hygiene reasons, opened or used oil bottles cannot be returned simply because of a change of mind.",
    "Please contact our customer support team before sending any product back. Return or replacement arrangements will be communicated after reviewing your complaint."
  ]
},

privacy: {
  title: "Privacy Policy",
  body: [
    "ECOSAR Organic respects your privacy. We collect only the information needed to process your orders and provide customer support, such as your name, phone number, delivery address and order details.",
    "Your information is used to confirm orders, arrange deliveries, communicate order updates and respond to customer enquiries.",
    "We do not sell or rent your personal information to third parties.",
    "Your delivery information may be shared with courier or delivery partners only when necessary to fulfil your order.",
    "We take reasonable steps to protect customer information from unauthorized access, misuse or disclosure.",
    "We retain order and customer information only for as long as reasonably necessary for order management, customer support and applicable legal or business recordkeeping requirements.",
    "You may contact ECOSAR Organic to ask about the personal information associated with your orders or to request correction of inaccurate details, subject to applicable legal requirements.",
    "For privacy-related questions, please contact us through our official ECOSAR Organic contact channels."
  ]
},

terms: {
  title: "Terms and Conditions",
  body: [
    "By placing an order with ECOSAR Organic, you agree to the terms and conditions described on this website.",
    "All products are offered subject to availability. Product descriptions, bottle sizes and prices are displayed on the website and may be updated when necessary.",
    "All prices are listed in Pakistani Rupees (PKR). Applicable delivery charges are calculated separately and displayed during checkout.",
    "An order is subject to confirmation by ECOSAR Organic. We reserve the right to contact customers to verify order details or clarify delivery information before dispatch.",
    "Customers are responsible for providing accurate contact information and a complete delivery address.",
    "Product photographs are provided for presentation purposes. Natural variations in mustard oil colour, aroma and appearance may occur due to differences in mustard seeds and production batches.",
    "Customers should store mustard oil in a clean, dry place away from direct sunlight and excessive heat, and follow the storage instructions on the product packaging.",
    "Any concerns regarding damaged, leaking or incorrect orders should be reported according to our Return and Replacement Policy.",
    "ECOSAR Organic reserves the right to update these terms and conditions when necessary. Changes will be published on this website."
  ]
},

  },
};
