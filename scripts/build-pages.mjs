// Makes one page per product (shop/p/<id>/), shop/pages.js and sitemap.xml.
// Run it after adding, renaming, repricing or removing a product:   node scripts/build-pages.mjs
// It reads the products from the live database (public data only). --data file.json reads a file instead.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
const ROOT = new URL("../", import.meta.url), at = (p) => new URL(p, ROOT);
const SITE = "https://cardinal-ghost.github.io/tesli-site/";

const cfg = readFileSync(at("shop/config.js"), "utf8");
const pick = (k) => cfg.match(new RegExp(k + '\\s*:\\s*"([^"]+)"'))[1];
const file = process.argv.indexOf("--data");
let products;
if (file > 0) products = JSON.parse(readFileSync(process.argv[file + 1], "utf8"));
else {
  const r = await fetch(pick("supabaseUrl") + "/rest/v1/products?select=id,kind,category,prices,process,name,description,region,notes,meta,sort&kind=in.(bean,gear,course)&active=eq.true&order=sort",
    { headers: { apikey: pick("supabaseKey") } });
  if (!r.ok) throw new Error("The database answered " + r.status + ". Nothing was changed.");
  products = await r.json();
}
products = products.filter((p) => /^[a-z0-9-]{1,60}$/.test(p.id));
if (!products.length) throw new Error("No products found. Nothing was changed.");

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const shell = readFileSync(at("shop/index.html"), "utf8");
const swap = (html, from, to) => { if (!html.includes(from)) throw new Error("shop/index.html no longer contains: " + from); return html.replace(from, () => to); };

function describe(p) {
  const en = (o) => o?.en || "", name = p.kind === "bean" ? `${en(p.name)} — ${en(p.region)}` : en(p.name), ka = p.name?.ka || "";
  const prices = Object.values(p.prices || {}).map(Number).sort((a, b) => a - b), notes = p.notes?.en || [];
  const from = prices.length > 1 ? `from ₾${prices[0]}` : `₾${prices[0]}`;
  if (p.kind === "bean") return { name, ka, prices, type: "coffee beans",
    text: `${en(p.name)} ${en(p.region)} coffee beans${p.process ? ", " + p.process + " process" : ""}${notes.length ? ", with notes of " + notes.join(", ").toLowerCase() : ""}. 250 g and 1 kg bags, ${from}, delivered across Georgia.` };
  if (p.kind === "course") return { name, ka, prices, type: "barista course in Tbilisi", text: `${en(p.description)} ${p.meta?.hours || ""} hours, ${from}, at Tesli in Tbilisi.` };
  return { name, ka, prices, type: "coffee gear", text: `${en(p.description)} ${from[0].toUpperCase() + from.slice(1)}, delivered across Georgia.` };
}

rmSync(at("shop/p/"), { recursive: true, force: true });
for (const p of products) {
  const d = describe(p), url = `${SITE}shop/p/${p.id}/`, title = `${d.name}, ${d.type} | Tesli`;
  const share = `assets/share/p-${p.id}.jpg`, image = SITE + (existsSync(at(share)) ? share : "assets/share/shop.jpg");
  const offers = d.prices.length > 1
    ? { "@type": "AggregateOffer", priceCurrency: "GEL", lowPrice: d.prices[0], highPrice: d.prices.at(-1), offerCount: d.prices.length, url }
    : { "@type": "Offer", priceCurrency: "GEL", price: d.prices[0], url };
  const org = { "@type": "Organization", name: "Tesli Coffee Roasters", url: SITE };
  const data = p.kind === "course"
    ? { "@context": "https://schema.org", "@type": "Course", name: d.name, description: d.text, url, image, provider: org, offers: { ...offers, category: "Paid" } }
    : { "@context": "https://schema.org", "@type": "Product", name: d.name, description: d.text, url, image, sku: p.id, brand: { "@type": "Brand", name: "Tesli" }, offers };
  let h = shell;
  h = swap(h, '<html lang="en">', `<html lang="en" data-product="${p.id}">`);
  h = swap(h, '<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../../">');
  h = h.replace(/<title>[^]*?<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(d.text)}">`)
    .replace(/<!--share-->[^]*?<!--\/share-->/, () => `<!--share-->
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tesli Coffee Roasters">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(d.name)}">
<meta property="og:description" content="${esc(d.text)}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<!--/share-->`)
    .replace(/<main id="view">[^]*?<\/main>/, () => `<main id="view"><div class="wrap sec"><h1>${esc(d.name)}</h1>${d.ka ? `<p lang="ka">${esc(d.ka)}</p>` : ""}<p>${esc(d.text)}</p><p><a class="link" href="./">Tesli shop</a></p></div></main>`);
  mkdirSync(at(`shop/p/${p.id}/`), { recursive: true });
  writeFileSync(at(`shop/p/${p.id}/index.html`), h);
}
writeFileSync(at("shop/pages.js"), `// Made by scripts/build-pages.mjs: the products that have their own page.\nwindow.TESLI_PAGES = ${JSON.stringify(products.map((p) => p.id))};\n`);
const urls = [SITE, SITE + "shop/", ...products.map((p) => `${SITE}shop/p/${p.id}/`)];
writeFileSync(at("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`Made ${products.length} product pages, shop/pages.js and sitemap.xml.`);
