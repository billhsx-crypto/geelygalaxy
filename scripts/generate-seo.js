#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://geelygalaxy.com.cn";
const EMAIL = "info@woyomotors.com";
const PHONE_DISPLAY = "+86 153 9614 1688";
const PHONE_TEL = "+86-153-9614-1688";
const WA = "https://wa.me/8615396141688";
const ASSET_V = "20261231-price";
const LASTMOD = "2026-12-31";
const FEATURED = [
  "coolray",
  "emgrand",
  "xingyue_l",
  "boyue_l",
  "galaxy_e5",
  "xingyuan",
  "galaxy_xingyao_6",
  "galaxy_xingyao_8"
];

const ANGLE_LABEL = {
  front45: "Front 3/4",
  front: "Front",
  side: "Side",
  rear: "Rear",
  rear45: "Rear 3/4",
  rhd: "RHD library",
  ex2: "Library EX2 view",
  lifestyle: "Library lifestyle",
  detail: "Library detail"
};

const FAMILY_LABEL = {
  geely: "Geely",
  galaxy: "Galaxy",
  maple: "Maple"
};

function loadCatalog() {
  const source = fs.readFileSync(path.join(ROOT, "js/catalog.js"), "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context);
  if (!context.window.WOYO_CATALOG || !Array.isArray(context.window.WOYO_CATALOG.models)) {
    throw new Error("js/catalog.js did not define WOYO_CATALOG.models");
  }
  return context.window.WOYO_CATALOG;
}

function jpegSize(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
      continue;
    }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
    }
    const size = buf.readUInt16BE(offset + 2);
    offset += 2 + size;
  }
  return null;
}

function imageSize(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) throw new Error("Missing image: " + relPath);
  return jpegSize(abs) || { width: 1400, height: 1050 };
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function familyLabel(family) {
  return FAMILY_LABEL[family] || "Geely";
}

function hasPrice(model) {
  return Number.isFinite(model.priceMin) && Number.isFinite(model.priceMax);
}

function formatUsd(amount) {
  return "$" + Number(amount).toLocaleString("en-US");
}

function priceLabel(model) {
  if (!hasPrice(model)) return "Price on request";
  const term = model.priceTerm || "FCA Nansha";
  if (model.priceMin === model.priceMax) return formatUsd(model.priceMin) + " " + term;
  return formatUsd(model.priceMin) + " – " + formatUsd(model.priceMax) + " " + term;
}

function priceAmountLabel(model) {
  if (!hasPrice(model)) return "Price on request";
  if (model.priceMin === model.priceMax) return formatUsd(model.priceMin);
  return formatUsd(model.priceMin) + " – " + formatUsd(model.priceMax);
}

function priceMetaSnippet(model) {
  if (!hasPrice(model)) return "";
  if (model.priceMin === model.priceMax) {
    return " Wholesale reference " + formatUsd(model.priceMin) + " USD FCA Nansha.";
  }
  return " Wholesale reference " + formatUsd(model.priceMin) + " – " + formatUsd(model.priceMax) + " USD FCA Nansha.";
}

function productOffer(model, canonical) {
  if (!hasPrice(model)) return null;
  if (model.priceMin === model.priceMax) {
    return {
      "@type": "Offer",
      priceCurrency: model.priceCurrency || "USD",
      price: String(model.priceMin),
      url: canonical
    };
  }
  return {
    "@type": "AggregateOffer",
    priceCurrency: model.priceCurrency || "USD",
    lowPrice: String(model.priceMin),
    highPrice: String(model.priceMax),
    url: canonical
  };
}

function cardPriceHtml(model) {
  if (!hasPrice(model)) {
    return `            <p class="card-price" data-i18n="priceOnRequest">Price on request</p>`;
  }
  return `            <p class="card-price">${escapeHtml(priceLabel(model))}</p>`;
}

function modelPriceHtml(model) {
  if (!hasPrice(model)) {
    return `          <p class="model-price" data-i18n="priceOnRequest">Price on request</p>`;
  }
  return `          <div class="model-price">
            <p class="model-price-amount">${escapeHtml(priceAmountLabel(model))}</p>
            <p class="model-price-term">USD · FCA Nansha</p>
            <p class="note" data-i18n="priceNote">Wholesale reference price. Final wholesale quote depends on trim, quantity, and destination port.</p>
          </div>`;
}

