# geelygalaxy

WOYO Motors China Geely wholesale site for [geelygalaxy.com.cn](https://geelygalaxy.com.cn/).

This is an independent exporter website. It is not Geely's official website.

## Contact

- Email: `info@woyomotors.com`
- WhatsApp: `+86 153 9614 1688`

## SEO / GEO build

Static model pages, `sitemap.xml`, and `llms.txt` are generated from `js/catalog.js`. Verified wholesale reference prices for seven models are stored on those catalog records as `priceMin`, `priceMax`, `priceCurrency` (`USD`), and `priceTerm` (`FCA Nansha`). Other models keep those fields `null` and display as price on request.

```bash
node scripts/generate-seo.js
```

Re-run that script whenever the catalog changes, then commit the generated files.

Local check:

```bash
node scripts/check-seo.js
python3 -m http.server 8080
```
