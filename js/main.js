/* National Closet Company — interactions */
(function () {
  "use strict";

  /* ---------- Conversion tracking (GA4 live; Google Ads AW- staged) ----------
     GA4 (G-EJEDXZZWJN) is already loaded in each page's <head>, so track()
     fires the standard GA4 conversion events immediately, and the same moment
     fires a direct Google Ads conversion to every account in GADS below. */
  // One entry per Ads account; each conversion goes to every account listed.
  // 122-861-0019 runs the campaign since 2026-11-30; 896-812-2786 (paused) is kept
  // so its own conversion history stays whole. Labels: "Submit lead form" (lead),
  // "Phone call lead (website click-to-call)" (call).
  var GADS = [
    { id: "AW-18605014154", labels: { lead: "5eEKCJvPzcIdEIr5x6dF", call: "J-GmCJ7PzcIdEIr5x6dF" } },  // 122-861-0019
    { id: "AW-18306256681", labels: { lead: "UnZvCNvcxMwcEKmejZlE", call: "rm_UCOCV2_AcEKmejZlE" } }   // 896-812-2786
  ];
  if (typeof gtag === "function") { GADS.forEach(function (a) { gtag("config", a.id); }); }

  /* ---------- Lead attribution ----------
     Where the lead came from has to be read off the LANDING url and carried
     until they submit — almost nobody converts on the first pageview, and by
     then the ?gclid=... is long gone from the address bar. We stash it and send
     it in the form payload.

     Last-paid-click wins: a fresh gclid/utm overwrites whatever was stored, but
     an organic page view in between never clears it. */
  var ATTR_KEY = "ncc_attr";
  function captureAttribution() {
    try {
      var qs = new URLSearchParams(location.search);
      var gclid = qs.get("gclid") || qs.get("wbraid") || qs.get("gbraid");
      var utm = {};
      ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (k) {
        var v = qs.get(k); if (v) utm[k] = v;
      });
      var isPaidHit = !!gclid || !!utm.utm_source;
      var stored = null;
      try { stored = JSON.parse(localStorage.getItem(ATTR_KEY) || "null"); } catch (e) {}
      if (!isPaidHit) {
        // Organic/direct hit — keep any earlier ad click, but record the first
        // landing page + referrer if we have nothing at all yet.
        if (stored) return;
        stored = { landing_page: location.href.slice(0, 500), referrer: (document.referrer || "").slice(0, 500) || null, ts: Date.now() };
      } else {
        stored = {
          gclid: gclid || null,
          utm_source: utm.utm_source || (gclid ? "google" : null),
          utm_medium: utm.utm_medium || (gclid ? "cpc" : null),
          utm_campaign: utm.utm_campaign || null,
          utm_term: utm.utm_term || null,
          utm_content: utm.utm_content || null,
          landing_page: location.href.slice(0, 500),
          referrer: (document.referrer || "").slice(0, 500) || null,
          ts: Date.now()
        };
      }
      localStorage.setItem(ATTR_KEY, JSON.stringify(stored));
    } catch (e) { /* private mode / storage disabled — attribution is best-effort */ }
  }
  function getAttribution() {
    try { return JSON.parse(localStorage.getItem(ATTR_KEY) || "null") || {}; } catch (e) { return {}; }
  }
  captureAttribution();

  /* ---------- The line under the home hero's buttons ----------
     Plain text in index.html, with no date (Michael, 2026-12-30: it used to end
     "and be organized by <month>"). This runs only for the optional override:
     data-slots on the element switches it to "3 spots left for July" when that
     is really true. */
  (function initSlots() {
    var bar = document.getElementById("capacity-bar");
    var out = document.getElementById("capacity-text");
    var raw = bar && out ? (bar.getAttribute("data-slots") || "").trim() : "";
    var slots = raw === "" ? NaN : parseInt(raw, 10);
    if (!(slots >= 0)) return;

    var MONTHS = ["January","February","March","April","May","June",
                  "July","August","September","October","November","December"];
    var now = new Date();
    var thisM = MONTHS[now.getMonth()], nextM = MONTHS[(now.getMonth() + 1) % 12];
    out.innerHTML = slots === 0
      ? "<b>" + thisM + " is fully booked.</b> Now scheduling " + nextM + " installs."
      : "We install a limited number of closets each month — <b>" + slots +
        " spot" + (slots === 1 ? "" : "s") + " left for " + thisM + "</b>.";
    bar.classList.add("is-on");
  })();

  // Map our GA4 event names to standard Meta Pixel events so Facebook gets
  // conversion activity to optimize toward (the pixel otherwise only fires PageView).
  var FB_EVENTS = { generate_lead: "Lead", contact: "Contact" };

  // Fire a GA4 event, the matching Google Ads conversion (when configured), and
  // the matching Meta Pixel event. Each is independent so one being blocked/absent
  // doesn't stop the others. adsParams (optional) is merged into the Ads/Pixel hit.
  function track(eventName, params, adsKey, adsParams) {
    if (typeof gtag === "function") {
      try { gtag("event", eventName, params || {}); } catch (e) {}
      if (adsKey) {
        var sendTo = GADS.filter(function (a) { return a.labels[adsKey]; }).map(function (a) { return a.id + "/" + a.labels[adsKey]; });
        if (sendTo.length) {
          var c = { send_to: sendTo };
          if (adsParams) { for (var k in adsParams) { if (Object.prototype.hasOwnProperty.call(adsParams, k)) c[k] = adsParams[k]; } }
          try { gtag("event", "conversion", c); } catch (e) {}
        }
      }
    }
    var fb = FB_EVENTS[eventName];
    if (fb && typeof fbq === "function") {
      try { fbq("track", fb, adsParams || {}); } catch (e) {}
    }
  }

  // Enhanced Conversions: hand Google the customer's own contact details so it
  // can match a lead to the ad click that drove it. gtag SHA-256-hashes these
  // client-side before they leave the browser, and the customer gave us them.
  // Needs Enhanced Conversions switched ON for the action in Google Ads.
  function setUserData(p) {
    try {
      if (typeof gtag !== "function") return;
      var ud = {};
      if (p.email) ud.email = String(p.email).trim().toLowerCase();
      if (p.phone) {
        var digits = String(p.phone).replace(/\D/g, "");
        if (digits.length === 10) digits = "1" + digits;
        if (digits.length === 11 && digits.charAt(0) === "1") ud.phone_number = "+" + digits;
      }
      var nm = String(p.name || "").trim().split(/\s+/);
      if (nm.length >= 2) ud.address = { first_name: nm[0], last_name: nm.slice(1).join(" ") };
      if (ud.email || ud.phone_number) gtag("set", "user_data", ud);
    } catch (e) { /* enhanced data is best-effort; never block the conversion */ }
  }

  // Cloe's call-back, once /api/contact has saved it (success:true; the widget
  // checks): the same conversion as a form lead, so it counts in GA4, the Ads
  // "Submit lead form" action and Meta's Lead (Michael, 2026-11-11).
  // preventDefault tells the widget not to fire its own GA4 event.
  window.addEventListener("ask:lead", function (ev) {
    ev.preventDefault();
    var d = ev.detail || {};
    setUserData(d);
    track("generate_lead",
      { value: 1.0, currency: "USD", form_location: "chat: Cloe" },
      "lead",
      { value: 1.0, currency: "USD" });
  });

  /* ---------- Step 2: optional details ----------
     The forms require first and last name, phone and email, with the space
     optional (Michael, 2026-12-21; name and phone only from 2026-11-11). The lead is saved and the conversion
     has fired by the time this renders, so everything here is a bonus: the
     space when it wasn't given, the address and a note. A designer texts to set the visit (there is no self-booking,
     since 2026-09-29). */
  function mountDetailsStep(success, token, lead) {
    if (success.querySelector(".addr-step")) return;
    var inp = 'style="width:100%;min-width:0;padding:11px 13px;border:1.5px solid var(--line,#E4E1DA);border-radius:8px;font:inherit;font-size:15px;background:#fff"';
    var box = document.createElement("div");
    box.className = "addr-step";
    box.innerHTML =
      '<p class="addr-step__or">We\u2019ll text you within one business day to find a time.</p>' +
      '<details class="addr-step__more"><summary>' + (lead.email ? 'Add your address (optional)' : 'Add your email and address (optional)') + '</summary>' +
        '<div class="addr-step__fields">' +
          (lead.email ? '' : '<input class="addr-email" type="email" autocomplete="email" placeholder="Email (for your design and quote)" ' + inp + '>') +
          (lead.interest ? '' : '<select class="addr-project" ' + inp + '><option value="">What space? (optional)</option><option>Walk-In Closet</option><option>Reach-In Closet</option><option>Custom Cabinets</option><option>Kitchen Cabinets</option><option>Bathroom Vanity</option><option>Pantry</option><option>Garage Storage</option><option>Home Office</option><option>Laundry / Mudroom</option><option>Media / Wall Unit</option><option>Multiple Spaces</option></select>') +
          '<input class="addr-street" type="text" autocomplete="address-line1" placeholder="Street address" ' + inp + '>' +
          '<div class="addr-step__csz"><input class="addr-city" type="text" autocomplete="address-level2" placeholder="City" ' + inp + '><input class="addr-state" type="text" autocomplete="address-level1" placeholder="TN" maxlength="2" ' + inp + '><input class="addr-zip" type="text" inputmode="numeric" autocomplete="postal-code" placeholder="ZIP" ' + inp + '></div>' +
          '<textarea class="addr-msg" rows="2" placeholder="Anything we should know about the space?" ' + inp + '></textarea>' +
          '<button type="button" class="btn btn--ink btn--block addr-save">Save details</button>' +
        '</div>' +
      '</details>';
    success.appendChild(box);
    var btn = box.querySelector(".addr-save");
    btn.addEventListener("click", function () {
      var q = function (c) { var e = box.querySelector(c); return e ? e.value.trim() : ""; };
      var payload = { token: token, email: q(".addr-email"), interest: q(".addr-project"), message: q(".addr-msg"),
        address_street: q(".addr-street"), address_city: q(".addr-city"), address_state: q(".addr-state"), address_zip: q(".addr-zip") };
      if (!payload.email && !payload.interest && !payload.message && !payload.address_street && !payload.address_city && !payload.address_zip) { fadeOut("No problem — we’ll grab it when we call."); return; }
      btn.disabled = true; btn.textContent = "Saving…";
      fetch("/api/contact-address", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        .then(function (r) { fadeOut(r.ok ? "Got it — thank you!" : "Thanks! We’ll confirm the details when we call."); })
        .catch(function () { fadeOut("Thanks! We’ll confirm the details when we call."); });
    });
    function fadeOut(msg) {
      var d = box.querySelector(".addr-step__more");
      if (d) d.innerHTML = '<p style="margin:0;font-size:.95rem;color:var(--ink-soft,#3A362F)">' + msg + "</p>";
    }
  }

  /* A design sent from the 3D studio (planner/send.js) lands on /thank-you. The studio
     runs no tags, so the conversion for that saved lead (success:true, checked there)
     fires here, once: the note it left for this tab is removed first. */
  (function studioLead() {
    if (!/^\/thank-you(\.html)?\/?$/.test(location.pathname)) return;
    var lead = null;
    try { lead = JSON.parse(sessionStorage.getItem("ncc_studio_lead") || "null"); sessionStorage.removeItem("ncc_studio_lead"); } catch (e) {}
    if (!lead || !lead.email || Date.now() - lead.at > 600000) return;
    setUserData(lead);
    track("generate_lead",
      { value: 1.0, currency: "USD", form_location: "website/planner" },
      "lead",
      { value: 1.0, currency: "USD" });
    // The tags load on the first touch or after a few seconds; load them now.
    try { window.dispatchEvent(new Event("scroll")); } catch (e) {}
    var box = document.querySelector("#main .section .wrap");
    if (!box) return;
    var h = box.querySelector("h1"), p = box.querySelector(".lead"), more = box.querySelector(".btn--ghost");
    if (h) h.textContent = lead.design_saved ? "Your design is in." : "Your request is in.";
    if (p) p.textContent = lead.design_saved
      ? "A National Closet Company designer will open it, then text or call within one business day to set up your free design visit."
      : "Your contact details came through, but the drawing didn\u2019t. Your design is still saved in the studio, so your designer can go over it with you.";
    if (more) { more.href = "/planner/"; more.textContent = "Back to my design"; }
    document.querySelectorAll(".studio-band").forEach(function (b) { b.remove(); });
    if (lead.token) mountDetailsStep(box, lead.token, { email: lead.email, interest: "design" });
  })();

  /* Click-to-call conversion — any tel: link (delegated, capture phase so it
     still counts even if another handler stops propagation). Never blocks the call. */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) track("contact", { method: "phone", link_url: a.getAttribute("href") }, "call");
  }, true);

  /* Consultation / "Book" & "Request a Bid" CTA clicks — a funnel signal only
     (GA4, not an Ads conversion), since they just scroll to the on-page form. */
  document.querySelectorAll('a[href="#consult"], a[href="/#consult"], a[href="#partner-form"]').forEach(function (a) {
    a.addEventListener("click", function () { track("consult_cta_click", { cta: a.getAttribute("href") }); });
  });

  /* The 3D design studio's CTAs (/planner/): a funnel signal in GA4 with where it was
     tapped, never a lead or an Ads conversion (2026-12-31; tools/site-build/studio.py). */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href="/planner/"]');
    if (a) track("studio_cta_click", { placement: a.getAttribute("data-studio") || "text", page_path: location.pathname });
  }, true);

  /* The home page's finish picker: the same closet, rendered in the studio in each finish. */
  document.querySelectorAll("[data-finishes]").forEach(function (box) {
    var img = box.querySelector(".studio-shot img"), dots = box.querySelectorAll("[data-finish]");
    dots.forEach(function (b) {
      b.addEventListener("click", function () {
        var f = "/img/studio-closet-" + b.getAttribute("data-finish");
        img.srcset = f + "-640.webp 640w, " + f + ".webp 1200w";
        img.src = f + "-640.webp";
        img.alt = b.getAttribute("data-alt");
        dots.forEach(function (d) { d.setAttribute("aria-pressed", d === b ? "true" : "false"); });
      });
    });
  });

  /* ---------- Nav scroll state ---------- */
  var nav = document.querySelector(".nav");
  var mobicta = document.querySelector(".mobicta");
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle("scrolled", y > 12);
    if (mobicta) mobicta.classList.toggle("show", y > 560);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile drawer ---------- */
  var burger = document.querySelector(".hamburger");
  var drawer = document.querySelector(".drawer");
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove("open");
    if (burger) burger.classList.remove("open");
    document.body.style.overflow = "";
    if (burger) burger.setAttribute("aria-expanded", "false");
  }
  if (burger && drawer) {
    burger.addEventListener("click", function () {
      var open = drawer.classList.toggle("open");
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
    });
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeDrawer);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });
  }

  /* ---------- "Free design" CTAs ----------
     Every CTA links to /#consult, the home page's request form. A page with its
     own form (id="consult") keeps the visitor there and scrolls to it instead. */
  var consult = document.getElementById("consult");
  if (consult && location.pathname !== "/") {
    document.querySelectorAll('a[href="/#consult"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        closeDrawer();
        consult.scrollIntoView({ behavior: "smooth", block: "start" });
        var first = consult.querySelector("input:not([type=hidden]):not([tabindex='-1'])");
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 400);
        if (history.replaceState) history.replaceState(null, "", "#consult");
      });
    });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Count-up stats ---------- */
  var counters = document.querySelectorAll("[data-count]");
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dec = (el.getAttribute("data-dec") === "1");
    var dur = 1600, start = null;
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = target * eased;
      el.textContent = dec ? val.toFixed(1) : Math.round(val).toLocaleString();
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = dec ? target.toFixed(1) : Math.round(target).toLocaleString();
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animateCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".faq__q").forEach(function (q) {
    q.addEventListener("click", function () {
      var item = q.closest(".faq__item");
      var ans = item.querySelector(".faq__a");
      var open = item.classList.toggle("open");
      q.setAttribute("aria-expanded", open ? "true" : "false");
      ans.style.maxHeight = open ? ans.scrollHeight + "px" : "0px";
    });
  });
  window.addEventListener("resize", function () {
    document.querySelectorAll(".faq__item.open .faq__a").forEach(function (a) {
      a.style.maxHeight = a.scrollHeight + "px";
    });
  });

  /* ---------- Lead form -> /api/contact ---------- */
  // Anti-spam: an invisible Cloudflare Turnstile token, a hidden honeypot field,
  // and a min-fill-time trap. All three are verified server-side and FAIL OPEN,
  // so a real customer is never blocked. The Turnstile script loads once.
  var TURNSTILE_SITEKEY = "0x4AAAAAAEeAHgFn213WJdnQ";
  // Explicitly render each widget once the API is ready — reliable when the
  // .cf-turnstile divs are injected by JS (auto-render only catches divs that
  // exist at script-load time). Idempotent per div.
  window.__renderTS = function () {
    if (!window.turnstile) return;
    document.querySelectorAll(".cf-turnstile").forEach(function (el) {
      if (el.dataset.tsr) return;
      el.dataset.tsr = "1";
      try { window.turnstile.render(el, { sitekey: TURNSTILE_SITEKEY, size: "flexible" }); } catch (e) {}
    });
  };
  window.__onTS = function () { window.__renderTS(); };
  // Load the Turnstile API only once a lead form is near the viewport or
  // focused — on the paid landing pages the form sits a screen down, and
  // loading it at page start cost the hero its paint (LCP). The server fails
  // open on a missing token, so a lightning-fast submit is never blocked.
  window.__loadTS = function () {
    if (window.__tsLoad) return;
    window.__tsLoad = true;
    var _ts = document.createElement("script");
    _ts.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__onTS&render=explicit";
    _ts.async = true; _ts.defer = true;
    document.head.appendChild(_ts);
  };
  (function () {
    var forms = document.querySelectorAll("form[data-lead]");
    if (!forms.length) return;
    forms.forEach(function (form) { form.addEventListener("focusin", window.__loadTS, { once: true }); });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { window.__loadTS(); io.disconnect(); }
      }, { rootMargin: "600px 0px" });
      forms.forEach(function (form) { io.observe(form); });
    } else {
      window.addEventListener("load", function () { setTimeout(window.__loadTS, 2500); });
    }
  })();

  function gaCookie(re) { try { var m = document.cookie.match(re); return m ? m[1] : ""; } catch (e) { return ""; } }
  document.querySelectorAll("form[data-lead]").forEach(function (form) {
    // Aggregate-only diagnostics for the five paid landing pages. A fresh
    // random form-instance id deduplicates each stage, never follows a person
    // between pages, and is not sent to Google. No contact data or click ids.
    // Only the existing generate_lead path below is a conversion.
    var funnelPath = location.pathname.replace(/\/$/, "");
    var funnelEnabled = ["/free-design", "/custom-pantry-nashville", "/custom-garage-storage-nashville", "/custom-closet-cost-nashville", "/luxury-closets-nashville"].indexOf(funnelPath) !== -1;
    var funnelSent = Object.create(null);
    var funnelId = Date.now().toString(36) + Math.random().toString(36).slice(2, 13);
    var funnelSource = "other";
    if (funnelEnabled) {
      try {
        var q = new URLSearchParams(location.search);
        if (q.get("gclid") || q.get("wbraid") || q.get("gbraid") || ((q.get("utm_source") || "").toLowerCase() === "google" && /^(cpc|ppc|paidsearch)$/i.test(q.get("utm_medium") || ""))) funnelSource = "google_ads_entry";
        else if (getAttribution().gclid) funnelSource = "google_ads_attributed";
      } catch (err) {}
    }
    function funnel(stage) {
      if (!funnelEnabled || funnelSent[stage]) return;
      funnelSent[stage] = true;
      try {
        var body = JSON.stringify({ p: funnelPath, i: funnelId, s: stage, c: funnelSource });
        if (!navigator.sendBeacon || !navigator.sendBeacon("/api/lead-funnel", body)) {
          fetch("/api/lead-funnel", { method: "POST", body: body, keepalive: true }).catch(function () {});
        }
      } catch (err) {}
      // Non-conversion analytics only. Never share the local random id here.
      track("ncc_lead_" + stage, { form_location: funnelPath });
    }
    if (funnelEnabled) {
      form.addEventListener("focusin", function () { funnel("start"); });
      form.addEventListener("input", function () { funnel("start"); });
      form.addEventListener("change", function () { funnel("start"); });
      form.addEventListener("invalid", function () {
        funnel("start"); funnel("attempt"); funnel("validation_error");
      }, true);
      if ("IntersectionObserver" in window) {
        var funnelIO = new IntersectionObserver(function (entries) {
          if (entries.some(function (entry) { return entry.isIntersecting; })) { funnel("visible"); funnelIO.disconnect(); }
        }, { threshold: .1 });
        funnelIO.observe(form);
      }
    }
    // Stamp when the form became available; the submit carries elapsed ms.
    var _renderTs = Date.now();
    // Hidden honeypot — display:none (a browser can't focus it, so it doesn't
    // autofill it: Chrome filled an off-screen one on cabinetmakerpro.com on
    // 2026-10-01 and a real lead was dropped), unfocusable, non-autofilling name.
    // A human never sees or fills it; a bot reading the HTML and filling every
    // field does.
    var _hp = document.createElement("input");
    _hp.type = "text"; _hp.name = "hp_url"; _hp.tabIndex = -1; _hp.autocomplete = "off";
    _hp.setAttribute("aria-hidden", "true");
    _hp.style.cssText = "display:none!important";
    form.appendChild(_hp);
    // Invisible/managed Turnstile widget, placed just above the submit button.
    var _tw = document.createElement("div");
    _tw.className = "cf-turnstile";
    _tw.setAttribute("data-sitekey", TURNSTILE_SITEKEY);
    _tw.setAttribute("data-size", "flexible");
    _tw.style.margin = "12px 0";
    var _sb = form.querySelector('button[type="submit"]');
    if (_sb && _sb.parentNode) _sb.parentNode.insertBefore(_tw, _sb); else form.appendChild(_tw);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      funnel("start"); funnel("attempt");
      var card = form.closest(".form-card") || form.parentElement;
      var success = card.querySelector(".form-success");
      var btn = form.querySelector('button[type="submit"]');
      var original = btn ? btn.innerHTML : "";
      if (btn) { btn.disabled = true; btn.innerHTML = "Sending…"; }

      function done(token) {
        if (btn) { btn.disabled = false; btn.innerHTML = original; }
        if (success) {
          form.style.display = "none";
          success.classList.add("show");
          success.scrollIntoView({ behavior: "smooth", block: "center" });
          if (token) mountDetailsStep(success, token, payload);
        }
      }
      // Only reached if the lead truly fails to save — surface it so the
      // customer is never told "received" when the request was actually lost.
      function fail(msg) {
        if (btn) { btn.disabled = false; btn.innerHTML = original; }
        var err = card.querySelector(".form-error");
        if (!err) {
          err = document.createElement("p");
          err.className = "form-error";
          err.setAttribute("role", "alert");
          err.style.cssText = "margin-top:14px;padding:12px 16px;border-radius:8px;background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;font-size:14px;line-height:1.5;text-align:left";
          form.appendChild(err);
        }
        err.textContent = msg || "Sorry — we couldn't send your request just now. Please call or text us at 615-488-3575 and we'll take care of you right away.";
        err.style.display = "";
      }

      var fd = new FormData(form);
      var payload = {
        first_name: (fd.get("first_name") || "").toString().trim(),
        last_name: (fd.get("last_name") || "").toString().trim(),
        phone: (fd.get("phone") || "").toString(),
        email: (fd.get("email") || "").toString(),
        interest: (fd.get("project") || "").toString(),
        message: (fd.get("msg") || "").toString(),
        source: "website" + (location.pathname === "/" ? "" : location.pathname),
        // Anti-spam signals (all verified server-side, all fail open).
        hp_url: (fd.get("hp_url") || "").toString(),
        hp_ms: String(Date.now() - _renderTs),
        cf_ts: (fd.get("cf-turnstile-response") || "").toString(),
        // GA4 client + session ids, so a booked consultation can later be attributed
        // to this visit (Measurement Protocol -> GA4 key event -> Google Ads import).
        ga_client_id: gaCookie(/(?:^|; )_ga=GA1\.\d\.([\d.]+)/),
        ga_session_id: gaCookie(/(?:^|; )_ga_EJEDXZZWJN=GS\d\.\d\.s?(\d+)/)
      };
      payload.name = (payload.first_name + " " + payload.last_name).trim();
      // Carry the ad click through with the lead. The server can't read any of
      // this itself — it only ever sees a POST to /api/contact.
      var attr = getAttribution();
      ["gclid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "landing_page", "referrer"].forEach(function (k) {
        if (attr[k]) payload[k] = attr[k];
      });
      function postLead() {
        return fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }).then(function (r) {
          // A 400 names the field to fix; show that, and don't retry it.
          if (r.status === 400) return r.json().catch(function () { return {}; }).then(function (b) { return { invalid: b.error || "" }; });
          if (!r.ok) throw new Error("http_" + r.status);
          return r.json().catch(function () { return {}; });
        });
      }
      // Show success ONLY when the lead is actually saved. Retry once on a
      // transient failure (e.g. a deploy blip), then surface an error rather
      // than telling the customer "received" on a lead that never saved.
      postLead()
        .catch(function () { return new Promise(function (res) { setTimeout(res, 1000); }).then(postLead); })
        .then(function (res) {
          // A dropped submission (honeypot / time-trap / spam heuristics) is answered
          // with HTTP 200 and {ok:true} on purpose, so a bot cannot tell it was filtered.
          // Only a real save returns success:true (functions/api/contact.js), so that is
          // the discriminator: without it, no conversion is reported and the visitor is
          // shown the failure message rather than a false "You're all set!".
          if (!res || res.success !== true) {
            funnel(res && res.invalid ? "validation_error" : "save_failed");
            fail(res && res.invalid); return;
          }
          funnel("saved");

          // Enhanced Conversions (setUserData, above).
          setUserData(payload);

          // Conversion fires only once the lead is actually saved — guaranteed by the
          // res.success gate above, not by any client-side bot check. value/currency
          // match the Ads "Submit lead form" action (1.0 USD). Note this fires
          // BEFORE the address step — the lead is already banked, so a customer
          // who skips the address still counts as a conversion.
          track("generate_lead",
            { value: 1.0, currency: "USD", form_location: payload.source },
            "lead",
            { value: 1.0, currency: "USD" });
          done(res && res.update_token);
        })
        .catch(function (err) { funnel("save_failed"); console.warn("lead save failed after retry", err); fail(); });
    });
  });

  /* ---------- Current year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

/* ===== Process section: paper plane flies through the 4 steps once; dotted trail appears only behind it (CSS-driven) ===== */
(function () {
  try {
    var fp = document.querySelector(".flightpath");
    if (!fp) return;
    var DUR = 14; // seconds — must match the CSS animation-duration on .fpfly__plane
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "fpfly"); svg.setAttribute("aria-hidden", "true");
    var guide = document.createElementNS(NS, "path"); guide.setAttribute("fill", "none"); guide.setAttribute("stroke", "none"); svg.appendChild(guide);
    var dotsG = document.createElementNS(NS, "g"); svg.appendChild(dotsG);
    fp.insertBefore(svg, fp.firstChild);
    var plane = document.createElement("div"); plane.className = "fpfly__plane"; plane.setAttribute("aria-hidden", "true");
    plane.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z"/></svg>';
    fp.appendChild(plane);

    function spline(p) {
      if (p.length < 2) return "";
      var d = "M " + p[0].x.toFixed(1) + " " + p[0].y.toFixed(1);
      for (var i = 0; i < p.length - 1; i++) {
        var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p[i + 1];
        d += " C " + (p1.x + (p2.x - p0.x) / 6).toFixed(1) + " " + (p1.y + (p2.y - p0.y) / 6).toFixed(1)
          + " " + (p2.x - (p3.x - p1.x) / 6).toFixed(1) + " " + (p2.y - (p3.y - p1.y) / 6).toFixed(1)
          + " " + p2.x.toFixed(1) + " " + p2.y.toFixed(1);
      }
      return d;
    }

    function build() {
      var els = fp.querySelectorAll(".fp-node__dot");
      if (!els.length) return;
      var box = fp.getBoundingClientRect();
      var W = fp.clientWidth, Hh = fp.clientHeight;
      svg.setAttribute("width", W); svg.setAttribute("height", Hh); svg.setAttribute("viewBox", "0 0 " + W + " " + Hh);
      var cs = [];
      els.forEach(function (d) { var r = d.getBoundingClientRect(); cs.push({ x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, r: r.width / 2 }); });
      var rad = cs[0].r;
      // Detect layout: horizontal row (desktop) vs vertically stacked (mobile).
      var minX = cs[0].x, maxX = cs[0].x, minY = cs[0].y, maxY = cs[0].y;
      cs.forEach(function (c) { if (c.x < minX) minX = c.x; if (c.x > maxX) maxX = c.x; if (c.y < minY) minY = c.y; if (c.y > maxY) maxY = c.y; });
      var vertical = (maxY - minY) > (maxX - minX);
      var last = cs[cs.length - 1];
      var pts;
      if (vertical) {
        // Mobile: glide straight DOWN, just to the right of the stacked step
        // markers (in the gap before the text), weaving gently past each one.
        var ampV = 8;
        pts = [{ x: cs[0].x + rad + 6, y: cs[0].y - rad - 40 }];
        cs.forEach(function (c, i) {
          pts.push({ x: c.x + rad + 6 + (i % 2 === 0 ? -ampV : ampV), y: c.y });
        });
        pts.push({ x: last.x + rad + 6, y: last.y + rad + 40 });
      } else {
        // Desktop: a gentle glide that weaves just above/below each step across
        // the row (no looping).
        var cy = cs[0].y, amp = rad + 12;
        pts = [{ x: cs[0].x - rad - 50, y: cy }];
        cs.forEach(function (c, i) {
          pts.push({ x: c.x, y: cy + (i % 2 === 0 ? -amp : amp) });
        });
        pts.push({ x: last.x + rad + 50, y: cy - rad * 0.6 });
      }
      var d = spline(pts);
      guide.setAttribute("d", d);
      plane.style.setProperty("offset-path", 'path("' + d + '")');
      plane.style.setProperty("-webkit-offset-path", 'path("' + d + '")');
      var len = guide.getTotalLength();
      // Dots along the route; each fades in (via per-dot animation-delay) exactly
      // as the plane — moving linearly over DUR — reaches it, so the trail only
      // ever appears BEHIND the plane.
      while (dotsG.firstChild) dotsG.removeChild(dotsG.firstChild);
      for (var L = 0; L <= len; L += 13) {
        var pt = guide.getPointAtLength(L);
        var c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "fpfly__dot");
        c.setAttribute("cx", pt.x.toFixed(1)); c.setAttribute("cy", pt.y.toFixed(1)); c.setAttribute("r", "2.7");
        c.style.animationDelay = (L / len * DUR).toFixed(2) + "s";
        dotsG.appendChild(c);
      }
    }

    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 200); });
    window.addEventListener("load", function () { setTimeout(build, 120); });
    build();

    // Fly through once, the first time the section comes into view.
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (x) { if (x.isIntersecting) { fp.classList.add("is-flying"); io.unobserve(fp); } });
      }, { rootMargin: "0px 0px -14% 0px" });
      io.observe(fp);
    } else { fp.classList.add("is-flying"); }
  } catch (e) { /* never break the page over a flourish */ }
})();