function captionFor(photo) {
  if (photo.kind === "joycar" && photo.angle === "ex2") {
    return "JOY-CAR library photo of Xingyuan / EX2; not a WOYO delivery photo.";
  }
  if (photo.kind === "joycar") {
    return "JOY-CAR library model photo; not a WOYO delivery photo.";
  }
  return "Model photography sourced from Autohome or the official gallery; not a WOYO delivery photo.";
}

function absUrl(relPath) {
  return SITE + "/" + String(relPath).replace(/^\/+/, "");
}

function modelUrl(slug) {
  return SITE + "/models/" + slug + "/";
}

function waLink(text) {
  return WA + "?text=" + encodeURIComponent(text);
}

function mailLink(subject, body) {
  return "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
}

function headerHtml(page) {
  const current = (name) => (page === name ? ' aria-current="page"' : "");
  return `<header class="site-header">
    <div class="wrap header-row">
      <a class="brand" href="/">
        <strong>WOYO</strong>
        <span data-i18n="brandSub">Geely export wholesale</span>
      </a>
      <button class="menu-btn" type="button" data-menu data-i18n="menu">Menu</button>
      <nav class="nav" data-nav>
        <a href="/" data-i18n="navHome"${current("home")}>Home</a>
        <a href="/models.html" data-i18n="navModels"${current("models")}>Models</a>
        <a href="/delivery.html" data-i18n="navDelivery"${current("delivery")}>Delivery cases</a>
        <a href="/process.html" data-i18n="navProcess"${current("process")}>Process</a>
        <a href="/port.html" data-i18n="navPort"${current("port")}>Port &amp; Logistics</a>
        <a href="/about.html" data-i18n="navAbout"${current("about")}>About</a>
        <a href="/faq.html" data-i18n="navFaq"${current("faq")}>FAQ</a>
        <a href="/inquiry.html" data-i18n="navInquiry"${current("inquiry")}>Inquiry</a>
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

function footerHtml() {
  return `<footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <p><strong data-i18n="footerBrand">WOYO Motors</strong></p>
        <p data-i18n="footerLegal">WOYO Motors is an independent exporter. This website is not the official Geely website and does not use Geely logos. Geely, Galaxy, Maple, and model names are used only to identify vehicles offered for wholesale inquiry.</p>
        <p data-i18n="footerPhotos">Autohome and official-gallery photos keep their watermarks. Nansha yard photos are mixed-brand and are not labeled as Geely-only lots.</p>
      </div>
      <div>
        <p><strong data-i18n="contactDirect">Direct contact</strong></p>
        <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
        <p>WhatsApp: <a href="${WA}" rel="noopener noreferrer">${PHONE_DISPLAY}</a></p>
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

function headHtml(opts) {
  const robots = opts.robots ? `\n  <meta name="robots" content="${escapeHtml(opts.robots)}">` : "";
  const jsonLd = (opts.jsonLd || [])
    .map((block) => `  <script type="application/ld+json">${JSON.stringify(block)}</script>`)
    .join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(opts.title)}</title>
  <meta name="description" content="${escapeHtml(opts.description)}">${robots}
  <link rel="canonical" href="${escapeHtml(opts.canonical)}">
  <meta property="og:type" content="${escapeHtml(opts.ogType || "website")}">
  <meta property="og:site_name" content="WOYO Motors">
  <meta property="og:title" content="${escapeHtml(opts.title)}">
  <meta property="og:description" content="${escapeHtml(opts.description)}">
  <meta property="og:url" content="${escapeHtml(opts.canonical)}">
  <meta property="og:image" content="${escapeHtml(opts.image)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(opts.title)}">
  <meta name="twitter:description" content="${escapeHtml(opts.description)}">
  <meta name="twitter:image" content="${escapeHtml(opts.image)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/favicon.ico" sizes="16x16">
  <link rel="stylesheet" href="/css/site.css?v=${ASSET_V}">
${jsonLd}
</head>`;
}

function scriptsHtml() {
  return `  <script src="/js/catalog.js"></script>
  <script src="/js/i18n.js?v=${ASSET_V}"></script>
  <script src="/js/site.js?v=${ASSET_V}"></script>`;
}

function cardHtml(model) {
  const size = imageSize(model.card);
  const family = familyLabel(model.family);
  return `        <article class="card" data-family="${escapeHtml(model.family)}">
          <a href="/models/${escapeHtml(model.slug)}/">
            <img src="/${escapeHtml(model.card)}" alt="${escapeHtml(model.en)} front three-quarter catalog photo" width="${size.width}" height="${size.height}">
          </a>
          <div class="card-body">
            <p class="meta">${escapeHtml(family)}</p>
            <h3>${escapeHtml(model.en)}</h3>
${cardPriceHtml(model)}
            <p class="caption" data-i18n="captionCatalog">Model photography sourced from Autohome or the official gallery; not a WOYO delivery photo.</p>
            <div class="card-actions">
              <a class="ghost" href="/models/${escapeHtml(model.slug)}/" data-i18n="viewModel">View model</a>
              <a class="gold-btn" href="/inquiry.html?model=${encodeURIComponent(model.en)}" data-i18n="inquireModel">Inquire</a>
            </div>
          </div>
        </article>`;
}

function relatedModels(catalog, model) {
  const same = catalog.models.filter((item) => item.family === model.family && item.slug !== model.slug);
  const others = catalog.models.filter((item) => item.family !== model.family);
  return same.concat(others).slice(0, 4);
}

function modelPageHtml(catalog, model) {
  const family = familyLabel(model.family);
  const hero = model.photos.find((p) => p.kind === "catalog" && p.angle === "front45") || model.photos[0];
  const heroSize = imageSize(hero.src);
  const title = model.en + " wholesale · WOYO Motors";
  const description = model.en + " (" + model.cn + ") is listed in the WOYO Motors " + family + " wholesale catalog for overseas dealers." + priceMetaSnippet(model) + " Catalog photos are model photography, not WOYO delivery photos. Request specifications and a quote by email or WhatsApp.";
  const canonical = modelUrl(model.slug);
  const image = absUrl(model.card);
  const inquireText = "Hello WOYO Motors, I would like to inquire about wholesale supply of " + model.en + ".";
  const mailBody = "Hello WOYO Motors,\n\nI would like to inquire about wholesale supply of " + model.en + " (" + model.cn + ").\n\nQuantity or mix:\nDestination port:\nCountry / market:\nCompany:\nContact:\n";
  const related = relatedModels(catalog, model);
  const gallery = model.photos.map((photo) => {
    const size = imageSize(photo.src);
    const angle = ANGLE_LABEL[photo.angle] || photo.angle;
    return `          <figure>
            <img src="/${escapeHtml(photo.src)}" alt="${escapeHtml(model.en + " " + angle + " catalog photo")}" width="${size.width}" height="${size.height}" loading="lazy" decoding="async">
            <figcaption>${escapeHtml(captionFor(photo))}</figcaption>
          </figure>`;
  }).join("\n");
  const relatedHtml = related.map((item) => {
    const size = imageSize(item.card);
    return `          <article class="card">
            <a href="/models/${escapeHtml(item.slug)}/">
              <img src="/${escapeHtml(item.card)}" alt="${escapeHtml(item.en)} front three-quarter catalog photo" width="${size.width}" height="${size.height}" loading="lazy" decoding="async">
            </a>
            <div class="card-body">
              <p class="meta">${escapeHtml(familyLabel(item.family))}</p>
              <h3><a href="/models/${escapeHtml(item.slug)}/">${escapeHtml(item.en)}</a></h3>
${cardPriceHtml(item)}
            </div>
          </article>`;
  }).join("\n");

  const offer = productOffer(model, canonical);
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: model.en,
    alternateName: model.cn,
    brand: { "@type": "Brand", name: family },
    image: image,
    url: canonical,
    description: description,
    category: family + " wholesale vehicle"
  };
  if (offer) productLd.offers = offer;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Vehicle",
      name: model.en,
      alternateName: model.cn,
      brand: { "@type": "Brand", name: family },
      image: model.photos.map((photo) => absUrl(photo.src)),
      url: canonical,
      description: description
    },
    productLd,
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: "Models", item: SITE + "/models.html" },
        { "@type": "ListItem", position: 3, name: model.en, item: canonical }
      ]
    }
  ];

  return `${headHtml({ title, description, canonical, image, ogType: "product", jsonLd })}
<body data-page="model">
  ${headerHtml("models")}
  <main class="section">
    <div class="wrap">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true">/</span>
        <a href="/models.html">Models</a>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(model.en)}</span>
      </nav>
      <div class="model-hero">
        <img src="/${escapeHtml(hero.src)}" alt="${escapeHtml(model.en)} front three-quarter catalog photo" width="${heroSize.width}" height="${heroSize.height}">
        <div>
          <p class="kicker">${escapeHtml(family)} · WOYO Motors wholesale</p>
          <h1>${escapeHtml(model.en)}</h1>
          <p class="lead">${escapeHtml(model.cn)} · ${escapeHtml(family)} series catalog listing for overseas wholesale inquiry.</p>
