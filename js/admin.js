/* CoreWebAI Restaurant – menu admin
 * Login and saving are checked by the Google Apps Script (apps-script/Code.gs).
 * No password is stored in this code; the login lives only in sessionStorage.
 */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG || {};
  var SCRIPT_URL = String(CFG.SCRIPT_URL || "").trim();
  var IMAGES = (window.MENU_IMAGES || []).slice();
  var IMG_DIR = "assets/images/dishes/";
  var SESSION_KEY = "cwr_admin_login";
  var TIMEOUT = 20000;

  var $ = function (id) { return document.getElementById(id); };
  var views = { setup: $("setup-view"), login: $("login-view"), editor: $("editor-view") };
  var rupee = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

  var cats = [];          // [{ name, items: [dish] }]
  var openIds = {};       // dish ids whose editor panel is open
  var dirty = false;
  var nextId = 1;
  var saving = false;

  function show(name) {
    Object.keys(views).forEach(function (k) { views[k].hidden = k !== name; });
    $("logout-btn").hidden = name !== "editor";
  }

  /* ---------------- Session ---------------- */
  function getLogin() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
  }
  function setLogin(user, pass) { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user: user, pass: pass })); }
  function clearLogin() { sessionStorage.removeItem(SESSION_KEY); }

  /* ---------------- Network ---------------- */
  function withTimeout(promise) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error("timeout")); }, TIMEOUT);
      promise.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }
  // Plain-text body and no custom headers → a "simple" request, so the
  // browser sends no CORS preflight to Apps Script.
  function post(payload) {
    return withTimeout(fetch(SCRIPT_URL, { method: "POST", body: JSON.stringify(payload), redirect: "follow" }))
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  function getMenu() {
    return withTimeout(fetch(SCRIPT_URL, { method: "GET", cache: "no-store", redirect: "follow" }))
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        if (!d || d.ok !== true || !Array.isArray(d.menu)) throw new Error((d && d.error) || "Unexpected reply from the menu server.");
        return d.menu;
      });
  }
  function networkMessage(err) {
    if (err && /timeout/.test(err.message)) return "The menu server took too long to answer. Check your internet and try again.";
    if (err && /HTTP|Failed to fetch|NetworkError|Load failed/i.test(err.message)) return "Could not reach the menu server. Check your internet connection and the SCRIPT_URL in js/config.js.";
    return (err && err.message) || "Something went wrong. Please try again.";
  }

  /* ---------------- Start ---------------- */
  if (!/^(https:\/\/script\.google(usercontent)?\.com\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)/.test(SCRIPT_URL)) {
    show("setup");
    return;
  }

  var saved = getLogin();
  if (saved && saved.user && saved.pass) {
    show("editor");
    post({ action: "login", user: saved.user, pass: saved.pass }).then(function (res) {
      if (res && res.ok) { loadMenu(); }
      else { clearLogin(); showLogin(res && res.error); }
    }).catch(function (err) { showLogin(networkMessage(err)); });
  } else {
    showLogin();
  }

  /* ---------------- Login ---------------- */
  function showLogin(message) {
    show("login");
    var msg = $("login-msg");
    msg.classList.remove("is-ok");
    msg.hidden = !message;
    msg.textContent = message || "";
    $("login-user").focus();
  }

  $("pass-toggle").addEventListener("click", function () {
    var input = $("login-pass");
    var showIt = input.type === "password";
    input.type = showIt ? "text" : "password";
    this.textContent = showIt ? "Hide" : "Show";
    this.setAttribute("aria-pressed", String(showIt));
  });

  $("login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var user = $("login-user").value.trim();
    var pass = $("login-pass").value;
    var msg = $("login-msg");
    if (!user || !pass) {
      msg.hidden = false;
      msg.textContent = "Please enter your username and password.";
      (!user ? $("login-user") : $("login-pass")).focus();
      return;
    }
    var btn = $("login-btn");
    btn.disabled = true;
    btn.textContent = "Checking…";
    msg.hidden = true;
    post({ action: "login", user: user, pass: pass }).then(function (res) {
      if (res && res.ok) {
        setLogin(user, pass);
        $("login-pass").value = "";
        show("editor");
        loadMenu();
      } else {
        msg.hidden = false;
        msg.textContent = (res && res.error) || "Wrong username or password.";
        $("login-pass").select();
      }
    }).catch(function (err) {
      msg.hidden = false;
      msg.textContent = networkMessage(err);
    }).then(function () {
      btn.disabled = false;
      btn.textContent = "Log in";
    });
  });

  $("logout-btn").addEventListener("click", function () {
    if (dirty && !window.confirm("You have unsaved changes. Log out anyway?")) return;
    logout("You have been logged out.");
  });

  function logout(message) {
    clearLogin();
    cats = [];
    openIds = {};
    setDirty(false);
    $("categories").innerHTML = "";
    $("login-form").reset();
    showLogin(message);
    var msg = $("login-msg");
    if (message) msg.classList.add("is-ok"); else msg.classList.remove("is-ok");
  }

  /* ---------------- Load ---------------- */
  function loadMenu() {
    $("editor-loading").hidden = false;
    $("editor-error").hidden = true;
    $("editor-tips").hidden = true;
    $("add-cat-form").hidden = true;
    $("categories").innerHTML = "";
    getMenu().then(function (menu) {
      $("editor-loading").hidden = true;
      if (!menu.length) {
        showLoadError("The menu in your Google Sheet is empty. You can start from the sample menu and edit it.");
        return;
      }
      setData(menu);
    }).catch(function (err) {
      $("editor-loading").hidden = true;
      showLoadError(networkMessage(err));
    });
  }
  function showLoadError(text) {
    $("editor-error").hidden = false;
    $("editor-error-text").textContent = text;
  }
  $("retry-btn").addEventListener("click", loadMenu);
  $("sample-btn").addEventListener("click", function () {
    $("editor-error").hidden = true;
    setData(window.BACKUP_MENU || []);
    setDirty(true);
    status("Sample menu loaded. Edit it, then press Save all.", "busy");
  });

  function setData(menu) {
    cats = [];
    var index = {};
    menu.forEach(function (d) {
      var dish = normalise(d);
      if (!(dish.category in index)) { index[dish.category] = cats.length; cats.push({ name: dish.category, items: [] }); }
      cats[index[dish.category]].items.push(dish);
    });
    openIds = {};
    $("editor-tips").hidden = false;
    $("add-cat-form").hidden = false;
    render();
  }

  function normalise(d) {
    d = d || {};
    var img = String(d.image || "").trim().toLowerCase();
    return {
      id: nextId++,
      category: String(d.category || "Other").trim() || "Other",
      name: String(d.name || "").trim(),
      description: String(d.description || "").trim(),
      price: d.price === "" || d.price == null ? "" : String(d.price),
      veg: String(d.veg).toLowerCase() === "no" ? "no" : "yes",
      available: String(d.available).toLowerCase() === "no" ? "no" : "yes",
      tag: ["best", "chef"].indexOf(String(d.tag || "").toLowerCase()) > -1 ? String(d.tag).toLowerCase() : "",
      image: IMAGES.indexOf(img) > -1 ? img : ""
    };
  }

  /* ---------------- Dirty state ---------------- */
  function setDirty(v) {
    dirty = v;
    $("dirty-note").hidden = !v;
  }
  window.addEventListener("beforeunload", function (e) {
    if (dirty) { e.preventDefault(); e.returnValue = ""; }
  });

  function status(text, kind) {
    var s = $("save-status");
    s.textContent = text || "";
    s.className = "save-status" + (kind ? " is-" + kind : "");
  }

  /* ---------------- Rendering ---------------- */
  function h(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] === true) n.setAttribute(k, "");
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function imgLabel(file) {
    if (file === "placeholder.webp") return "No photo (plain plate)";
    return file.replace(/\.webp$/, "").replace(/-/g, " ").replace(/^./, function (c) { return c.toUpperCase(); });
  }
  function imgSrc(file) { return IMG_DIR + (file && IMAGES.indexOf(file) > -1 ? file : "placeholder.webp"); }
  function metaText(d) {
    var parts = [];
    parts.push(d.price !== "" && !isNaN(Number(d.price)) ? "₹" + rupee.format(Number(d.price)) : "No price");
    parts.push(d.veg === "yes" ? "Veg" : "Non-veg");
    if (d.tag === "best") parts.push("Bestseller");
    if (d.tag === "chef") parts.push("Chef's Special");
    if (d.available === "no") parts.push("Hidden today");
    return parts.join(" · ");
  }

  function render(focusSelector) {
    var root = $("categories");
    root.innerHTML = "";
    cats.forEach(function (cat, ci) {
      var block = h("section", { class: "cat-block", "aria-labelledby": "cat-h-" + ci });
      var head = h("div", { class: "cat-head" }, [
        h("h2", { id: "cat-h-" + ci }, [cat.name + " ", h("span", { class: "count", text: "(" + cat.items.length + ")" })])
      ]);
      if (!cat.items.length) {
        head.appendChild(h("button", { class: "btn btn--danger btn--small", type: "button", onclick: function () {
          cats.splice(ci, 1); setDirty(true); render();
        } }, ["Remove empty category"]));
      }
      block.appendChild(head);
      if (!cat.items.length) block.appendChild(h("p", { class: "cat-empty", text: "No dishes yet. Empty categories are not saved." }));
      cat.items.forEach(function (d, di) { block.appendChild(dishEditor(d, ci, di)); });
      block.appendChild(h("button", { class: "add-dish", type: "button", onclick: function () { addDish(ci); } }, ["+ Add dish to " + cat.name]));
      root.appendChild(block);
    });
    if (focusSelector) {
      var f = root.querySelector(focusSelector);
      if (f) { f.focus(); f.scrollIntoView({ block: "center", behavior: "smooth" }); }
    }
  }

  function dishEditor(d, ci, di) {
    var cat = cats[ci];
    var pid = "d" + d.id;
    var isOpen = !!openIds[d.id];
    var wrap = h("article", { class: "dish-edit" + (d.available === "no" ? " is-off" : ""), "data-id": d.id });

    var thumb = h("img", { class: "de-thumb", src: imgSrc(d.image), alt: "", width: 44, height: 44, loading: "lazy" });
    var nameEl = h("span", { class: "de-name", text: d.name || "New dish" });
    var metaEl = h("span", { class: "de-meta", text: metaText(d) });
    var chevron = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    chevron.setAttribute("viewBox", "0 0 24 24"); chevron.setAttribute("class", "de-chevron"); chevron.setAttribute("aria-hidden", "true");
    chevron.innerHTML = '<path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';

    var toggle = h("button", { class: "de-toggle", type: "button", "aria-expanded": String(isOpen), "aria-controls": pid + "-body", id: pid + "-toggle" },
      [thumb, h("span", { class: "de-text" }, [nameEl, metaEl]), chevron]);
    var avail = h("input", { type: "checkbox", id: pid + "-avail" });
    avail.checked = d.available === "yes";
    var sw = h("label", { class: "switch", for: pid + "-avail" }, [avail, h("span", { class: "switch-ui", "aria-hidden": "true" }), h("span", { class: "switch-label", text: "Available today" })]);
    wrap.appendChild(h("div", { class: "de-head" }, [toggle, sw]));

    function refreshHead() {
      nameEl.textContent = d.name || "New dish";
      metaEl.textContent = metaText(d);
      thumb.src = imgSrc(d.image);
      wrap.classList.toggle("is-off", d.available === "no");
    }
    function changed() { setDirty(true); refreshHead(); status(""); }

    avail.addEventListener("change", function () { d.available = avail.checked ? "yes" : "no"; changed(); });

    var body = h("div", { class: "de-body", id: pid + "-body" });
    body.hidden = !isOpen;
    toggle.addEventListener("click", function () {
      var open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open) openIds[d.id] = true; else delete openIds[d.id];
    });

    // Category
    var catSel = h("select", { id: pid + "-cat" });
    cats.forEach(function (c, i) { var o = h("option", { value: String(i), text: c.name }); if (i === ci) o.selected = true; catSel.appendChild(o); });
    catSel.addEventListener("change", function () {
      var to = Number(catSel.value);
      cat.items.splice(cat.items.indexOf(d), 1);
      d.category = cats[to].name;
      cats[to].items.push(d);
      openIds[d.id] = true;
      setDirty(true);
      render('[data-id="' + d.id + '"] select');
      status("Moved “" + (d.name || "dish") + "” to " + cats[to].name + ".", "busy");
    });

    // Name
    var nameIn = h("input", { id: pid + "-name", type: "text", maxlength: "80", required: true, autocomplete: "off", "aria-describedby": pid + "-name-err" });
    nameIn.value = d.name;
    nameIn.addEventListener("input", function () { d.name = nameIn.value; clearError(nameIn); changed(); });

    // Description
    var descIn = h("textarea", { id: pid + "-desc", rows: "3", maxlength: "300" });
    descIn.value = d.description;
    descIn.addEventListener("input", function () { d.description = descIn.value; setDirty(true); status(""); });

    // Price
    var priceIn = h("input", { id: pid + "-price", type: "text", inputmode: "decimal", maxlength: "8", required: true, autocomplete: "off", placeholder: "e.g. 249", "aria-describedby": pid + "-price-err" });
    priceIn.value = d.price;
    priceIn.addEventListener("input", function () { d.price = priceIn.value.trim(); clearError(priceIn); changed(); });

    // Veg
    function radio(name, value, label, checked, mark) {
      var r = h("input", { type: "radio", name: name, value: value });
      r.checked = checked;
      r.addEventListener("change", function () { if (r.checked) { d.veg = value; changed(); } });
      return h("label", null, [r, h("span", null, [mark, label])]);
    }
    var vegSet = h("fieldset", { class: "field" }, [
      h("legend", { text: "Veg / Non-veg" }),
      h("div", { class: "seg" }, [
        radio(pid + "-veg", "yes", "Veg", d.veg === "yes", h("span", { class: "diet", "aria-hidden": "true" })),
        radio(pid + "-veg", "no", "Non-veg", d.veg === "no", h("span", { class: "diet diet--nonveg", "aria-hidden": "true" }))
      ])
    ]);

    // Tag
    var tagSel = h("select", { id: pid + "-tag" });
    [["", "None"], ["best", "★ Bestseller"], ["chef", "Chef's Special"]].forEach(function (t) {
      var o = h("option", { value: t[0], text: t[1] }); if (d.tag === t[0]) o.selected = true; tagSel.appendChild(o);
    });
    tagSel.addEventListener("change", function () { d.tag = tagSel.value; changed(); });

    // Image
    var imgSel = h("select", { id: pid + "-img" });
    imgSel.appendChild(h("option", { value: "", text: "No photo" }));
    IMAGES.filter(function (f) { return f !== "placeholder.webp"; }).forEach(function (f) {
      var o = h("option", { value: f, text: imgLabel(f) }); if (d.image === f) o.selected = true; imgSel.appendChild(o);
    });
    var preview = h("img", { src: imgSrc(d.image), alt: "", width: 64, height: 64 });
    imgSel.addEventListener("change", function () { d.image = imgSel.value; preview.src = imgSrc(d.image); changed(); });

    function field(label, input, opts) {
      opts = opts || {};
      var kids = [h("label", { for: input.id, text: label }), opts.wrap ? opts.wrap : input];
      if (opts.err) kids.push(h("p", { class: "field-error", id: input.id + "-err", hidden: true }));
      return h("div", { class: "field" + (opts.full ? " full" : "") }, kids);
    }

    var grid = h("div", { class: "de-grid" }, [
      field("Dish name", nameIn, { full: true, err: true }),
      field("Short description", descIn, { full: true }),
      field("Price (₹, numbers only)", priceIn, { err: true, wrap: h("div", { class: "price-wrap" }, [h("span", { "aria-hidden": "true", text: "₹" }), priceIn]) }),
      field("Category", catSel),
      vegSet,
      field("Tag", tagSel),
      field("Photo", imgSel, { full: true, wrap: h("div", { class: "img-row" }, [imgSel, preview]) })
    ]);
    body.appendChild(grid);

    var up = h("button", { class: "btn btn--ghost", type: "button", disabled: di === 0, "aria-label": "Move " + (d.name || "dish") + " up" }, ["↑ Move up"]);
    var down = h("button", { class: "btn btn--ghost", type: "button", disabled: di === cat.items.length - 1, "aria-label": "Move " + (d.name || "dish") + " down" }, ["↓ Move down"]);
    var del = h("button", { class: "btn btn--danger", type: "button" }, ["Delete dish"]);
    up.addEventListener("click", function () { move(ci, di, -1, "up"); });
    down.addEventListener("click", function () { move(ci, di, 1, "down"); });
    del.addEventListener("click", function () {
      if (!window.confirm("Delete “" + (d.name || "this dish") + "”? This is removed from the menu when you press Save all.")) return;
      cat.items.splice(di, 1);
      delete openIds[d.id];
      setDirty(true);
      render();
      status("Deleted “" + (d.name || "dish") + "”. Press Save all to update the menu.", "busy");
    });
    body.appendChild(h("div", { class: "de-actions" }, [up, down, del]));
    wrap.appendChild(body);
    return wrap;
  }

  function move(ci, di, delta, dir) {
    var items = cats[ci].items;
    var to = di + delta;
    if (to < 0 || to >= items.length) return;
    var d = items.splice(di, 1)[0];
    items.splice(to, 0, d);
    setDirty(true);
    render();
    var btns = $("categories").querySelectorAll('[data-id="' + d.id + '"] .de-actions .btn');
    var target = dir === "up" ? btns[0] : btns[1];
    if (target && target.disabled) target = dir === "up" ? btns[1] : btns[0];
    if (target) target.focus();
  }

  function addDish(ci) {
    var d = normalise({ category: cats[ci].name, name: "", price: "", veg: "yes", available: "yes", tag: "", image: "" });
    cats[ci].items.push(d);
    openIds[d.id] = true;
    setDirty(true);
    render('[data-id="' + d.id + '"] input[type="text"]');
    status("New dish added to " + cats[ci].name + ". Fill in the name and price.", "busy");
  }

  $("add-cat-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("new-cat");
    var name = input.value.trim().replace(/\s+/g, " ");
    var msg = $("add-cat-msg");
    var exists = cats.some(function (c) { return c.name.toLowerCase() === name.toLowerCase(); });
    if (!name || exists) {
      msg.hidden = false;
      msg.textContent = !name ? "Please type a category name." : "“" + name + "” already exists.";
      input.focus();
      return;
    }
    msg.hidden = true;
    cats.push({ name: name, items: [] });
    input.value = "";
    setDirty(true);
    render();
    addDish(cats.length - 1);
  });

  /* ---------------- Validation + save ---------------- */
  function setError(input, text) {
    input.setAttribute("aria-invalid", "true");
    var err = $(input.id + "-err");
    if (err) { err.textContent = text; err.hidden = false; }
    var card = input.closest(".dish-edit");
    if (card) card.classList.add("has-error");
  }
  function clearError(input) {
    input.removeAttribute("aria-invalid");
    var err = $(input.id + "-err");
    if (err) { err.textContent = ""; err.hidden = true; }
    var card = input.closest(".dish-edit");
    if (card && !card.querySelector('[aria-invalid="true"]')) card.classList.remove("has-error");
  }

  function validate() {
    var problems = [];
    cats.forEach(function (c) {
      c.items.forEach(function (d) {
        var nameOk = d.name.trim().length > 0;
        var priceOk = /^\d+(\.\d{1,2})?$/.test(String(d.price).trim()) && Number(d.price) > 0;
        if (!nameOk || !priceOk) problems.push({ d: d, nameOk: nameOk, priceOk: priceOk });
      });
    });
    if (!problems.length) return true;
    problems.forEach(function (p) { openIds[p.d.id] = true; });
    render();
    problems.forEach(function (p) {
      var pid = "d" + p.d.id;
      if (!p.nameOk) setError($(pid + "-name"), "Dish name is required.");
      if (!p.priceOk) setError($(pid + "-price"), "Enter the price in numbers only, e.g. 249.");
    });
    var first = $("categories").querySelector('[aria-invalid="true"]');
    if (first) { first.focus(); first.scrollIntoView({ block: "center" }); }
    status("Please fix " + problems.length + (problems.length === 1 ? " dish" : " dishes") + " marked in red before saving.", "error");
    return false;
  }

  $("save-btn").addEventListener("click", function () {
    if (saving) return;
    if (!validate()) return;
    var login = getLogin();
    if (!login) { logout("Your session ended. Please log in again."); return; }
    var menu = [];
    cats.forEach(function (c) {
      c.items.forEach(function (d) {
        menu.push({
          category: c.name, name: d.name.trim(), description: d.description.trim(), price: String(d.price).trim(),
          veg: d.veg, available: d.available, tag: d.tag, image: d.image
        });
      });
    });
    saving = true;
    var btn = $("save-btn");
    btn.disabled = true;
    btn.textContent = "Saving…";
    status("Saving…", "busy");
    post({ action: "save", user: login.user, pass: login.pass, menu: menu }).then(function (res) {
      if (res && res.ok) {
        setDirty(false);
        status("Menu updated ✓  " + menu.length + " dishes are live on the website.", "ok");
      } else if (res && (res.auth === false || res.locked)) {
        setDirty(false);
        logout(res.error || "Please log in again.");
        $("login-msg").classList.remove("is-ok");
      } else {
        status("Not saved: " + ((res && res.error) || "unknown error") + "", "error");
      }
    }).catch(function (err) {
      status("Not saved: " + networkMessage(err), "error");
    }).then(function () {
      saving = false;
      btn.disabled = false;
      btn.textContent = "Save all";
    });
  });
})();
