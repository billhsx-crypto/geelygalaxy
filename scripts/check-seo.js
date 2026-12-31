#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const http = require("http");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://geelygalaxy.com.cn";

function loadCatalog() {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "js/catalog.js"), "utf8"), context);
  return context.window.WOYO_CATALOG;
}

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function extract(html, regex) {
  const match = html.match(regex);
  return match ? match[1] : null;
}

function fail(errors, message) {
  errors.push(message);
}

function checkJsonLd(html, file, errors) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const needsJsonLd = file === "index.html" || file === "models.html" || file === "faq.html" || file.startsWith("models/");
  if (!blocks.length && needsJsonLd) {
    fail(errors, file + " has no JSON-LD");
  }
  for (const block of blocks) {
    try {
      JSON.parse(block[1]);
    } catch (err) {
      fail(errors, file + " has invalid JSON-LD: " + err.message);
    }
  }
  return blocks.length;
}

function localPathFromUrl(url) {
  if (url.startsWith("mailto:") || url.startsWith("https://wa.me/") || url.startsWith("https://geelygalaxy.com.cn")) {
    if (url.startsWith(SITE)) {
      const pathname = url.slice(SITE.length) || "/";
      return pathname;
    }
    return null;
  }
  if (url.startsWith("http://") || url.startsWith("https://")) return null;
  return url.split("#")[0].split("?")[0];
}

function resolveLocal(fromFile, href) {
  if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#")) return null;
  if (href.startsWith("https://wa.me/")) return null;
  if (href.startsWith("http://") || href.startsWith("https://")) {
    if (!href.startsWith(SITE)) return null;
    href = href.slice(SITE.length) || "/";
  }
  const clean = href.split("#")[0].split("?")[0];
  if (!clean) return null;
  if (clean.startsWith("/")) return path.join(ROOT, clean === "/" ? "index.html" : clean.replace(/\/$/, "/index.html").replace(/^\//, ""));
  return path.resolve(path.dirname(fromFile), clean);
}

async function fetchLocal(port, urlPath) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: "127.0.0.1", port, path: urlPath }, (res) => {
      let body = "";
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, body }));
    }).on("error", reject);
  });
}

