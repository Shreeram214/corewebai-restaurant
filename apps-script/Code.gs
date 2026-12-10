/**
 * CoreWebAI Restaurant (demo) – menu backend
 * ------------------------------------------------------------
 * Google Apps Script web app connected to a Google Sheet.
 *
 *   GET  (doGet)   -> { ok: true, menu: [...] }            public menu
 *   POST (doPost)  -> body { action, user, pass, menu }
 *        action "login" -> check credentials only
 *        action "save"  -> check credentials, then replace all menu rows
 *
 * Admin credentials live in Script Properties (ADMIN_USER, ADMIN_PASS),
 * never in this code. See README.md for the step-by-step setup.
 *
 * The website POSTs with a plain-text body and no custom headers, so the
 * browser does not send a CORS preflight request to Apps Script.
 */

var SHEET_NAME = 'Menu';
var HEADERS = ['category', 'name', 'description', 'price', 'veg', 'available', 'tag', 'image'];

var MAX_ATTEMPTS = 5;          // wrong passwords before the lock
var LOCK_SECONDS = 15 * 60;    // 15 minutes
var MAX_ROWS = 500;

/* ---------------- Public: read the menu ---------------- */

function doGet(e) {
  try {
    return json_({ ok: true, menu: readMenu_() });
  } catch (err) {
    return json_({ ok: false, error: 'Could not read the menu: ' + err.message });
  }
}

/* ---------------- Admin: login + save ---------------- */

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'Bad request.' });
  }

  var action = String(body.action || '');
  if (action !== 'login' && action !== 'save') {
    return json_({ ok: false, error: 'Unknown action.' });
  }

  var auth = checkLogin_(body.user, body.pass);
  if (!auth.ok) return json_(auth);

  if (action === 'login') {
    return json_({ ok: true });
  }

  // action === 'save'
  var clean;
  try {
    clean = cleanMenu_(body.menu);
  } catch (err) {
    return json_({ ok: false, error: err.message });
  }

  // LockService: only one save at a time, so two saves can't overwrite each other.
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) {
    return json_({ ok: false, error: 'Another save is in progress. Please try again in a moment.' });
  }
  try {
    writeMenu_(clean);
    SpreadsheetApp.flush();
  } catch (err) {
    return json_({ ok: false, error: 'Could not save to the Sheet: ' + err.message });
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true, count: clean.length });
}

/* ---------------- Credentials + brute-force protection ---------------- */

function checkLogin_(user, pass) {
  var props = PropertiesService.getScriptProperties();
  var realUser = props.getProperty('ADMIN_USER');
  var realPass = props.getProperty('ADMIN_PASS');
  if (!realUser || !realPass) {
    return { ok: false, error: 'Admin login is not set up yet. Add ADMIN_USER and ADMIN_PASS in Script Properties.' };
  }

  var cache = CacheService.getScriptCache();
  if (cache.get('login_locked')) {
    return { ok: false, locked: true, error: 'Too many wrong attempts. Login is locked for 15 minutes.' };
  }

  var good = safeEqual_(String(user || '').trim(), realUser) && safeEqual_(String(pass || ''), realPass);
  if (good) {
    cache.remove('login_fails');
    return { ok: true };
  }

  var fails = Number(cache.get('login_fails') || 0) + 1;
  if (fails >= MAX_ATTEMPTS) {
    cache.put('login_locked', '1', LOCK_SECONDS);
    cache.remove('login_fails');
    return { ok: false, locked: true, error: 'Too many wrong attempts. Login is locked for 15 minutes.' };
  }
  cache.put('login_fails', String(fails), LOCK_SECONDS);
  var left = MAX_ATTEMPTS - fails;
  return { ok: false, auth: false, error: 'Wrong username or password. ' + left + (left === 1 ? ' attempt' : ' attempts') + ' left.' };
}

// Compares two strings without stopping at the first different character.
function safeEqual_(a, b) {
  a = String(a); b = String(b);
  var diff = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/* ---------------- Sheet helpers ---------------- */

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('No tab called "' + SHEET_NAME + '". Run setupSheet() once.');
  return sheet;
}

