(function () {
  const LANG_KEY = "woyo-geely-lang";
  const INQUIRY_KEY = "woyo-geely-inquiries";
  const SEEN_KEY = "woyo-geely-inquiry-seen";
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
    return `
      <header class="site-header">
        <div class="wrap header-row">
          <a class="brand" href="index.html">
            <strong>WOYO</strong>
            <span data-i18n="brandSub">Geely export wholesale</span>
          </a>
          <button class="menu-btn" type="button" data-menu data-i18n="menu">Menu</button>
          <nav class="nav" data-nav>
            <a href="index.html" data-i18n="navHome" ${page === "home" ? 'aria-current="page"' : ""}>Home</a>
            <a href="models.html" data-i18n="navModels" ${page === "models" || page === "model" ? 'aria-current="page"' : ""}>Models</a>
            <a href="delivery.html" data-i18n="navDelivery" ${page === "delivery" ? 'aria-current="page"' : ""}>Delivery cases</a>
            <a href="process.html" data-i18n="navProcess" ${page === "process" ? 'aria-current="page"' : ""}>Process</a>
            <a href="port.html" data-i18n="navPort" ${page === "port" ? 'aria-current="page"' : ""}>Port &amp; Logistics</a>
            <a href="inquiry.html" data-i18n="navInquiry" ${page === "inquiry" ? 'aria-current="page"' : ""}>Inquiry</a>
            <div class="lang" role="group" aria-label="Language">
              <button type="button" data-lang="en">EN</button>
              <button type="button" data-lang="ru">RU</button>
              <button type="button" data-lang="es">ES</button>
              <button type="button" data-lang="ar">AR</button>
            </div>
            <button class="gold-btn" type="button" data-open-inquiry data-i18n="inquire">Inquire</button>
          </nav>
        </div>
      </header>`;
  }

  function footer() {
    return `
      <footer class="site-footer">
        <div class="wrap">
          <p><strong data-i18n="footerBrand">WOYO Motors</strong></p>
          <p data-i18n="footerLegal"></p>
          <p data-i18n="footerPhotos"></p>
          <p><a href="port.html" data-i18n="navPort">Port &amp; Logistics</a></p>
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
        <label class="full"><span data-i18n="quantity">Quantity or mix</span><input name="quantity"></label>
        <label class="full"><span data-i18n="message">Message</span><textarea name="message"></textarea></label>
        <p class="fine full" data-i18n="ctaLead">The form stays in this browser and does not send email.</p>
        <div class="full submit-row"><button class="gold-btn" type="submit" data-i18n="submit">Save inquiry in this browser</button></div>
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
    const headerHost = document.querySelector("[data-header]");
    const footerHost = document.querySelector("[data-footer]");
    if (headerHost) headerHost.outerHTML = header();
    if (footerHost) footerHost.outerHTML = footer();
    document.body.insertAdjacentHTML("beforeend", modal());
  }

  function card(model) {
    return `
      <article class="card">
        <a href="model.html?slug=${encodeURIComponent(model.slug)}">
          <img src="${model.card}" alt="${model.en}">
        </a>
        <div class="card-body">
          <p class="meta">${familyLabel(model.family)}</p>
          <h3>${model.en}</h3>
          <p class="caption">${t("captionCatalog")}</p>
          <div class="card-actions">
            <a class="ghost" href="model.html?slug=${encodeURIComponent(model.slug)}" data-i18n="viewModel">View model</a>
            <button class="gold-btn" type="button" data-open-inquiry data-model="${model.en}" data-i18n="inquireModel">Inquire</button>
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

  function renderModel() {
    const host = document.querySelector("[data-model-page]");
    if (!host) return;
    const slug = new URLSearchParams(location.search).get("slug");
    const model = catalog.models.find((m) => m.slug === slug);
    if (!model) {
      host.innerHTML = `<p data-i18n="missingModel">${t("missingModel")}</p><p><a href="models.html">${t("backModels")}</a></p>`;
      return;
    }
    document.title = model.en + " · WOYO Geely wholesale";
    const hero = model.photos.find((p) => p.kind === "catalog" && p.angle === "front45") || model.photos[0];
    host.innerHTML = `
      <div class="model-hero">
        <img src="${hero.src}" alt="${model.en}">
        <div>
          <p class="kicker">${familyLabel(model.family)}</p>
          <h1>${model.en}</h1>
          <p class="lead">${model.cn}</p>
          <p class="banner">${captionFor(hero)}</p>
          <p class="note">${t("photoGap")}</p>
          <div class="hero-actions">
            <button class="gold-btn" type="button" data-open-inquiry data-model="${model.en}">${t("inquireModel")}</button>
            <a class="ghost" href="models.html">${t("backModels")}</a>
          </div>
        </div>
      </div>
      <h2 style="margin-top:36px">${t("gallery")}</h2>
      <div class="gallery">
        ${model.photos.map((p) => `
          <figure>
            <img src="${p.src}" alt="${model.en} ${t("angle_" + p.angle) || p.angle}">
            <figcaption>${captionFor(p)}</figcaption>
          </figure>`).join("")}
      </div>`;
  }

  function deliveryCases() {
    return [
      { src: "images/delivery/xingyao6_handover_red_bow.jpg", title: "Galaxy Xingyao 6", caption: "captionXingyao6Bow" },
      { src: "images/delivery/xingyao6_headlight_bow.jpg", title: "Galaxy Xingyao 6", caption: "captionXingyao6Lamp" },
      { src: "images/delivery/xingyao6_showroom_rear.jpg", title: "Galaxy Xingyao 6", caption: "captionXingyao6Rear" },
      { src: "images/delivery/xingyao8_showroom_front34.jpg", title: "Galaxy Xingyao 8", caption: "captionXingyao8" },
      { src: "images/delivery/xingyao8_showroom_rear34.jpg", title: "Galaxy Xingyao 8", caption: "captionXingyao8" },
      { src: "images/delivery/xingyao8_rear.jpg", title: "Galaxy Xingyao 8", caption: "captionXingyao8" },
      { src: "images/delivery/xingyao8_charging.jpg", title: "Galaxy Xingyao 8", caption: "captionXingyao8" }
    ];
  }

  function logistics() {
    return [
      { src: "images/port/nansha_jinyang_terminal.jpg", title: "Guangzhou Port Jinyang Terminal", caption: "captionPort" },
      { src: "images/port/nansha_yard_aerial.jpg", title: "Nansha export yard aerial", caption: "captionPort" },
      { src: "images/port/nansha_yard_aerial_close.jpg", title: "Nansha export yard close aerial", caption: "captionPort" },
      { src: "images/port/nansha_roro_chang_fa_long.jpg", title: "Nansha / CHANG FA LONG berthing", caption: "captionPort" },
      { src: "images/port/nansha_roro_loading_ramp.jpg", title: "Nansha Ro-Ro loading ramp", caption: "captionPort" },
      { src: "images/port/nansha_yard_quay.jpg", title: "Nansha yard beside the berth", caption: "captionPort" },
      { src: "images/delivery/nansha_carrier_line.jpg", title: "Nansha logistics · line of car carriers", caption: "captionCarrier" },
      { src: "images/delivery/nansha_carriers_pair.jpg", title: "Nansha logistics · two car carriers", caption: "captionCarrier" },
      { src: "images/delivery/nansha_carrier_side.jpg", title: "Nansha logistics · car carrier side", caption: "captionCarrier" },
      { src: "images/delivery/nansha_carrier_rear.jpg", title: "Nansha logistics · car carrier rear", caption: "captionCarrier" },
      { src: "images/delivery/nansha_carrier_street.jpg", title: "Nansha logistics · carriers on the street", caption: "captionCarrier" }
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
        ${row.message ? escapeHtml(row.message) + "<br>" : ""}
        <span class="note">${escapeHtml(row.contact)} · ${escapeHtml(row.savedAt)}</span>
      </article>`).join("");
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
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
    if (modalEl.classList.contains("open")) markInquirySeen();
    modalEl.classList.remove("open");
  }

  function bindForms() {
    document.querySelectorAll("[data-inquiry-form]").forEach((form) => {
      if (form.dataset.bound) return;
      form.dataset.bound = "1";
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        const msg = form.querySelector("[data-form-msg]");
        if (!data.name || !data.country || !data.contact || !data.models) {
          msg.hidden = false;
          msg.textContent = t("required");
          return;
        }
        const rows = savedInquiries();
        rows.unshift({ ...data, savedAt: new Date().toISOString() });
        localStorage.setItem(INQUIRY_KEY, JSON.stringify(rows));
        msg.hidden = false;
        msg.textContent = t("saved");
        form.reset();
        renderSaved();
        sessionStorage.setItem(SEEN_KEY, "1");
      });
    });
  }

  function renderPage() {
    const page = document.body.dataset.page;
    if (page === "home") renderHome();
    if (page === "models") renderModels();
    if (page === "model") renderModel();
    if (page === "delivery") renderDelivery();
    if (page === "inquiry") {
      const host = document.querySelector("[data-inquiry-page]");
      if (host && !host.dataset.ready) {
        host.innerHTML = inquiryForm("page");
        host.dataset.ready = "1";
        bindForms();
      }
      renderSaved();
    }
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