async function main() {
  const errors = [];
  const catalog = loadCatalog();
  const files = walk(ROOT);
  const textFiles = files.filter((file) => /\.(html|js|txt|xml|md|css)$/.test(file));

  for (const file of textFiles) {
    const text = fs.readFileSync(file, "utf8");
    if (file.endsWith("check-seo.js")) continue;
    if (/does not send email/i.test(text) || /stays in (this|the) browser/i.test(text) || /No email was sent/i.test(text)) {
      fail(errors, path.relative(ROOT, file) + " still contains demo inquiry copy");
    }
  }

  if (catalog.models.length !== 28) fail(errors, "Catalog model count is " + catalog.models.length);

  const titles = new Set();
  const descriptions = new Set();
  for (const model of catalog.models) {
    const file = path.join(ROOT, "models", model.slug, "index.html");
    if (!fs.existsSync(file)) {
      fail(errors, "Missing model page for " + model.slug);
      continue;
    }
    const html = fs.readFileSync(file, "utf8");
    const title = extract(html, /<title>([^<]+)<\/title>/);
    const description = extract(html, /<meta name="description" content="([^"]+)">/);
    const canonical = extract(html, /<link rel="canonical" href="([^"]+)">/);
    const h1 = extract(html, /<h1>([^<]+)<\/h1>/);
    if (!title) fail(errors, model.slug + " missing title");
    if (!description) fail(errors, model.slug + " missing description");
    if (canonical !== SITE + "/models/" + model.slug + "/") fail(errors, model.slug + " bad canonical: " + canonical);
    if (h1 !== model.en) fail(errors, model.slug + " h1 mismatch: " + h1);
    if (titles.has(title)) fail(errors, "Duplicate title: " + title);
    if (descriptions.has(description)) fail(errors, "Duplicate description: " + description);
    titles.add(title);
    descriptions.add(description);
    if (!html.includes('property="og:image"')) fail(errors, model.slug + " missing og:image");
    if (!html.includes("https://geelygalaxy.com.cn/" + model.card)) fail(errors, model.slug + " og image is not the model image");
    if (!html.includes('href="https://wa.me/8615396141688')) fail(errors, model.slug + " missing WhatsApp CTA");
    if (!html.includes("mailto:info@woyomotors.com")) fail(errors, model.slug + " missing email CTA");
    if (!html.includes('href="/models.html"')) fail(errors, model.slug + " missing models.html link");
    checkJsonLd(html, "models/" + model.slug + "/index.html", errors);
    const imgs = [...html.matchAll(/<img [^>]*src="([^"]+)"/g)];
    if (!imgs.length) fail(errors, model.slug + " has no images");
    for (const img of imgs) {
      const src = img[1];
      const local = src.startsWith("/") ? path.join(ROOT, src.slice(1)) : path.join(ROOT, "models", model.slug, src);
      if (!fs.existsSync(local)) fail(errors, model.slug + " broken image " + src);
    }
  }

  const requiredPages = [
    "index.html", "models.html", "delivery.html", "process.html", "port.html",
    "inquiry.html", "about.html", "faq.html", "privacy.html", "model.html"
  ];
  for (const page of requiredPages) {
    const file = path.join(ROOT, page);
    const html = fs.readFileSync(file, "utf8");
    if (!html.includes('rel="canonical"')) fail(errors, page + " missing canonical");
    if (!html.includes('property="og:title"') || !html.includes('name="twitter:card"')) fail(errors, page + " missing social tags");
    if (!html.includes("site-footer") || !html.includes("site-header")) fail(errors, page + " missing static chrome");
    if (!html.includes("info@woyomotors.com") || !html.includes("+86 153 9614 1688")) fail(errors, page + " missing contact details");
    if (!html.includes("not the official Geely website")) fail(errors, page + " missing disclaimer");
    checkJsonLd(html, page, errors);
    if (page === "index.html" || page === "models.html") {
      for (const model of catalog.models) {
        if (!html.includes("/models/" + model.slug + "/")) fail(errors, page + " missing link to " + model.slug);
      }
    }
  }

  const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  if (!indexHtml.includes('"@type":"Organization"') || !indexHtml.includes('"@type":"WebSite"')) {
    fail(errors, "Homepage missing Organization/WebSite JSON-LD");
  }
  const modelsHtml = fs.readFileSync(path.join(ROOT, "models.html"), "utf8");
  if (!modelsHtml.includes('"@type":"CollectionPage"') || !modelsHtml.includes('"@type":"ItemList"')) {
    fail(errors, "models.html missing CollectionPage/ItemList JSON-LD");
  }
  const faqHtml = fs.readFileSync(path.join(ROOT, "faq.html"), "utf8");
  if (!faqHtml.includes('"@type":"FAQPage"')) fail(errors, "faq.html missing FAQPage JSON-LD");

  const robots = fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8");
  for (const bot of ["Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "PerplexityBot", "ClaudeBot"]) {
    if (!robots.includes(bot)) fail(errors, "robots.txt missing " + bot);
  }
  if (!robots.includes("Sitemap: https://geelygalaxy.com.cn/sitemap.xml")) fail(errors, "robots.txt missing sitemap");

  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (!locs.includes(SITE + "/")) fail(errors, "sitemap missing homepage");
  for (const model of catalog.models) {
    if (!locs.includes(SITE + "/models/" + model.slug + "/")) fail(errors, "sitemap missing " + model.slug);
  }
  for (const page of ["models.html", "about.html", "faq.html", "privacy.html", "inquiry.html", "process.html", "port.html", "delivery.html"]) {
    if (!locs.includes(SITE + "/" + page)) fail(errors, "sitemap missing " + page);
  }
  if ([...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].some((m) => !/^\d{4}-\d{2}-\d{2}$/.test(m[1]))) {
    fail(errors, "sitemap lastmod is not ISO date");
  }

  const llms = fs.readFileSync(path.join(ROOT, "llms.txt"), "utf8");
  if (!llms.includes("info@woyomotors.com") || !llms.includes("+86 153 9614 1688")) fail(errors, "llms.txt missing contact");
  if (!llms.includes("not Geely's official website")) fail(errors, "llms.txt missing disclaimer");
  for (const model of catalog.models) {
    if (!llms.includes("/models/" + model.slug + "/")) fail(errors, "llms.txt missing " + model.slug);
  }

  const expectedPrices = {
    boyue_l: { min: 15700, max: 15700, label: "$15,700 FCA Nansha", amount: "$15,700" },
    coolray: { min: 9700, max: 11000, label: "$9,700 – $11,000 FCA Nansha", amount: "$9,700 – $11,000" },
    xingyue_l: { min: 17000, max: 18800, label: "$17,000 – $18,800 FCA Nansha", amount: "$17,000 – $18,800" },
    galaxy_e5: { min: 16000, max: 16700, label: "$16,000 – $16,700 FCA Nansha", amount: "$16,000 – $16,700" },
    xingyuan: { min: 11100, max: 12000, label: "$11,100 – $12,000 FCA Nansha", amount: "$11,100 – $12,000" },
    galaxy_starship_7: { min: 15000, max: 17000, label: "$15,000 – $17,000 FCA Nansha", amount: "$15,000 – $17,000" },
    haoyue_l: { min: 10200, max: 10200, label: "$10,200 FCA Nansha", amount: "$10,200" }
  };
  const pricedSlugs = Object.keys(expectedPrices);
  const pricedModels = catalog.models.filter((model) => Number.isFinite(model.priceMin) && Number.isFinite(model.priceMax));
  if (pricedModels.length !== 7) fail(errors, "Expected 7 priced models, found " + pricedModels.length);
  for (const model of catalog.models) {
    const expected = expectedPrices[model.slug];
    const html = fs.readFileSync(path.join(ROOT, "models", model.slug, "index.html"), "utf8");
    const jsonBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((block) => JSON.parse(block[1]));
    const product = jsonBlocks.find((block) => block["@type"] === "Product");
    if (expected) {
      if (model.priceMin !== expected.min || model.priceMax !== expected.max) {
        fail(errors, model.slug + " catalog price mismatch");
      }
      if (model.priceCurrency !== "USD" || model.priceTerm !== "FCA Nansha") {
        fail(errors, model.slug + " catalog currency/term mismatch");
      }
      if (!html.includes(expected.amount)) fail(errors, model.slug + " page missing display price " + expected.amount);
      if (!html.includes("USD · FCA Nansha")) fail(errors, model.slug + " page missing USD · FCA Nansha");
      if (!html.includes("Final wholesale quote depends on trim, quantity, and destination port.")) {
        fail(errors, model.slug + " page missing quote disclaimer");
      }
      const description = extract(html, /<meta name="description" content="([^"]+)">/) || "";
      if (!description.includes("USD FCA Nansha")) fail(errors, model.slug + " meta description missing FCA Nansha USD price");
      if (!llms.includes(model.en) || !llms.includes("FCA Nansha")) fail(errors, "llms.txt missing priced model " + model.slug);
      if (!product || !product.offers) fail(errors, model.slug + " Product JSON-LD missing offers");
      else if (expected.min === expected.max) {
        if (product.offers["@type"] !== "Offer") fail(errors, model.slug + " expected Offer JSON-LD");
        if (product.offers.priceCurrency !== "USD") fail(errors, model.slug + " Offer priceCurrency mismatch");
        if (String(product.offers.price) !== String(expected.min)) fail(errors, model.slug + " Offer price mismatch");
        if (product.offers.url !== SITE + "/models/" + model.slug + "/") fail(errors, model.slug + " Offer url mismatch");
      } else {
        if (product.offers["@type"] !== "AggregateOffer") fail(errors, model.slug + " expected AggregateOffer JSON-LD");
        if (product.offers.priceCurrency !== "USD") fail(errors, model.slug + " AggregateOffer priceCurrency mismatch");
        if (String(product.offers.lowPrice) !== String(expected.min)) fail(errors, model.slug + " AggregateOffer lowPrice mismatch");
        if (String(product.offers.highPrice) !== String(expected.max)) fail(errors, model.slug + " AggregateOffer highPrice mismatch");
        if (product.offers.url !== SITE + "/models/" + model.slug + "/") fail(errors, model.slug + " AggregateOffer url mismatch");
      }
    } else {
      if (model.priceMin != null || model.priceMax != null || model.priceCurrency != null || model.priceTerm != null) {
        fail(errors, model.slug + " should not have a numeric wholesale price");
      }
      if (!html.includes("Price on request")) fail(errors, model.slug + " page missing Price on request");
      if (product && product.offers) fail(errors, model.slug + " unpriced Product JSON-LD should not include offers");
      if (/"price"\s*:/.test(html) || /"lowPrice"\s*:/.test(html) || /"highPrice"\s*:/.test(html)) {
        fail(errors, model.slug + " unpriced page contains offer price fields");
      }
    }
  }
  for (const slug of pricedSlugs) {
    if (!catalog.models.some((model) => model.slug === slug)) fail(errors, "Missing priced catalog model " + slug);
  }
  if (!llms.includes("The other 21 catalog models are priced on request.")) {
    fail(errors, "llms.txt missing note that 21 models are priced on request");
  }
  const indexHtmlForPrices = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const modelsHtmlForPrices = fs.readFileSync(path.join(ROOT, "models.html"), "utf8");
  for (const [slug, expected] of Object.entries(expectedPrices)) {
    if (!modelsHtmlForPrices.includes(expected.label)) fail(errors, "models.html missing " + expected.label);
    if (["coolray", "xingyue_l", "boyue_l", "galaxy_e5", "xingyuan"].includes(slug) && !indexHtmlForPrices.includes(expected.label)) {
      fail(errors, "index.html featured cards missing " + expected.label);
    }
  }
  if (!indexHtmlForPrices.includes("Price on request") || !modelsHtmlForPrices.includes("Price on request")) {
    fail(errors, "catalog cards missing Price on request");
  }

  for (const file of files.filter((item) => item.endsWith(".html"))) {
    const html = fs.readFileSync(file, "utf8");
    const hrefs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
    for (const href of hrefs) {
      const local = resolveLocal(file, href);
      if (!local) continue;
      if (!fs.existsSync(local)) fail(errors, path.relative(ROOT, file) + " broken link " + href);
    }
  }

  if (errors.length) {
    console.error("SEO check failed:");
    for (const error of errors) console.error(" - " + error);
    process.exit(1);
  }
  console.log("SEO check passed for " + catalog.models.length + " model pages");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