${modelPriceHtml(model)}
          <p class="banner">${escapeHtml(captionFor(hero))}</p>
          <p class="note" data-i18n="photoGap">WOYO delivery photos are currently available for Galaxy Xingyao 6 and Galaxy Xingyao 8 only.</p>
          <div class="hero-actions">
            <a class="gold-btn" href="${escapeHtml(waLink(inquireText))}" rel="noopener noreferrer">WhatsApp inquiry</a>
            <a class="ghost" href="${escapeHtml(mailLink("WOYO Motors wholesale inquiry: " + model.en, mailBody))}">Email inquiry</a>
            <a class="ghost" href="/inquiry.html?model=${encodeURIComponent(model.en)}">Inquiry form</a>
            <a class="ghost" href="/models.html" data-i18n="backModels">Back to models</a>
          </div>
          <p class="note">Direct contact: <a href="mailto:${EMAIL}">${EMAIL}</a> · WhatsApp <a href="${WA}" rel="noopener noreferrer">${PHONE_DISPLAY}</a></p>
        </div>
      </div>
      <h2 data-i18n="gallery">Photo gallery</h2>
      <div class="gallery">
${gallery}
      </div>
      <h2>Related models</h2>
      <div class="grid related-grid">
${relatedHtml}
      </div>
      <p style="margin-top:24px"><a href="/models.html">View the full Geely, Galaxy, and Maple catalog</a></p>
    </div>
  </main>
  ${footerHtml()}
