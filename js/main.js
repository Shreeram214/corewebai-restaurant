/* CoreWebAI Restaurant – shared behaviour for every public page */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG || {};
  var OPEN = typeof CFG.OPEN_HOUR === "number" ? CFG.OPEN_HOUR : 11;
  var CLOSE = typeof CFG.CLOSE_HOUR === "number" ? CFG.CLOSE_HOUR : 23;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.documentElement.classList.add("js");

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setNav(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setNav(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setNav(false);
        toggle.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (toggle.getAttribute("aria-expanded") === "true" && !nav.contains(e.target) && !toggle.contains(e.target)) setNav(false);
    });
    window.matchMedia("(min-width: 900px)").addEventListener("change", function () { setNav(false); });
  }

  /* ---------- Header shadow ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Open now / Closed now (India time) ---------- */
  function indiaNow() {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", weekday: "long", hour12: false
      }).formatToParts(new Date());
      var get = function (t) { var p = parts.find(function (x) { return x.type === t; }); return p ? p.value : ""; };
      return { minutes: (Number(get("hour")) % 24) * 60 + Number(get("minute")), weekday: get("weekday") };
    } catch (e) {
      var d = new Date();
      return { minutes: d.getHours() * 60 + d.getMinutes(), weekday: d.toLocaleDateString("en-GB", { weekday: "long" }) };
    }
  }
  function fmtHour(h) {
    var suffix = h >= 12 && h < 24 ? "PM" : "AM";
    var hh = h % 12 === 0 ? 12 : h % 12;
    return hh + ":00 " + suffix;
  }
  var now = indiaNow();
  var isOpen = now.minutes >= OPEN * 60 && now.minutes < CLOSE * 60;
  document.querySelectorAll("[data-open-status]").forEach(function (el) {
    el.classList.toggle("is-closed", !isOpen);
    el.innerHTML = "";
    el.appendChild(document.createTextNode(isOpen ? "Open now " : "Closed now "));
    var small = document.createElement("small");
    small.textContent = isOpen ? "· closes " + fmtHour(CLOSE) : "· opens " + fmtHour(OPEN);
    el.appendChild(small);
  });
  document.querySelectorAll(".hours-list li[data-day]").forEach(function (li) {
    if (li.getAttribute("data-day") === now.weekday) {
      li.classList.add("is-today");
      li.setAttribute("aria-current", "date");
    }
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Booking / party enquiry → WhatsApp ---------- */
  var form = document.getElementById("booking-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var fields = {
        name: form.elements.name,
        phone: form.elements.phone,
        date: form.elements.date,
        time: form.elements.time,
        guests: form.elements.guests,
        type: form.elements.type,
        message: form.elements.message
      };
      var errors = [];
      function check(input, ok, msg) {
        var err = document.getElementById(input.id + "-error");
        if (!ok) {
          input.setAttribute("aria-invalid", "true");
          if (err) { err.textContent = msg; err.hidden = false; }
          errors.push(input);
        } else {
          input.removeAttribute("aria-invalid");
          if (err) { err.textContent = ""; err.hidden = true; }
        }
      }
      var phoneDigits = fields.phone.value.replace(/\D/g, "");
      check(fields.name, fields.name.value.trim().length >= 2, "Please enter your name.");
      check(fields.phone, phoneDigits.length >= 10 && phoneDigits.length <= 13, "Please enter a valid 10-digit mobile number.");
      check(fields.date, !!fields.date.value, "Please choose a date.");
      check(fields.guests, Number(fields.guests.value) >= 1, "Please enter the number of guests.");
      if (errors.length) { errors[0].focus(); return; }

      var dateText = fields.date.value;
      try {
        dateText = new Date(fields.date.value + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
      } catch (err) { /* keep raw value */ }

      var lines = [
        "Namaste CoreWebAI Restaurant! I'd like to make a " + fields.type.value.toLowerCase() + ".",
        "",
        "Name: " + fields.name.value.trim(),
        "Phone: " + fields.phone.value.trim(),
        "Date: " + dateText + (fields.time.value ? " at " + fields.time.value : ""),
        "Guests: " + fields.guests.value
      ];
      if (fields.message.value.trim()) lines.push("Note: " + fields.message.value.trim());
      var url = "https://wa.me/" + (CFG.WHATSAPP_NUMBER || "919876543210") + "?text=" + encodeURIComponent(lines.join("\n"));
      var w = window.open(url, "_blank");
      if (w) { w.opener = null; } else { window.location.href = url; }
      var done = document.getElementById("booking-done");
      if (done) { done.hidden = false; }
    });

    var dateInput = form.elements.date;
    if (dateInput) {
      var t = new Date();
      dateInput.min = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
    }
  }
})();