/* ---------- Engagement time (first-party, blocker-resistant) ----------
   Measures how many seconds the visitor actively spends on this page (tab
   visible) and reports it to our OWN /api/pv-time via sendBeacon when they
   leave or background the tab. Same-origin, so ad blockers don't stop it the
   way they stop google-analytics.com. Purely additive — never affects the page. */
(function () {
  try {
    var path = location.pathname;
    if (/^\/(crm|api)(\/|$)/.test(path)) return;   // never track admin/API
    // One id per pageview: we report the RUNNING total on every hide/unload and
    // the server keeps the MAX, so an early tab-switch can't lock in a tiny time.
    var pvid = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    var activeMs = 0, last = Date.now(), visible = !document.hidden, lastSent = 0;
    // What the page saw on arrival: is this a session entry, and where from?
    // The server classifies it with the same rules as the edge log, which is
    // what lets the dashboard count real visitors instead of every request.
    var meta = {};
    try {
      var refHost = ""; if (document.referrer) refHost = new URL(document.referrer).hostname.replace(/^www\./, "").toLowerCase();
      var ourHost = location.hostname.replace(/^www\./, "").toLowerCase();
      var q = new URLSearchParams(location.search);
      meta = { e: (refHost && refHost === ourHost) ? 0 : 1, r: refHost.slice(0, 120), u: (q.get("utm_source") || "").slice(0, 80), m: (q.get("utm_medium") || "").slice(0, 80), g: (q.get("gclid") || q.get("wbraid") || q.get("gbraid")) ? 1 : 0 };
    } catch (e) {}

    function accrue() { if (visible) { var now = Date.now(); activeMs += now - last; last = now; } }
    function send() {
      accrue();
      var secs = Math.round(activeMs / 1000);
      if (secs < 1 || secs > 3600 || secs <= lastSent) return;   // only send growth
      lastSent = secs;
      try {
        var body = JSON.stringify({ p: path, s: secs, id: pvid, e: meta.e, r: meta.r, u: meta.u, m: meta.m, g: meta.g });
        if (navigator.sendBeacon) navigator.sendBeacon("/api/pv-time", body);
        else fetch("/api/pv-time", { method: "POST", body: body, keepalive: true });
      } catch (e) {}
    }
    document.addEventListener("visibilitychange", function () {
      accrue();
      if (document.hidden) { visible = false; send(); }   // backgrounding = leaving (mobile-safe)
      else { visible = true; last = Date.now(); }
    });
    window.addEventListener("pagehide", send);
    window.addEventListener("beforeunload", send);
  } catch (e) { /* engagement tracking is best-effort */ }

  /* ---------- Homepage: auto-fill "Latest from the blog" from the blog index ----------
     The Closet Cases page (/closet-cases) lists every post newest-first and gets a
     card for each new post, so we pull its first three cards into the homepage grid.
     Publishing a post updates the homepage automatically. The static cards already in
     the grid are the SEO/no-JS fallback if the fetch fails. */
  try {
    var latestGrid = document.getElementById("latest-posts");
    if (latestGrid) {
      fetch("/closet-cases", { credentials: "omit" })
        .then(function (r) { return r.ok ? r.text() : null; })
        .then(function (html) {
          if (!html) return;
          var doc = new DOMParser().parseFromString(html, "text/html");
          var cards = doc.querySelectorAll(".post-grid .post-card");
          if (cards.length < 3) return;
          var frag = document.createDocumentFragment();
          for (var i = 0; i < 3; i++) {
            var c = cards[i].cloneNode(true);
            c.setAttribute("data-reveal", "");
            if (i > 0) c.setAttribute("data-delay", String(i)); else c.removeAttribute("data-delay");
            c.classList.add("in");   // observer only watches nodes present at load; keep injected cards visible
            frag.appendChild(c);
          }
          latestGrid.innerHTML = "";
          latestGrid.appendChild(frag);
        })
        .catch(function () { /* keep the static fallback cards */ });
    }
  } catch (e) { /* best-effort progressive enhancement */ }
})();


