(function () {
  const LANG_KEY = "woyo-geely-lang";
  const INQUIRY_KEY = "woyo-geely-inquiries";
  const SEEN_KEY = "woyo-geely-inquiry-seen";
  const EMAIL = "info@woyomotors.com";
  const WA = "https://wa.me/8615396141688";
  const catalog = window.WOYO_CATALOG;
  const i18n = window.WOYO_I18N;

  function lang() {
    const stored = localStorage.getItem(LANG_KEY);
    return i18n[stored] ? stored : "en";
  }

  function t(key) {
    const pack = i18n[lang()] || i18n.en;
    return pack[key] || i18n.en[key] || key;
  }

  function familyLabel(family) {
    if (family === "galaxy") return t("familyGalaxy");
    if (family === "maple") return t("familyMaple");
    return t("familyGeely");
  }

  function hasPrice(model) {
    return Number.isFinite(model.priceMin) && Number.isFinite(model.priceMax);
  }

  function formatUsd(amount) {
    return "$" + Number(amount).toLocaleString("en-US");
  }

  function priceLabel(model) {
    if (!hasPrice(model)) return t("priceOnRequest");
    const term = model.priceTerm || "FCA Nansha";
    if (model.priceMin === model.priceMax) return formatUsd(model.priceMin) + " " + term;
    return formatUsd(model.priceMin) + " – " + formatUsd(model.priceMax) + " " + term;
  }

  function cardPriceHtml(model) {
    if (!hasPrice(model)) {
      return `<p class="card-price" data-i18n="priceOnRequest">${t("priceOnRequest")}</p>`;
    }
    return `<p class="card-price">${priceLabel(model)}</p>`;
  }

  function captionFor(photo) {
    if (photo.kind === "joycar" && photo.angle === "ex2") return t("captionJoycarEx2");
    if (photo.kind === "joycar") return t("captionJoycar");
    return t("captionCatalog");
  }

  function applyI18n() {
    const pack = i18n[lang()] || i18n.en;
    document.documentElement.lang = lang();
    document.documentElement.dir = pack.dir;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
    });
    document.querySelectorAll(".lang button").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.lang === lang() ? "true" : "false");
    });
  }

  function setLang(next) {
    if (!i18n[next]) return;
    localStorage.setItem(LANG_KEY, next);
    applyI18n();
    renderPage();
  }

  function header() {
    const page = document.body.dataset.page;
    const current = (name) => (page === name || (name === "models" && page === "model") ? 'aria-current="page"' : "");
    return `
      <header class="site-header">
        <div class="wrap header-row">
          <a class="brand" href="/">
            <strong>WOYO</strong>
            <span data-i18n="brandSub">Geely export wholesale</span>
          </a>
          <button class="menu-btn" type="button" data-menu data-i18n="menu">Menu</button>
          <nav class="nav" data-nav>
            <a href="/" data-i18n="navHome" ${current("home")}>Home</a>
            <a href="/models.html" data-i18n="navModels" ${current("models")}>Models</a>
            <a href="/delivery.html" data-i18n="navDelivery" ${current("delivery")}>Delivery cases</a>
            <a href="/process.html" data-i18n="navProcess" ${current("process")}>Process</a>
            <a href="/port.html" data-i18n="navPort" ${current("port")}>Port &amp; Logistics</a>
            <a href="/about.html" data-i18n="navAbout" ${current("about")}>About</a>
            <a href="/faq.html" data-i18n="navFaq" ${current("faq")}>FAQ</a>
            <a href="/inquiry.html" data-i18n="navInquiry" ${current("inquiry")}>Inquiry</a>
            <div class="lang" role="group" aria-label="Language">
              <button type="button" data-lang="en">EN</button>
              <button type="button" data-lang="ru">RU</button>
              <button type="button" data-lang="es">ES</button>
              <button type="button" data-lang="ar">AR</button>
            </div>
            <a class="gold-btn" href="/inquiry.html" data-i18n="inquire">Inquire</a>
          </nav>
        </div>
      </header>`;
  }

  function footer() {
    return `
      <footer class="site-footer">
        <div class="wrap footer-grid">
          <div>
            <p><strong data-i18n="footerBrand">WOYO Motors</strong></p>
            <p data-i18n="footerLegal"></p>
            <p data-i18n="footerPhotos"></p>
          </div>
          <div>
            <p><strong data-i18n="contactDirect">Direct contact</strong></p>
            <p>Email: <a href="mailto:info@woyomotors.com">info@woyomotors.com</a></p>
            <p>WhatsApp: <a href="https://wa.me/8615396141688" rel="noopener noreferrer">+86 153 9614 1688</a></p>
          </div>
          <nav class="footer-links" aria-label="Footer">
            <a href="/" data-i18n="navHome">Home</a>
            <a href="/models.html" data-i18n="navModels">Models</a>
            <a href="/about.html" data-i18n="navAbout">About</a>
            <a href="/faq.html" data-i18n="navFaq">FAQ</a>
            <a href="/inquiry.html" data-i18n="navInquiry">Inquiry</a>
            <a href="/privacy.html" data-i18n="navPrivacy">Privacy Policy</a>
            <a href="/process.html" data-i18n="navProcess">Process</a>
            <a href="/port.html" data-i18n="navPort">Port &amp; Logistics</a>
            <a href="/delivery.html" data-i18n="navDelivery">Delivery cases</a>
          </nav>
        </div>
      </footer>`;
  }

  function inquiryForm(id) {
    return `
      <form class="inquiry" data-inquiry-form="${id}">
        <label><span data-i18n="name">Name</span><input name="name" required></label>
        <label><span data-i18n="company">Company</span><input name="company"></label>
        <label><span data-i18n="country">Country / market</span><input name="country" required></label>
        <label><span data-i18n="contact">Email or WhatsApp</span><input name="contact" required></label>
        <label class="full"><span data-i18n="modelsField">Models of interest</span><input name="models" required></label>
        <label><span data-i18n="quantity">Quantity or mix</span><input name="quantity"></label>
        <label><span data-i18n="destination">Destination port</span><input name="destination"></label>
        <label class="full"><span data-i18n="message">Message</span><textarea name="message"></textarea></label>
        <p class="fine full" data-i18n="ctaLead">Send the inquiry by email or WhatsApp. Prices, stock, and shipping terms are confirmed after inquiry.</p>
        <div class="full inquiry-actions">
          <button class="gold-btn" type="submit" data-action="email" data-i18n="submitEmail">Send by email</button>
          <button class="ghost" type="button" data-action="whatsapp" data-i18n="submitWhatsApp">Send by WhatsApp</button>
          <button class="ghost" type="button" data-action="copy" data-i18n="copyInquiry">Copy inquiry</button>
          <button class="ghost" type="button" data-action="draft" data-i18n="saveDraft">Save draft on this device</button>
        </div>
        <p class="form-msg" data-form-msg hidden></p>
      </form>`;
  }

  function modal() {
    return `
      <div class="modal-backdrop" data-modal>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="inquiry-title">
          <div class="modal-top">
            <div>
              <p class="kicker">WOYO Motors</p>
              <h2 id="inquiry-title" data-i18n="popupTitle">Wholesale inquiry</h2>
              <p class="lead" data-i18n="popupLead"></p>
            </div>
            <button class="icon-btn" type="button" data-close-inquiry aria-label="Close">×</button>
          </div>
          ${inquiryForm("popup")}
        </div>
      </div>`;
  }

  function mountChrome() {
    if (!document.querySelector(".site-header")) {
      const headerHost = document.querySelector("[data-header]");
      if (headerHost) headerHost.outerHTML = header();
      else document.body.insertAdjacentHTML("afterbegin", header());
    }
    if (!document.querySelector(".site-footer")) {
      const footerHost = document.querySelector("[data-footer]");
      if (footerHost) footerHost.outerHTML = footer();
      else document.body.insertAdjacentHTML("beforeend", footer());
    }
    if (!document.querySelector("[data-modal]")) {
      document.body.insertAdjacentHTML("beforeend", modal());
    }
  }

  function card(model) {
    return `
      <article class="card" data-family="${model.family}">
        <a href="/models/${encodeURIComponent(model.slug)}/">
          <img src="/${model.card}" alt="${model.en} front three-quarter catalog photo">
        </a>
        <div class="card-body">
          <p class="meta">${familyLabel(model.family)}</p>
          <h3>${model.en}</h3>
          ${cardPriceHtml(model)}
          <p class="caption">${t("captionCatalog")}</p>
          <div class="card-actions">
            <a class="ghost" href="/models/${encodeURIComponent(model.slug)}/" data-i18n="viewModel">View model</a>
            <a class="gold-btn" href="/inquiry.html?model=${encodeURIComponent(model.en)}" data-i18n="inquireModel">Inquire</a>
          </div>
        </div>
      </article>`;
  }

  function renderHome() {
    const featured = ["coolray", "emgrand", "xingyue_l", "boyue_l", "galaxy_e5", "xingyuan", "galaxy_xingyao_6", "galaxy_xingyao_8"];
    const host = document.querySelector("[data-featured]");
    if (host) {
      host.innerHTML = featured
        .map((slug) => catalog.models.find((m) => m.slug === slug))
        .filter(Boolean)
        .map(card)
        .join("");
    }
    const cases = document.querySelector("[data-home-cases]");
    if (cases) cases.innerHTML = deliveryCases().slice(0, 4).map(figure).join("");
  }

  function renderModels(filter) {
    const host = document.querySelector("[data-model-grid]");
    if (!host) return;
    const current = filter || host.dataset.filter || "all";
    host.dataset.filter = current;
    const list = catalog.models.filter((m) => current === "all" || m.family === current);
    host.innerHTML = list.map(card).join("");
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.filter === current ? "true" : "false");
    });
  }

  function findModel(slug) {
    return catalog.models.find((m) => m.slug === slug);
  }

  function renderLegacyModel() {
    const host = document.querySelector("[data-model-page]");
    if (!host) return;
    const slug = new URLSearchParams(location.search).get("slug");
    const model = findModel(slug);
    if (model) {
      location.replace("/models/" + encodeURIComponent(model.slug) + "/");
      return;
    }
    document.title = t("notFoundTitle") + " · WOYO Motors";
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex,follow");
    host.innerHTML = `<h1 data-i18n="notFoundTitle">${t("notFoundTitle")}</h1><p data-i18n="missingModel">${t("missingModel")}</p><p><a href="/models.html">${t("backModels")}</a></p>`;
  }

  function deliveryCases() {
    return [
      { src: "/images/delivery/xingyao6_handover_red_bow.jpg", title: "Galaxy Xingyao 6", caption: "captionXingyao6Bow" },
      { src: "/images/delivery/xingyao6_headlight_bow.jpg", title: "Galaxy Xingyao 6", caption: "captionXingyao6Lamp" },
      { src: "/images/delivery/xingyao6_showroom_rear.jpg", title: "Galaxy Xingyao 6", caption: "captionXingyao6Rear" },
      { src: "/images/delivery/xingyao8_showroom_front34.jpg", title: "Galaxy Xingyao 8", caption: "captionXingyao8" },
      { src: "/images/delivery/xingyao8_showroom_rear34.jpg", title: "Galaxy Xingyao 8", caption: "captionXingyao8" },
      { src: "/images/delivery/xingyao8_rear.jpg", title: "Galaxy Xingyao 8", caption: "captionXingyao8" },
      { src: "/images/delivery/xingyao8_charging.jpg", title: "Galaxy Xingyao 8", caption: "captionXingyao8" }
    ];
  }

  function logistics() {
    return [
      { src: "/images/port/nansha_jinyang_terminal.jpg", title: "Guangzhou Port Jinyang Terminal", caption: "captionPort" },
      { src: "/images/port/nansha_yard_aerial.jpg", title: "Nansha export yard aerial", caption: "captionPort" },
      { src: "/images/port/nansha_yard_aerial_close.jpg", title: "Nansha export yard close aerial", caption: "captionPort" },
      { src: "/images/port/nansha_roro_chang_fa_long.jpg", title: "Nansha / CHANG FA LONG berthing", caption: "captionPort" },
      { src: "/images/port/nansha_roro_loading_ramp.jpg", title: "Nansha Ro-Ro loading ramp", caption: "captionPort" },
      { src: "/images/port/nansha_yard_quay.jpg", title: "Nansha yard beside the berth", caption: "captionPort" },
      { src: "/images/delivery/nansha_carrier_line.jpg", title: "Nansha logistics · line of car carriers", caption: "captionCarrier" },
      { src: "/images/delivery/nansha_carriers_pair.jpg", title: "Nansha logistics · two car carriers", caption: "captionCarrier" },
      { src: "/images/delivery/nansha_carrier_side.jpg", title: "Nansha logistics · car carrier side", caption: "captionCarrier" },
      { src: "/images/delivery/nansha_carrier_rear.jpg", title: "Nansha logistics · car carrier rear", caption: "captionCarrier" },
      { src: "/images/delivery/nansha_carrier_street.jpg", title: "Nansha logistics · carriers on the street", caption: "captionCarrier" }
    ];
  }

  function figure(item) {
    return `
      <figure>
        <img src="${item.src}" alt="${item.title}">
        <figcaption><strong>${item.title}</strong><br>${t(item.caption)}</figcaption>
      </figure>`;
  }

  function renderDelivery() {
    const cases = document.querySelector("[data-cases]");
    const logs = document.querySelector("[data-logistics]");
    if (cases) cases.innerHTML = deliveryCases().map(figure).join("");
    if (logs) logs.innerHTML = logistics().map(figure).join("");
  }

  function savedInquiries() {
    try {
      return JSON.parse(localStorage.getItem(INQUIRY_KEY) || "[]");
    } catch (err) {
      return [];
    }
  }

  function renderSaved() {
    const host = document.querySelector("[data-saved]");
    if (!host) return;
    const rows = savedInquiries();
    if (!rows.length) {
      host.innerHTML = `<p class="note">${t("noSaved")}</p>`;
      return;
    }
    host.innerHTML = rows.map((row) => `
      <article class="saved-item">
        <strong>${escapeHtml(row.name)}</strong> · ${escapeHtml(row.country)}<br>
        ${row.company ? escapeHtml(row.company) + "<br>" : ""}
        ${escapeHtml(row.models)}<br>
        ${row.quantity ? escapeHtml(row.quantity) + "<br>" : ""}
        ${row.destination ? escapeHtml(row.destination) + "<br>" : ""}
        ${row.message ? escapeHtml(row.message) + "<br>" : ""}
        <span class="note">${escapeHtml(row.contact)} · ${escapeHtml(row.savedAt)}</span>
      </article>`).join("");
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function formData(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  function validateInquiry(data, msg) {
    if (!data.name || !data.country || !data.contact || !data.models) {
      msg.hidden = false;
      msg.textContent = t("required");
      return false;
    }
    return true;
  }

  function formatInquiry(data) {
    return [
      "WOYO Motors wholesale inquiry",
      "Name: " + (data.name || ""),
      "Company: " + (data.company || ""),
      "Country / market: " + (data.country || ""),
      "Contact: " + (data.contact || ""),
      "Models of interest: " + (data.models || ""),
      "Quantity or mix: " + (data.quantity || ""),
      "Destination port: " + (data.destination || ""),
      "Message: " + (data.message || "")
    ].join("\n");
  }

  function mailtoHref(data) {
    const subject = "WOYO Motors wholesale inquiry: " + (data.models || "catalog");
    return "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(formatInquiry(data));
  }

  function whatsappHref(data) {
    return WA + "?text=" + encodeURIComponent(formatInquiry(data));
  }

  function showMsg(form, text) {
    const msg = form.querySelector("[data-form-msg]");
    msg.hidden = false;
    msg.textContent = text;
  }

  async function copyInquiry(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }

  function prefillInquiryForms() {
    const model = new URLSearchParams(location.search).get("model");
    if (!model) return;
    document.querySelectorAll('input[name="models"]').forEach((field) => {
      if (!field.value) field.value = model;
    });
  }

  let inquirySeen = false;

  function markInquirySeen() {
    inquirySeen = true;
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch (err) {}
  }

  function hasSeenInquiry() {
    if (inquirySeen) return true;
    try { return Boolean(sessionStorage.getItem(SEEN_KEY)); } catch (err) { return false; }
  }

  function openInquiry(model) {
    markInquirySeen();
    const modalEl = document.querySelector("[data-modal]");
    modalEl.classList.add("open");
    const field = modalEl.querySelector('input[name="models"]');
    if (model && field && !field.value) field.value = model;
    modalEl.querySelector("input[name='name']").focus();
  }

  function closeInquiry() {
    const modalEl = document.querySelector("[data-modal]");
    if (modalEl && modalEl.classList.contains("open")) markInquirySeen();
    if (modalEl) modalEl.classList.remove("open");
  }

  function handleInquiryAction(form, action) {
    const data = formData(form);
    const msg = form.querySelector("[data-form-msg]");
    if (action !== "draft" && !validateInquiry(data, msg)) return;
    if (action === "email") {
      window.location.href = mailtoHref(data);
      showMsg(form, t("emailOpened"));
      return;
    }
    if (action === "whatsapp") {
      window.open(whatsappHref(data), "_blank", "noopener");
      showMsg(form, t("whatsappOpened"));
      return;
    }
    if (action === "copy") {
      copyInquiry(formatInquiry(data)).then(() => showMsg(form, t("copied"))).catch(() => showMsg(form, t("copyFailed")));
      return;
    }
    if (action === "draft") {
      if (!validateInquiry(data, msg)) return;
      const rows = savedInquiries();
      rows.unshift({ ...data, savedAt: new Date().toISOString() });
      localStorage.setItem(INQUIRY_KEY, JSON.stringify(rows));
      showMsg(form, t("draftSaved"));
      renderSaved();
    }
  }

  function bindForms() {
    document.querySelectorAll("[data-inquiry-form]").forEach((form) => {
      if (form.dataset.bound) return;
      form.dataset.bound = "1";
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        handleInquiryAction(form, "email");
      });
      form.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-action]");
        if (!btn || btn.getAttribute("type") === "submit") return;
        handleInquiryAction(form, btn.dataset.action);
      });
    });
  }

  function renderPage() {
    const page = document.body.dataset.page;
    if (page === "home") renderHome();
    if (page === "models") renderModels();
    if (page === "model" && document.querySelector("[data-model-page]")) renderLegacyModel();
    if (page === "delivery") renderDelivery();
    if (page === "inquiry") {
      const host = document.querySelector("[data-inquiry-page]");
      if (host && !host.querySelector("[data-inquiry-form]")) {
        host.innerHTML = inquiryForm("page");
      }
      bindForms();
      renderSaved();
    }
    prefillInquiryForms();
    applyI18n();
  }

  function bindUi() {
    document.body.addEventListener("click", (event) => {
      const langBtn = event.target.closest("[data-lang]");
      if (langBtn) setLang(langBtn.dataset.lang);
      if (event.target.closest("[data-menu]")) {
        document.querySelector("[data-nav]").classList.toggle("open");
      }
      const openBtn = event.target.closest("[data-open-inquiry]");
      if (openBtn) openInquiry(openBtn.dataset.model || "");
      if (event.target.closest("[data-close-inquiry]") || event.target.matches("[data-modal]")) closeInquiry();
      const filterBtn = event.target.closest("[data-filter]");
      if (filterBtn) renderModels(filterBtn.dataset.filter);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeInquiry();
    });
  }

  mountChrome();
  bindUi();
  bindForms();
  renderPage();

  if (document.body.dataset.page !== "inquiry" && !hasSeenInquiry()) {
    const onInquiryScroll = () => {
      if (hasSeenInquiry()) {
        window.removeEventListener("scroll", onInquiryScroll);
        return;
      }
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0 || window.scrollY <= 0) return;
      if (window.scrollY / scrollable >= 0.78) {
        window.removeEventListener("scroll", onInquiryScroll);
        openInquiry("");
      }
    };
    window.addEventListener("scroll", onInquiryScroll, { passive: true });
  }
})();