${scriptsHtml()}
</body>
</html>
`;
}

function replaceMarked(filePath, start, end, inner) {
  const html = fs.readFileSync(filePath, "utf8");
  const pattern = new RegExp(start.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\\s\\S]*?" + end.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!pattern.test(html)) throw new Error("Markers not found in " + filePath + ": " + start);
  const next = html.replace(pattern, start + "\n" + inner + "\n" + end);
  fs.writeFileSync(filePath, next);
}

function writeSitemap(catalog) {
  const pages = [
    SITE + "/",
    SITE + "/models.html",
    SITE + "/delivery.html",
    SITE + "/process.html",
    SITE + "/port.html",
    SITE + "/inquiry.html",
    SITE + "/about.html",
    SITE + "/faq.html",
    SITE + "/privacy.html"
  ].concat(catalog.models.map((model) => modelUrl(model.slug)));

  const body = pages.map((loc) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${LASTMOD}</lastmod>
  </url>`).join("\n");

  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`);
}

function writeLlms(catalog) {
  const modelLines = catalog.models.map((model) => {
    const price = hasPrice(model) ? " — " + priceAmountLabel(model) + " USD, FCA Nansha" : " — Price on request";
    return "- [" + model.en + " (" + model.cn + ", " + familyLabel(model.family) + ")](" + modelUrl(model.slug) + ")" + price;
  }).join("\n");

  const pricedLines = catalog.models.filter(hasPrice).map((model) => {
    return "- " + model.en + " (" + model.cn + "): " + priceAmountLabel(model) + " USD, FCA Nansha";
  }).join("\n");

  const text = `# WOYO Motors

> Independent China vehicle export wholesaler for Geely, Galaxy, and Maple models. This website is not Geely's official website.

WOYO Motors publishes a dealer catalog of Geely, Galaxy, and Maple models for overseas wholesale buyers. Seven models list verified wholesale reference prices in USD, FCA Nansha. The other 21 catalog models are priced on request. Final wholesale quotes depend on trim, quantity, and destination port. Stock, configuration, and shipping terms are confirmed after inquiry. Catalog photos are model photography, not WOYO delivery photos. WOYO-own showroom delivery photos currently cover Galaxy Xingyao 6 and Galaxy Xingyao 8 only. Port photos show a mixed-brand export yard at Guangzhou Port / Nansha Jinyang Terminal, including vessel CHANG FA LONG; they are not a Geely-only lot.

## Contact

- Email: ${EMAIL}
- WhatsApp: ${PHONE_DISPLAY} (${WA})
- Inquiry page: ${SITE}/inquiry.html

## Key pages