function readMenu_() {
  var sheet = getSheet_();
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var rows = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
  var menu = [];
  rows.forEach(function (r) {
    var name = String(r[1] || '').trim();
    if (!name) return;
    menu.push({
      category: String(r[0] || 'Other').trim(),
      name: name,
      description: String(r[2] || '').trim(),
      price: Number(String(r[3]).replace(/[^0-9.]/g, '')) || 0,
      veg: yesNo_(r[4], 'yes'),
      available: yesNo_(r[5], 'yes'),
      tag: cleanTag_(r[6]),
      image: cleanImage_(r[7])
    });
  });
  return menu;
}

function writeMenu_(menu) {
  var sheet = getSheet_();
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  var last = sheet.getLastRow();
  if (last > 1) sheet.getRange(2, 1, last - 1, HEADERS.length).clearContent();
  if (!menu.length) return;
  var values = menu.map(function (d) {
    return [d.category, d.name, d.description, d.price, d.veg, d.available, d.tag, d.image];
  });
  sheet.getRange(2, 1, values.length, HEADERS.length).setValues(values);
}

function cleanMenu_(menu) {
  if (!Array.isArray(menu)) throw new Error('Menu data is missing.');
  if (menu.length > MAX_ROWS) throw new Error('Too many dishes (max ' + MAX_ROWS + ').');
  return menu.map(function (d, i) {
    d = d || {};
    var name = text_(d.name, 80);
    var priceText = String(d.price == null ? '' : d.price).trim();
    if (!name) throw new Error('Dish ' + (i + 1) + ' has no name.');
    if (!/^\d+(\.\d{1,2})?$/.test(priceText)) throw new Error('"' + name + '" needs a price in numbers only.');
    return {
      category: text_(d.category, 60) || 'Other',
      name: name,
      description: text_(d.description, 300),
      price: Number(priceText),
      veg: yesNo_(d.veg, 'yes'),
      available: yesNo_(d.available, 'yes'),
      tag: cleanTag_(d.tag),
      image: cleanImage_(d.image)
    };
  });
}

function text_(v, max) {
  // Leading = + - @ are stripped so a value can never become a Sheet formula.
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().replace(/^[=+\-@]+/, '').slice(0, max);
}
function yesNo_(v, fallback) {
  var s = String(v).trim().toLowerCase();
  if (s === 'yes' || s === 'y' || s === 'true' || s === '1') return 'yes';
  if (s === 'no' || s === 'n' || s === 'false' || s === '0') return 'no';
  return fallback;
}
function cleanTag_(v) {
  var s = String(v || '').trim().toLowerCase();
  return s === 'best' || s === 'chef' ? s : '';
}
function cleanImage_(v) {
  var s = String(v || '').trim().toLowerCase();
  return /^[a-z0-9-]+\.webp$/.test(s) ? s : '';
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- One-click setup ---------------- */

/**
 * Run this once from the Apps Script editor (select setupSheet, press Run).
 * It creates the "Menu" tab, the header row and the sample menu.
 * Warning: running it again replaces the menu with the sample menu.
 */
function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sheet.clear();
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setBackground('#6b1f2a').setFontColor('#fbf5ea');
  sheet.setFrozenRows(1);
  writeMenu_(SAMPLE_MENU);
  sheet.autoResizeColumns(1, HEADERS.length);
  sheet.setColumnWidth(3, 420);
  SpreadsheetApp.flush();
  Logger.log('Menu tab ready with ' + SAMPLE_MENU.length + ' dishes.');
}