/* ---------- Before/after sliders, gallery + blog filters (Sept 2026; the cost estimator removed 2026-11-08) ---------- */
(function () {
  // Before/after: the range input drives the --x custom property the CSS clips on.
  document.querySelectorAll("[data-ba]").forEach(function (ba) {
    var r = ba.querySelector(".ba__range"); if (!r) return;
    var set = function () { ba.style.setProperty("--x", r.value + "%"); };
    r.addEventListener("input", set); set();
  });

  // Filter chips: [data-filters="#grid"] buttons with data-filter; items carry data-cat="a b".
  document.querySelectorAll("[data-filters]").forEach(function (bar) {
    var target = document.querySelector(bar.getAttribute("data-filters")); if (!target) return;
    bar.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        bar.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on");
        var v = b.getAttribute("data-filter");
        target.querySelectorAll("[data-cat]").forEach(function (el) {
          var cats = (el.getAttribute("data-cat") || "").split(" ");
          el.hidden = !(v === "all" || cats.indexOf(v) >= 0);
        });
      });
    });
  });
})();

/* ---------- Homepage design-request card (#ballpark) (Sept 2026; the "text a photo" button and pill were removed 2026-11-09, Michael) ---------- */
(function () {

  // The hero card is a plain lead form since 2026-11-11 (Michael: "shorten the
  // form to generate more leads"): first and last name, phone and email (required
  // since 2026-12-21) and the space as an optional pick, like every other form;
  // the address is asked on the step after the save. Its space taps and size step are gone, and
  // the shared data-lead handler above sends it. No price is shown anywhere on
  // the site since 2026-11-08 (Michael: "remove pricing").

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href^="sms:"]');
    if (a && typeof gtag === "function") { try { gtag("event", "contact", { method: "sms", link_url: "sms" }); } catch (err) {} }
  }, true);
})();