- Home: ${SITE}/
- Model catalog: ${SITE}/models.html
- About: ${SITE}/about.html
- FAQ: ${SITE}/faq.html
- Wholesale process: ${SITE}/process.html
- Port and logistics: ${SITE}/port.html
- Delivery cases: ${SITE}/delivery.html
- Privacy policy: ${SITE}/privacy.html
- Inquiry: ${SITE}/inquiry.html

## Export workflow

1. Inquiry: share models, destination market, quantity, destination port, and contact details by email or WhatsApp.
2. Model confirmation: WOYO reviews the requested Geely, Galaxy, or Maple models and confirms configuration with the dealer.
3. Export preparation: vehicles and documents are prepared for export after the dealer confirms the inquiry.
4. Port loading: loading uses the Guangzhou Port / Nansha mixed-brand export yard and ro-ro chain shown on this site.
5. Handover record: where WOYO has showroom handover photos, they are shown as delivery cases. Other models currently have catalog photography only.

## Wholesale reference prices

Verified wholesale reference prices in USD, FCA Nansha. Final wholesale quotes depend on trim, quantity, and destination port.

${pricedLines}

The other 21 catalog models are priced on request.

## Model catalog

${modelLines}

## Optional

- Sitemap: ${SITE}/sitemap.xml
- Robots: ${SITE}/robots.txt
`;
  fs.writeFileSync(path.join(ROOT, "llms.txt"), text);
}

function writeModelsIndexJsonLd(catalog) {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Geely model catalog · WOYO Motors",
    url: SITE + "/models.html",
    description: "Geely, Galaxy, and Maple wholesale catalog from WOYO Motors. Catalog photos are model photography, not WOYO delivery photos.",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: catalog.models.length,
      itemListElement: catalog.models.map((model, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: modelUrl(model.slug),
        name: model.en
      }))
    }
  };
  replaceMarked(
    path.join(ROOT, "models.html"),
    "<!-- seo:jsonld:start -->",
    "<!-- seo:jsonld:end -->",
    '  <script type="application/ld+json">' + JSON.stringify(itemList) + "</script>"
  );
}

function main() {
  const catalog = loadCatalog();
  if (catalog.models.length !== 28) {
    throw new Error("Expected 28 catalog models, found " + catalog.models.length);
  }
  const priced = catalog.models.filter(hasPrice);
  if (priced.length !== 7) {
    throw new Error("Expected 7 priced models, found " + priced.length);
  }
  for (const model of catalog.models) {
    if (hasPrice(model)) {
      if (model.priceCurrency !== "USD" || model.priceTerm !== "FCA Nansha") {
        throw new Error(model.slug + " priced model must use USD and FCA Nansha");
      }
      if (model.priceMin > model.priceMax) {
        throw new Error(model.slug + " priceMin is greater than priceMax");
      }
    } else if (model.priceMin != null || model.priceMax != null) {
      throw new Error(model.slug + " has incomplete price fields");
    }
  }

  const modelsDir = path.join(ROOT, "models");
  fs.mkdirSync(modelsDir, { recursive: true });

  const keep = new Set(catalog.models.map((model) => model.slug));
  for (const entry of fs.readdirSync(modelsDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !keep.has(entry.name)) {
      fs.rmSync(path.join(modelsDir, entry.name), { recursive: true, force: true });
    }
  }

  for (const model of catalog.models) {
    const dir = path.join(modelsDir, model.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), modelPageHtml(catalog, model));
  }

  const featured = FEATURED.map((slug) => catalog.models.find((model) => model.slug === slug)).filter(Boolean);
  replaceMarked(
    path.join(ROOT, "index.html"),
    "<!-- catalog:featured:start -->",
    "<!-- catalog:featured:end -->",
    featured.map(cardHtml).join("\n")
  );
  replaceMarked(
    path.join(ROOT, "index.html"),
    "<!-- catalog:all-links:start -->",
    "<!-- catalog:all-links:end -->",
    '        <ul class="model-link-list">\n' +
      catalog.models.map((model) => `          <li><a href="/models/${escapeHtml(model.slug)}/">${escapeHtml(model.en)}</a></li>`).join("\n") +
      "\n        </ul>"
  );
  replaceMarked(
    path.join(ROOT, "models.html"),
    "<!-- catalog:grid:start -->",
    "<!-- catalog:grid:end -->",
    catalog.models.map(cardHtml).join("\n")
  );

  writeModelsIndexJsonLd(catalog);
  writeSitemap(catalog);
  writeLlms(catalog);
  console.log("Generated " + catalog.models.length + " model pages, sitemap.xml, and llms.txt");
}

main();