/* Same data as js/menu-data.js on the website. */
var SAMPLE_MENU = [
  { category: "Parathas", name: "Aloo Paratha", description: "Tawa-roasted whole-wheat paratha stuffed with spiced potato, served with white butter, curd and achaar.", price: 129, veg: "yes", available: "yes", tag: "best", image: "aloo-paratha.webp" },
  { category: "Parathas", name: "Gobi Paratha", description: "Grated cauliflower, ginger and green chilli folded into a crisp, ghee-brushed paratha.", price: 139, veg: "yes", available: "yes", tag: "", image: "gobi-paratha.webp" },
  { category: "Parathas", name: "Paneer Paratha", description: "Fresh malai paneer with coriander and ajwain, roasted golden on the tawa.", price: 169, veg: "yes", available: "yes", tag: "chef", image: "paneer-paratha.webp" },
  { category: "Parathas", name: "Lachha Paratha", description: "Flaky, many-layered paratha from the tandoor, finished with desi ghee.", price: 79, veg: "yes", available: "yes", tag: "", image: "lachha-paratha.webp" },

  { category: "Chole Bhature & Specials", name: "Chole Bhature", description: "Two fluffy bhature with slow-cooked Pindi chole, pickled onion and green chilli.", price: 179, veg: "yes", available: "yes", tag: "best", image: "chole-bhature.webp" },
  { category: "Chole Bhature & Specials", name: "Amritsari Kulcha with Chole", description: "Crisp stuffed kulcha from the tandoor, topped with butter, served with chole and chutney.", price: 199, veg: "yes", available: "yes", tag: "chef", image: "amritsari-kulcha.webp" },
  { category: "Chole Bhature & Specials", name: "Rajma Chawal", description: "Home-style Jammu rajma simmered for hours, with steamed basmati rice.", price: 189, veg: "yes", available: "yes", tag: "", image: "rajma-chawal.webp" },
  { category: "Chole Bhature & Specials", name: "Sarson da Saag & Makki di Roti", description: "Winter classic: mustard-greens saag with white butter and two makki di roti.", price: 249, veg: "yes", available: "yes", tag: "chef", image: "sarson-da-saag.webp" },

  { category: "Starters", name: "Paneer Tikka", description: "Paneer, capsicum and onion marinated in hung curd and spices, charred in the tandoor.", price: 289, veg: "yes", available: "yes", tag: "best", image: "paneer-tikka.webp" },
  { category: "Starters", name: "Hara Bhara Kabab", description: "Spinach, green peas and potato patties with cashew, served with mint chutney.", price: 229, veg: "yes", available: "yes", tag: "", image: "hara-bhara-kabab.webp" },
  { category: "Starters", name: "Chicken Tikka", description: "Boneless chicken in a smoky kashmiri-chilli marinade, cooked on skewers in the tandoor.", price: 329, veg: "no", available: "yes", tag: "best", image: "chicken-tikka.webp" },
  { category: "Starters", name: "Tandoori Chicken (Half)", description: "Bone-in chicken marinated overnight, roasted over charcoal and finished with lemon and chaat masala.", price: 349, veg: "no", available: "yes", tag: "", image: "tandoori-chicken.webp" },
  { category: "Starters", name: "Amritsari Fish", description: "Basa fillets in a spiced besan and ajwain batter, fried crisp, with onion rings and lemon.", price: 379, veg: "no", available: "yes", tag: "chef", image: "amritsari-fish.webp" },

  { category: "Main Course (Veg)", name: "Dal Makhani", description: "Black urad and rajma slow-cooked overnight on the tandoor, finished with butter and cream.", price: 249, veg: "yes", available: "yes", tag: "best", image: "dal-makhani.webp" },
  { category: "Main Course (Veg)", name: "Paneer Butter Masala", description: "Soft paneer cubes in a rich tomato, cashew and butter gravy with kasuri methi.", price: 279, veg: "yes", available: "yes", tag: "", image: "paneer-butter-masala.webp" },
  { category: "Main Course (Veg)", name: "Kadai Paneer", description: "Paneer tossed with capsicum, onion and freshly pounded kadai masala.", price: 289, veg: "yes", available: "yes", tag: "", image: "kadai-paneer.webp" },

  { category: "Main Course (Non-Veg)", name: "Butter Chicken", description: "Tandoori chicken simmered in a velvety tomato-butter makhani gravy. Our most-loved curry.", price: 359, veg: "no", available: "yes", tag: "best", image: "butter-chicken.webp" },
  { category: "Main Course (Non-Veg)", name: "Dhaba Chicken Curry", description: "Bone-in chicken cooked the highway-dhaba way with onion, tomato and whole spices.", price: 329, veg: "no", available: "yes", tag: "", image: "dhaba-chicken.webp" },
  { category: "Main Course (Non-Veg)", name: "Mutton Rogan Josh", description: "Tender mutton slow-braised with kashmiri chilli, fennel and dry ginger.", price: 449, veg: "no", available: "yes", tag: "chef", image: "mutton-rogan-josh.webp" },

  { category: "Rice & Biryani", name: "Jeera Rice", description: "Long-grain basmati tempered with cumin and ghee.", price: 149, veg: "yes", available: "yes", tag: "", image: "jeera-rice.webp" },
  { category: "Rice & Biryani", name: "Veg Dum Biryani", description: "Basmati layered with vegetables, saffron and fried onions, sealed and cooked on dum. With raita.", price: 249, veg: "yes", available: "yes", tag: "", image: "veg-biryani.webp" },
  { category: "Rice & Biryani", name: "Chicken Dum Biryani", description: "Handi-cooked chicken biryani with saffron, mint and caramelised onions. With raita.", price: 329, veg: "no", available: "yes", tag: "best", image: "chicken-biryani.webp" },

  { category: "Breads", name: "Tandoori Roti", description: "Whole-wheat roti baked on the walls of our clay tandoor.", price: 30, veg: "yes", available: "yes", tag: "", image: "tandoori-roti.webp" },
  { category: "Breads", name: "Butter Naan", description: "Soft leavened naan, brushed with butter straight from the tandoor.", price: 60, veg: "yes", available: "yes", tag: "best", image: "butter-naan.webp" },
  { category: "Breads", name: "Garlic Naan", description: "Naan topped with chopped garlic and fresh coriander.", price: 75, veg: "yes", available: "yes", tag: "", image: "garlic-naan.webp" },

  { category: "Thalis", name: "Mini Thali", description: "Dal, one seasonal sabzi, two rotis, rice, salad and papad. Perfect for lunch.", price: 219, veg: "yes", available: "yes", tag: "", image: "mini-thali.webp" },
  { category: "Thalis", name: "Punjabi Veg Thali", description: "Dal makhani, paneer sabzi, chole, jeera rice, lachha paratha, raita, salad and a sweet.", price: 299, veg: "yes", available: "yes", tag: "best", image: "veg-thali.webp" },
  { category: "Thalis", name: "Maharaja Family Thali (serves 4)", description: "A grand platter: two starters, four curries, biryani, assorted breads, raita and dessert for the whole family.", price: 1250, veg: "yes", available: "yes", tag: "chef", image: "maharaja-thali.webp" },

  { category: "Desserts", name: "Gulab Jamun (2 pcs)", description: "Warm khoya dumplings soaked in cardamom-rose syrup.", price: 89, veg: "yes", available: "yes", tag: "", image: "gulab-jamun.webp" },
  { category: "Desserts", name: "Gajar ka Halwa", description: "Slow-cooked red carrots with milk, ghee and dry fruits. Seasonal favourite.", price: 129, veg: "yes", available: "yes", tag: "best", image: "gajar-halwa.webp" },
  { category: "Desserts", name: "Kesar Phirni", description: "Chilled ground-rice pudding with saffron and pistachio, set in a clay kulhad.", price: 109, veg: "yes", available: "yes", tag: "", image: "phirni.webp" },

  { category: "Drinks", name: "Punjabi Lassi", description: "Thick, chilled lassi churned fresh, served in a kulhad. Sweet or salted.", price: 99, veg: "yes", available: "yes", tag: "best", image: "lassi.webp" },
  { category: "Drinks", name: "Masala Chai", description: "Strong tea brewed with ginger, cardamom and milk.", price: 39, veg: "yes", available: "yes", tag: "", image: "masala-chai.webp" },
  { category: "Drinks", name: "Masala Shikanji", description: "Fresh lime with roasted cumin, black salt and mint.", price: 69, veg: "yes", available: "yes", tag: "", image: "masala-shikanji.webp" }
];
