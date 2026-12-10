/* CoreWebAI Restaurant – menu page (also the QR table menu) */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG || {};
  var SCRIPT_URL = String(CFG.SCRIPT_URL || "").trim();
  var IMAGES = window.MENU_IMAGES || [];
  var IMG_DIR = "assets/images/dishes/";
  var FETCH_TIMEOUT = 9000;

  var els = {
    body: document.getElementById("menu-body"),
    chips: document.getElementById("cat-chips"),
    search: document.getElementById("menu-search"),
    veg: document.getElementById("filter-veg"),
    best: document.getElementById("filter-best"),
    status: document.getElementById("menu-status"),
    empty: document.getElementById("menu-empty"),
    reset: document.getElementById("menu-reset"),
    live: document.getElementById("menu-live"),
    table: document.getElementById("table-banner"),
    tableNo: document.getElementById("table-number")
  };

  var rupee = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
  function formatPrice(p) { return "₹" + rupee.format(Number(p) || 0); }

  /* ---------- ?table=5 ---------- */
  var table = new URLSearchParams(window.location.search).get("table");
  if (table && /^[A-Za-z0-9-]{1,6}$/.test(table) && els.table) {
    els.tableNo.textContent = table;
    els.table.hidden = false;
    document.title = "Table " + table + " · Menu · CoreWebAI Restaurant";
  }

  /* ---------- Data ---------- */
  function normalise(list) {
    if (!Array.isArray(list)) return [];
    return list.map(function (d) {
      d = d || {};
      return {
        category: String(d.category || "Other").trim() || "Other",
        name: String(d.name || "").trim(),
        description: String(d.description || "").trim(),
        price: Number(String(d.price).replace(/[^0-9.]/g, "")) || 0,
        veg: String(d.veg).toLowerCase() === "no" ? "no" : "yes",
        available: String(d.available).toLowerCase() === "no" ? "no" : "yes",
        tag: ["best", "chef"].indexOf(String(d.tag || "").toLowerCase()) > -1 ? String(d.tag).toLowerCase() : "",
        image: String(d.image || "").trim().toLowerCase()
      };
    }).filter(function (d) { return d.name && d.available !== "no"; });
  }

  function loadLive() {
    // Apps Script URL (or a local test server while developing).
    if (!/^(https:\/\/script\.google(usercontent)?\.com\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)/.test(SCRIPT_URL)) {
      return Promise.reject(new Error("SCRIPT_URL not set"));
    }
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, FETCH_TIMEOUT);
    return fetch(SCRIPT_URL, { method: "GET", cache: "no-store", redirect: "follow", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        clearTimeout(timer);
        if (!data || data.ok !== true || !Array.isArray(data.menu)) throw new Error("Bad response");
        var menu = normalise(data.menu);
        if (!menu.length) throw new Error("Menu is empty");
        return menu;
      }, function (err) { clearTimeout(timer); throw err; });
  }

  /* ---------- Rendering ---------- */
  function slug(s) {
    return "cat-" + s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function dietMark(veg) {
    var s = el("span", veg === "no" ? "diet diet--nonveg" : "diet");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", veg === "no" ? "Non-vegetarian" : "Vegetarian");
    s.title = veg === "no" ? "Non-vegetarian" : "Vegetarian";
    return s;
  }

  var items = [];      // { data, node, section }
  var sections = [];   // { name, id, node, chip, list }

  function render(menu) {
    els.body.innerHTML = "";
    els.chips.innerHTML = "";
    items = [];
    sections = [];
    var byCat = {};
    var order = [];
    menu.forEach(function (d) {
      if (!byCat[d.category]) { byCat[d.category] = []; order.push(d.category); }
      byCat[d.category].push(d);
    });

    order.forEach(function (cat) {
      var id = slug(cat);
      while (document.getElementById(id)) id += "-x";
      var section = el("section", "menu-category");
      section.id = id;
      section.setAttribute("aria-labelledby", id + "-h");
      var h2 = el("h2");
      h2.id = id + "-h";
      h2.appendChild(document.createTextNode(cat + " "));
      var count = el("span", "count");
      h2.appendChild(count);
      section.appendChild(h2);
      var list = el("ul", "dish-list");
      section.appendChild(list);

      var chip = el("a", null, cat);
      chip.href = "#" + id;
      els.chips.appendChild(chip);

      var sec = { name: cat, id: id, node: section, chip: chip, count: count };
      sections.push(sec);

      byCat[cat].forEach(function (d) {
        var li = el("li", "dish");
        var info = el("div", "dish-info");
        var top = el("div", "dish-top");
        top.appendChild(dietMark(d.veg));
        top.appendChild(el("h3", null, d.name));
        info.appendChild(top);
        if (d.tag === "best") info.appendChild(badge("best", "★ Bestseller"));
        if (d.tag === "chef") info.appendChild(badge("chef", "Chef's Special"));
        if (d.description) info.appendChild(el("p", null, d.description));
        var price = el("span", "price", formatPrice(d.price));
        info.appendChild(price);
        li.appendChild(info);

        var img = el("img", "dish-img");
        var file = IMAGES.indexOf(d.image) > -1 ? d.image : "placeholder.webp";
        img.src = IMG_DIR + file;
        img.alt = file === "placeholder.webp" ? "" : d.name;
        img.width = 128;
        img.height = 128;
        img.loading = "lazy";
        img.decoding = "async";
        img.onerror = function () { this.onerror = null; this.src = IMG_DIR + "placeholder.webp"; this.alt = ""; };
        li.appendChild(img);

        list.appendChild(li);
        items.push({
          data: d,
          node: li,
          section: sec,
          text: (d.name + " " + d.description + " " + d.category).toLowerCase()
        });
      });

      els.body.appendChild(section);
    });
    applyFilters();
    setupSpy();
  }

  function badge(kind, text) {
    var wrap = el("div");
    wrap.appendChild(el("span", "badge badge--" + kind, text));
    return wrap;
  }

  /* ---------- Filters ---------- */
  var state = { q: "", veg: false, best: false };

  function applyFilters() {
    var q = state.q.trim().toLowerCase();
    var terms = q ? q.split(/\s+/) : [];
    var shown = 0;
    var perSection = {};
    items.forEach(function (it) {
      var ok = true;
      if (state.veg && it.data.veg !== "yes") ok = false;
      if (ok && state.best && it.data.tag !== "best") ok = false;
      if (ok && terms.length) ok = terms.every(function (t) { return it.text.indexOf(t) > -1; });
      it.node.hidden = !ok;
      if (ok) { shown++; perSection[it.section.id] = (perSection[it.section.id] || 0) + 1; }
    });
    sections.forEach(function (s) {
      var n = perSection[s.id] || 0;
      s.node.hidden = n === 0;
      s.chip.hidden = n === 0;
      s.count.textContent = "(" + n + ")";
    });
    els.empty.hidden = shown !== 0;
    var filtered = q || state.veg || state.best;
    els.live.textContent = filtered ? shown + (shown === 1 ? " dish" : " dishes") + " found" : "";
  }

  var searchTimer;
  els.search.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { state.q = els.search.value; applyFilters(); }, 120);
  });
  els.search.addEventListener("search", function () { state.q = els.search.value; applyFilters(); });

  function bindToggle(btn, key) {
    btn.addEventListener("click", function () {
      state[key] = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(state[key]));
      applyFilters();
    });
  }
  bindToggle(els.veg, "veg");
  bindToggle(els.best, "best");

  els.reset.addEventListener("click", function () {
    state = { q: "", veg: false, best: false };
    els.search.value = "";
    els.veg.setAttribute("aria-pressed", "false");
    els.best.setAttribute("aria-pressed", "false");
    applyFilters();
    els.search.focus();
  });

  /* ---------- Category chips: click + scroll-spy ---------- */
  var spy;
  function setActive(id) {
    sections.forEach(function (s) {
      var on = s.id === id;
      s.chip.classList.toggle("is-active", on);
      if (on) {
        s.chip.setAttribute("aria-current", "true");
        var box = els.chips;
        var left = s.chip.offsetLeft - box.offsetLeft - 16;
        if (left < box.scrollLeft || s.chip.offsetLeft + s.chip.offsetWidth > box.scrollLeft + box.clientWidth) {
          box.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
        }
      } else {
        s.chip.removeAttribute("aria-current");
      }
    });
  }
  function setupSpy() {
    if (spy) spy.disconnect();
    if (!sections.length) return;
    setActive(sections[0].id);
    if (!("IntersectionObserver" in window)) return;
    var toolbar = document.querySelector(".menu-toolbar");
    var header = document.querySelector(".site-header");
    var offset = (toolbar ? toolbar.offsetHeight : 0) + (header ? header.offsetHeight : 0);
    var visible = {};
    spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      var first = sections.find(function (s) { return visible[s.id] && !s.node.hidden; });
      if (first) setActive(first.id);
    }, { rootMargin: "-" + (offset + 10) + "px 0px -55% 0px", threshold: 0 });
    sections.forEach(function (s) { spy.observe(s.node); });
  }

  els.chips.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (!a) return;
    e.preventDefault();
    var target = document.getElementById(a.hash.slice(1));
    if (!target) return;
    var toolbar = document.querySelector(".menu-toolbar");
    var header = document.querySelector(".site-header");
    var y = target.getBoundingClientRect().top + window.scrollY - (toolbar.offsetHeight + header.offsetHeight) + 4;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    setActive(target.id);
    var h = target.querySelector("h2");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  });

  /* ---------- Go ---------- */
  function useBackup(reason) {
    render(normalise(window.BACKUP_MENU || []));
    els.status.textContent = SCRIPT_URL
      ? "Showing our saved menu (live menu could not be loaded right now)."
      : "Showing our standard menu.";
    if (window.console && reason) console.info("[menu] Using backup menu:", reason.message || reason);
  }

  loadLive().then(function (menu) {
    render(menu);
    els.status.textContent = "Live menu · updated today by the restaurant.";
  }).catch(useBackup);
})();
