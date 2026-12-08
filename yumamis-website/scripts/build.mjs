// Builds the static website into dist/. Run: npm run build
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, parse } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { marked } from "marked";
import YAML from "yaml";
import { site, wa, WA_GENERAL, areas, categories, services, photos, generalFaqs } from "../content/site.mjs";
import { icon, WA_ICON } from "./icons.mjs";
import { cms as cmsSettings } from "../content/cms.mjs";
// On Netlify the repository, branch and site address are read from the build environment,
// so the /admin panel works in whichever GitHub account the site lives in.
const fromEnvRepo = (process.env.REPOSITORY_URL || "").match(/github\.com[/:]([^/]+\/[^/.]+)/);
const cms = {
  ...cmsSettings,
  repo: fromEnvRepo ? fromEnvRepo[1] : cmsSettings.repo,
  branch: process.env.BRANCH || process.env.HEAD || cmsSettings.branch,
  siteDomain: (process.env.URL || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "") || cmsSettings.siteDomain,
};

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(root, "dist");
const CACHE = join(root, ".cache/img");
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
mkdirSync(CACHE, { recursive: true });
for (const d of ["brand", "admin"]) cpSync(join(root, "src", d), join(DIST, d), { recursive: true });
for (const f of ["styles.css", "main.js"]) cpSync(join(root, "src", f), join(DIST, f));
if (existsSync(join(root, "src/images/uploads"))) cpSync(join(root, "src/images/uploads"), join(DIST, "images/uploads"), { recursive: true });
if (existsSync(join(root, "src/video"))) cpSync(join(root, "src/video"), join(DIST, "video"), { recursive: true });

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const abs = (p) => site.url.replace(/\/$/, "") + p;
const year = new Date().getFullYear();
const readJson = (f) => JSON.parse(readFileSync(join(root, "content", f), "utf8"));
const testimonials = (readJson("testimonials.json").items || []).filter((t) => t && t.text && t.name);
const gallery = (readJson("gallery.json").items || []).filter((g) => g && (g.image || g.video));
const svcBySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
const areaByName = Object.fromEntries(areas.map((a) => [a.name, a]));

// ---------- images: every photo is resized to WebP (several widths) + a JPG fallback ----------
const WIDTHS = [480, 800, 1200];
const imgInfo = {};
async function processImage(ref) {
  if (imgInfo[ref]) return imgInfo[ref];
  const isUpload = ref.startsWith("/images/");
  const file = isUpload ? join(root, "src", ref) : join(root, "src/images", `${ref}.jpg`);
  if (!existsSync(file)) throw new Error(`Image not found: ${ref} (${file})`);
  const name = isUpload ? "u-" + parse(ref).name.toLowerCase().replace(/[^a-z0-9-]+/g, "-") : ref;
  const out = join(DIST, "assets/img");
  mkdirSync(out, { recursive: true });
  const meta = await sharp(file).rotate().metadata();
  const rotated = meta.orientation && meta.orientation >= 5;
  const w0 = rotated ? meta.height : meta.width, h0 = rotated ? meta.width : meta.height;
  const widths = WIDTHS.filter((w) => w < w0).concat(w0 <= 1200 ? [w0] : []).filter((w, i, a) => a.indexOf(w) === i);
  const stamp = statSync(file).mtimeMs + "-" + statSync(file).size;
  for (const w of widths) {
    const cached = join(CACHE, `${name}-${w}-${stamp}.webp`);
    if (!existsSync(cached)) await sharp(file).rotate().resize({ width: w }).webp({ quality: 76 }).toFile(cached);
    cpSync(cached, join(out, `${name}-${w}.webp`));
  }
  const jw = Math.min(1200, w0);
  const cachedJ = join(CACHE, `${name}-${stamp}.jpg`);
  if (!existsSync(cachedJ)) await sharp(file).rotate().resize({ width: jw }).jpeg({ quality: 80, mozjpeg: true }).toFile(cachedJ);
  cpSync(cachedJ, join(out, `${name}.jpg`));
  return (imgInfo[ref] = { name, w: jw, h: Math.round((h0 * jw) / w0), widths });
}
function pic(ref, { sizes = "(min-width: 900px) 50vw, 100vw", eager = false, alt, cls = "" } = {}) {
  const d = imgInfo[ref];
  if (!d) throw new Error(`Image not processed: ${ref}`);
  const set = d.widths.map((w) => `/assets/img/${d.name}-${w}.webp ${w}w`).join(", ");
  return `<picture${cls ? ` class="${cls}"` : ""}><source type="image/webp" srcset="${set}" sizes="${sizes}"><img src="/assets/img/${d.name}.jpg" alt="${esc(alt ?? photos[ref] ?? "")}" width="${d.w}" height="${d.h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
}
const imgUrl = (ref) => `/assets/img/${imgInfo[ref].name}.jpg`;

// ---------- articles ----------
function parseArticle(file) {
  const raw = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`No front matter in ${file}`);
  const fm = YAML.parse(m[1]);
  const list = (v) => (Array.isArray(v) ? v : v ? String(v).split(",") : []).map((s) => String(s).trim()).filter(Boolean);
  const date = fm.date instanceof Date ? fm.date.toISOString().slice(0, 10) : String(fm.date).slice(0, 10);
  const updated = fm.updated ? (fm.updated instanceof Date ? fm.updated.toISOString().slice(0, 10) : String(fm.updated).slice(0, 10)) : date;
  return { ...fm, date, updated, slug: parse(file).name, services: list(fm.services), areas: list(fm.areas), faqs: fm.faqs || [], md: m[2], seoTitle: fm.seoTitle || `${fm.title} | Yumamis`, wa: fm.wa || WA_GENERAL, category: fm.category || "Cleaning Tips" };
}
const articles = readdirSync(join(root, "content/articles")).filter((f) => f.endsWith(".md")).map((f) => parseArticle(join(root, "content/articles", f))).filter((a) => !a.draft);
const sorted = [...articles].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
const slugify = (s) => String(s).toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
marked.use({
  renderer: {
    heading({ tokens, depth }) { const text = this.parser.parseInline(tokens); return depth === 2 ? `<h2 id="${slugify(text)}">${text}</h2>` : `<h${depth}>${text}</h${depth}>`; },
    table(token) { return `<div class="table-wrap">${marked.Renderer.prototype.table.call(this, token)}</div>`; },
  },
});

// ---------- process every image the site uses ----------
const usedImages = new Set([...Object.keys(photos), "yumamis-social-card", ...articles.map((a) => a.image).filter(Boolean), ...gallery.flatMap((g) => [g.image, g.before]).filter(Boolean), ...testimonials.map((t) => t.photo).filter(Boolean)]);
for (const ref of usedImages) await processImage(ref);

// ---------- shared bits ----------
const waBtn = (msg, label = "Book on WhatsApp", cls = "btn btn-wa", track = "page") =>
  `<a class="${cls}" href="${wa(msg)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-label="${esc(track)}">${WA_ICON}<span>${esc(label)}</span></a>`;
const callBtn = (cls = "btn btn-line", track = "page", label = `Call ${site.phoneDisplay}`) => `<a class="${cls}" href="${site.phoneHref}" data-track="phone_click" data-label="${esc(track)}">${icon("phone")}<span>${esc(label)}</span></a>`;
const stars = (n = 5) => `<span class="stars" role="img" aria-label="${n} out of 5 stars">${"★".repeat(n)}${"☆".repeat(5 - n)}</span>`;
const areaNames = areas.map((a) => a.name);
const areaList = `${areaNames.slice(0, -1).join(", ")} and ${areaNames.at(-1)}`;

const business = {
  "@type": ["LocalBusiness", "HomeAndConstructionBusiness"],
  "@id": abs("/#business"),
  name: site.brand,
  alternateName: [site.brandShort, "Yumamis Services Limited", "Yumamis Cleaning Services"],
  slogan: site.slogan,
  description: `Professional cleaning and property maintenance company in Lagos serving ${areaList}: home, deep, move-in/move-out, apartment, office, commercial, estate, post-construction, window and upholstery cleaning, plus plumbing and electrical maintenance.`,
  url: abs("/"),
  logo: abs("/brand/yumamis-logo.png"),
  image: abs(imgUrl("yumamis-team-mopping-living-room")),
  telephone: "+2348143686278",
  email: site.email,
  priceRange: "₦₦",
  address: { "@type": "PostalAddress", addressLocality: site.locality, addressRegion: site.region, addressCountry: site.country },
  geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng },
  areaServed: [...areas.map((a) => ({ "@type": "Place", name: `${a.name}, Lagos`, url: abs(`/${a.slug}/`) })), { "@type": "City", name: "Lagos" }],
  knowsAbout: services.map((s) => s.nav),
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Cleaning and property maintenance services", itemListElement: categories.map((c) => ({ "@type": "OfferCatalog", name: c.nav, itemListElement: services.filter((s) => s.cat === c.id).map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.nav, url: abs(`/services/${s.slug}/`) } })) })) },
  ...(site.hours ? { openingHours: site.hours } : {}),
  ...(site.googleBusinessUrl ? { hasMap: site.googleBusinessUrl } : {}),
  ...([site.googleBusinessUrl, site.facebookUrl, site.instagramUrl].filter(Boolean).length ? { sameAs: [site.googleBusinessUrl, site.facebookUrl, site.instagramUrl].filter(Boolean) } : {}),
  ...(site.rcNumber ? { identifier: { "@type": "PropertyValue", propertyID: "CAC RC", value: site.rcNumber } } : {}),
};
const website = { "@type": "WebSite", "@id": abs("/#website"), url: abs("/"), name: site.brandShort, publisher: { "@id": abs("/#business") }, inLanguage: "en-NG" };
const crumbsSchema = (items) => ({ "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it[0], item: abs(it[1]) })) });
const crumbsHtml = (items) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map((it, i) => (i === items.length - 1 ? `<li aria-current="page">${esc(it[0])}</li>` : `<li><a href="${it[1]}">${esc(it[0])}</a></li>`)).join("")}</ol></nav>`;
const stripTags = (h) => String(h).replace(/<[^>]+>/g, "");
const faqSchema = (faqs) => ({ "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: stripTags(f.a) } })) });

const NAV = [
  ["/services/", "Services", "services"],
  ["/areas-we-serve/", "Areas", "areas"],
  ["/our-work/", "Our Work"],
  ["/testimonials/", "Testimonials"],
  ["/blog/", "Cleaning Guides"],
  ["/about/", "About"],
  ["/contact/", "Contact"],
];
const megaServices = `<div class="mega" role="group" aria-label="All services">${categories.map((c) => `<div><a class="mega-h" href="/services/${c.slug}/">${icon(c.icon)}${esc(c.nav)}</a><ul>${services.filter((s) => s.cat === c.id).map((s) => `<li><a href="/services/${s.slug}/">${esc(s.nav)}</a></li>`).join("")}</ul></div>`).join("")}<div class="mega-cta"><p><b>Not sure what you need?</b> Send photos on WhatsApp and we will advise.</p><a class="btn btn-gold btn-sm" href="/book/">Book Now</a></div></div>`;
const megaAreas = `<div class="mega mega-sm" role="group" aria-label="Areas we serve"><ul>${areas.map((a) => `<li><a href="/${a.slug}/">${icon("pin")}Cleaning services in ${esc(a.name)}</a></li>`).join("")}<li><a href="/areas-we-serve/">${icon("arrow")}All areas we serve</a></li></ul></div>`;

function layout({ path, title, description, body, schema = [], ogImage = "yumamis-social-card", waMsg = WA_GENERAL, type = "website", noindex = false }) {
  const graph = { "@context": "https://schema.org", "@graph": [business, website, ...schema] };
  const ga = site.ga4Id ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${site.ga4Id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${site.ga4Id}');</script>` : "<!-- GA4: set ga4Id in content/site.mjs to enable analytics -->";
  const og = imgInfo[ogImage] ? abs(imgUrl(ogImage)) : abs(imgUrl("yumamis-social-card"));
  const isCur = (h) => (h === "/" ? path === "/" : path.startsWith(h)) || (h === "/services/" && path.startsWith("/services/")) || (h === "/areas-we-serve/" && areas.some((a) => path === `/${a.slug}/`));
  return `<!doctype html>
<html lang="en-NG">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${abs(path)}">
${site.gscVerification ? `<meta name="google-site-verification" content="${esc(site.gscVerification)}">` : ""}
<meta name="theme-color" content="#0b2a6f">
<meta name="geo.region" content="NG-LA">
<meta name="geo.placename" content="${esc(site.locality)}, Lagos">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(site.brandShort)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${og}">
<meta property="og:locale" content="en_NG">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/brand/icon-32.png" sizes="32x32">
<link rel="icon" href="/brand/icon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="/brand/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:ital,wght@0,500;0,600;0,700;0,800;1,600&display=swap">
<link rel="stylesheet" href="/styles.css">
<script type="application/ld+json">${JSON.stringify(graph)}</script>
${ga}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar"><div class="wrap topbar-in">
  <p>${icon("pin")}Serving ${areas.map((a) => `<a href="/${a.slug}/">${esc(a.name)}</a>`).join(" · ")}</p>
  <p class="topbar-r"><a href="${site.phoneHref}" data-track="phone_click" data-label="topbar">${icon("phone")}${esc(site.phoneDisplay)}</a><a href="mailto:${site.email}" data-track="email_click" data-label="topbar">${icon("mail")}${esc(site.email)}</a></p>
</div></div>
<header class="top">
  <div class="wrap top-in">
    <a class="logo" href="/" aria-label="${esc(site.brand)}, home"><img src="/brand/yumamis-icon.png" alt="" width="70" height="60"><span><b>YUMAMIS</b><small>Integrated Services Limited</small></span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav"><span></span><span class="sr">Menu</span></button>
    <nav class="nav" id="nav" aria-label="Main">
      <ul>
      ${NAV.map(([h, l, m]) => `<li${m ? ' class="has-mega"' : ""}><a href="${h}"${isCur(h) ? ' aria-current="page"' : ""}>${l}</a>${m === "services" ? megaServices : m === "areas" ? megaAreas : ""}</li>`).join("\n      ")}
      </ul>
      <a class="btn btn-gold" href="/book/" data-track="book_click" data-label="header">Book Now ${icon("arrow")}</a>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <svg class="swoosh" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120V60C240 10 520 0 760 30s500 70 680 10v80z" fill="#0b2a6f"/><path d="M0 70C260 20 520 14 780 42s480 58 660 6" fill="none" stroke="#f2b705" stroke-width="6"/></svg>
  <div class="foot-in">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <a href="/" aria-label="${esc(site.brand)}, home"><img src="/brand/yumamis-logo-white.png" alt="${esc(site.brand)}" width="220" height="158"></a>
        <p>Professional cleaning and property maintenance for homes, offices and estates in ${areaList}, Lagos.</p>
        <address class="nap">
          <span>${icon("pin")}${esc(site.brand)}, ${esc(site.locality)}, Lagos, Nigeria</span>
          <a href="${site.phoneHref}" data-track="phone_click" data-label="footer">${icon("phone")}${esc(site.phoneDisplay)}</a>
          <a href="${wa(waMsg)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-label="footer">${WA_ICON}WhatsApp ${esc(site.phoneDisplay)}</a>
          <a href="mailto:${site.email}" data-track="email_click" data-label="footer">${icon("mail")}${esc(site.email)}</a>
          ${site.hoursDisplay ? `<span>${icon("clock")}${esc(site.hoursDisplay)}</span>` : ""}
        </address>
      </div>
      <div><h3>Cleaning services</h3><ul>${services.filter((s) => s.cat !== "maintenance").map((s) => `<li><a href="/services/${s.slug}/">${esc(s.nav)}</a></li>`).join("")}</ul></div>
      <div><h3>Areas we serve</h3><ul>${areas.map((a) => `<li><a href="/${a.slug}/">Cleaners in ${esc(a.name)}</a></li>`).join("")}</ul>
        <h3 style="margin-top:26px">Property maintenance</h3><ul>${services.filter((s) => s.cat === "maintenance").map((s) => `<li><a href="/services/${s.slug}/">${esc(s.nav)}</a></li>`).join("")}</ul></div>
      <div><h3>Company</h3><ul><li><a href="/about/">About Yumamis</a></li><li><a href="/our-work/">Our Work</a></li><li><a href="/testimonials/">Testimonials</a></li><li><a href="/blog/">Cleaning Guides</a></li><li><a href="/faq/">FAQ</a></li><li><a href="/book/">Book a Cleaner</a></li><li><a href="/contact/">Contact</a></li><li><a href="/review/">Leave a Review</a></li></ul>
        <h3 style="margin-top:26px">Follow us</h3><ul class="social">${site.facebookUrl ? `<li><a href="${site.facebookUrl}" target="_blank" rel="noopener">Facebook</a></li>` : `<li>Facebook: ${esc(site.facebookName)}</li>`}${site.instagramUrl ? `<li><a href="${site.instagramUrl}" target="_blank" rel="noopener">Instagram</a></li>` : `<li>Instagram: ${esc(site.instagramName)}</li>`}${site.googleBusinessUrl ? `<li><a href="${site.googleBusinessUrl}" target="_blank" rel="noopener">Google</a></li>` : ""}</ul></div>
    </div>
    <div class="foot-bottom"><small>© ${year} ${esc(site.brand)}${site.rcNumber ? ` · RC ${esc(site.rcNumber)}` : ""}. All rights reserved.</small><small class="tagline">${esc(site.tagline)}</small></div>
  </div>
  </div>
</footer>
<a class="wa-float" href="${wa(waMsg)}" target="_blank" rel="noopener" aria-label="Chat with Yumamis on WhatsApp" data-track="whatsapp_click" data-label="floating">${WA_ICON}</a>
<nav class="mobile-bar" aria-label="Quick contact"><a href="${site.phoneHref}" data-track="phone_click" data-label="mobile-bar">${icon("phone")}Call</a><a href="${wa(waMsg)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-label="mobile-bar">${WA_ICON}WhatsApp</a><a class="mb-book" href="/book/" data-track="book_click" data-label="mobile-bar">${icon("calendar")}Book Now</a></nav>
<script src="/main.js" defer></script>
</body>
</html>`;
}

function write(path, html) {
  const file = path.endsWith(".html") ? join(DIST, path) : join(DIST, path, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
const pages = [];
const add = (path, opts) => {
  write(path, layout({ path, ...opts }));
  if (!path.endsWith(".html") && !opts.noindex) pages.push({ path, lastmod: opts.lastmod, priority: opts.priority });
};

// ---------- shared sections ----------
const svcCard = (s, areaName) => `<a class="card svc" href="/services/${s.slug}/"><span class="ic-wrap">${icon(s.icon)}</span><h3>${esc(s.nav)}${areaName ? ` <span class="in">in ${esc(areaName)}</span>` : ""}</h3><p>${esc(s.meta.split(". ")[0].replace(/\.$/, ""))}.</p><span class="more">Learn more ${icon("arrow")}</span></a>`;
const catCard = (c) => `<a class="card cat" href="/services/${c.slug}/"><div class="cat-img">${pic(c.image, { sizes: "(min-width: 980px) 25vw, (min-width: 640px) 50vw, 100vw", alt: "" })}<span class="ic-wrap">${icon(c.icon)}</span></div><div class="cat-tx"><h3>${esc(c.nav)}</h3><p>${esc(c.blurb)}</p><ul>${services.filter((s) => s.cat === c.id).map((s) => `<li>${esc(s.nav)}</li>`).join("")}</ul><span class="more">View services ${icon("arrow")}</span></div></a>`;
const areaCard = (a) => `<a class="area-card" href="/${a.slug}/"><span class="pin">${icon("pin")}</span><h3>${esc(a.name)}</h3><p>${a.neighbourhoods.slice(0, 5).map(esc).join(" · ")}</p><span class="more">Cleaning in ${esc(a.name)} ${icon("arrow")}</span></a>`;
const postCard = (a) => `<a class="card post" href="/blog/${a.slug}/" data-cat="${esc(a.category)}"><div class="post-img">${a.image ? pic(a.image, { sizes: "(min-width: 980px) 33vw, (min-width: 640px) 50vw, 100vw", alt: "" }) : ""}<span class="tag">${esc(a.category)}</span></div><div class="post-tx"><h3>${esc(a.title)}</h3><p>${esc(a.description)}</p><span class="more">Read guide ${icon("arrow")}</span></div></a>`;
const faqHtml = (faqs) => `<div class="faq">${faqs.map((f) => `<details><summary>${esc(f.q)}${icon("arrow", "ic chev")}</summary><div><p>${f.a}</p></div></details>`).join("")}</div>`;
const testimonialCard = (t) => `<figure class="review">${icon("quote", "ic q")}${stars(Math.max(1, Math.min(5, +t.stars || 5)))}<blockquote>${esc(t.text)}</blockquote><figcaption>${t.photo ? pic(t.photo, { sizes: "48px", alt: "", cls: "av" }) : `<span class="av av-i">${esc(t.name.trim()[0] || "Y")}</span>`}<span><b>${esc(t.name)}</b>${[t.service, t.area].filter(Boolean).map(esc).join(" · ") ? `<small>${[t.service, t.area].filter(Boolean).map(esc).join(" · ")}</small>` : ""}${t.source ? `<small class="src">${esc(t.source)}</small>` : ""}</span></figcaption></figure>`;
const reviewBtn = (cls = "btn btn-line", label = "Leave a review") => (site.googleReviewUrl ? `<a class="${cls}" href="${site.googleReviewUrl}" target="_blank" rel="noopener" data-track="review_click" data-label="google">${icon("star")}<span>${esc(label)} on Google</span></a>` : `<a class="${cls}" href="/review/">${icon("star")}<span>${esc(label)}</span></a>`);
const testimonialsBlock = (n = 3) =>
  testimonials.length
    ? `<div class="grid g3">${testimonials.slice(0, n).map(testimonialCard).join("")}</div>`
    : `<div class="empty-reviews"><div>${icon("heart", "ic big")}</div><div><h3>We are just getting started, and every client's opinion matters</h3><p>Yumamis is a new company. Instead of copying reviews from elsewhere, we will share genuine feedback from our clients here as we work. Have we cleaned for you? We would love to hear how we did.</p><div class="btns">${reviewBtn("btn btn-dark", "Share your experience")}${waBtn("Hello Yumamis, I'd like to give feedback on my cleaning.", "Send feedback on WhatsApp", "btn btn-line", "feedback")}</div></div></div>`;
const ctaBand = (msg = WA_GENERAL, h = "Ready for a cleaner, healthier space?", p = `Tell us about your property in ${areaList}. We will send a clear, written quote before any work begins.`) =>
  `<section class="cta-band"><div class="wrap cta-in"><div><h2>${esc(h)}</h2><p>${esc(p)}</p></div><div class="btns">${waBtn(msg, "Get a Quote on WhatsApp", "btn btn-wa", "cta")}<a class="btn btn-gold" href="/book/" data-track="book_click" data-label="cta">Book Now ${icon("arrow")}</a></div></div></section>`;
const STEPS = [
  ["Enquiry", "Tell us about the property, the service you need, your location and preferred date, on WhatsApp, by phone or with the booking form."],
  ["Assessment", "We review the details, ask for photos and arrange a site visit when the job needs one."],
  ["Written scope and quote", "You receive the tasks, exclusions, timing, team and price in writing before any work starts."],
  ["Confirmation", "You approve the scope. For recurring or commercial work, we sign a service agreement."],
  ["Delivery", "A suitable, uniformed Yumamis team carries out the agreed work, respecting your property and privacy."],
  ["Review and follow-up", "We check the work against the agreed scope and record your feedback, then follow up on anything you raise."],
];
const stepsHtml = `<ol class="steps">${STEPS.map(([h, p], i) => `<li><span class="n">${String(i + 1).padStart(2, "0")}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ol>`;
const COMMITMENTS = [
  ["file", "Written scope and price first", "No surprises. You see exactly what will be done, and what it costs, before work begins."],
  ["users", "Vetted, uniformed team", "Every cleaner is vetted before joining us and arrives in Yumamis uniform, with one point of contact."],
  ["drop", "Eco-friendly supplies included", "We bring our own equipment and eco-friendly cleaning products, gentle on your home, family and pets."],
  ["clock", "Same-day and next-day visits", "Open every day, 7am to 7pm. Same-day and next-day bookings are usually possible."],
  ["shield", "Satisfaction guarantee", "If any part of the agreed work isn't right, tell us within 24 hours and we come back to put it right at no extra cost."],
  ["tools", "Cleaning and maintenance in one", "One trusted partner for cleaning, plumbing, electrical and general upkeep."],
];
const commitmentsHtml = `<div class="grid g3 feats">${COMMITMENTS.map(([ic, h, p]) => `<div class="feat"><span class="ic-wrap">${icon(ic)}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div>`;
const mapEmbed = (q, title) => `<iframe class="map" title="${esc(title)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=13&output=embed"></iframe>`;
const pageHero = ({ crumbs, eyebrow, h1, lede, image, btns, alt }) => `<section class="page-hero"><div class="wrap">${crumbsHtml(crumbs)}<div class="ph-grid"><div><p class="eyebrow">${eyebrow}</p><h1>${h1}</h1><p class="lede">${lede}</p><div class="btns">${btns}</div></div>${image ? `<div class="ph-img">${pic(image, { eager: true, sizes: "(min-width: 900px) 45vw, 100vw", alt })}<span class="ph-badge">${icon("shield")}Written quote before work starts</span></div>` : ""}</div></div></section>`;
const articlesFor = (pred, n = 3) => sorted.filter(pred).slice(0, n);
const guidesSection = (list, h = "Helpful cleaning guides") => (list.length ? `<section class="section"><div class="wrap"><div class="sec-head"><p class="eyebrow">Cleaning guides</p><h2>${esc(h)}</h2></div><div class="grid g3">${list.map(postCard).join("")}</div><p class="center" style="margin-top:26px"><a class="btn btn-line" href="/blog/">All cleaning guides ${icon("arrow")}</a></p></div></section>` : "");

// ======================= HOME =======================
add("/", {
  priority: "1.0",
  title: "Cleaning Services in Lagos | VI, Ikoyi, Lekki & Ajah | Yumamis",
  description: "Trusted cleaning services in Lagos: home, office, deep and post-construction cleaning in Victoria Island, Ikoyi, Lekki and Ajah. Eco-friendly, satisfaction guaranteed.",
  schema: [faqSchema(generalFaqs)],
  body: `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-tx">
      <p class="eyebrow light">${esc(site.tagline)}</p>
      <h1>Professional Cleaning Services in Lagos <span>for homes, offices &amp; estates</span></h1>
      <p class="lede">Yumamis Integrated Services provides home cleaning, deep cleaning, post-construction cleaning, office cleaning and property maintenance across <a href="/${areas[0].slug}/">Victoria Island</a>, <a href="/${areas[1].slug}/">Ikoyi</a>, <a href="/${areas[2].slug}/">Lekki</a> and <a href="/${areas[3].slug}/">Ajah</a>. One trusted partner, a written quote before work starts, and a uniformed team that respects your space.</p>
      <div class="btns"><a class="btn btn-gold btn-lg" href="/book/" data-track="book_click" data-label="hero">Book a Cleaner ${icon("arrow")}</a>${waBtn(WA_GENERAL, "Chat on WhatsApp", "btn btn-wa btn-lg", "hero")}</div>
      <ul class="trust">
        <li>${icon("shield")}Satisfaction guarantee</li>
        <li>${icon("users")}Vetted team</li>
        <li>${icon("drop")}Eco-friendly products</li>
        <li>${icon("clock")}Open daily, 7am–7pm</li>
      </ul>
    </div>
    <div class="hero-media">
      <div class="hero-photo">${pic("yumamis-team-mopping-living-room", { eager: true, sizes: "(min-width: 900px) 40vw, 90vw" })}</div>
      <div class="float-card fc1">${icon("pin")}<span><b>Serving</b>VI · Ikoyi · Lekki · Ajah</span></div>
      <div class="float-card fc2">${icon("sparkle")}<span><b>A cleaner home</b>a healthier family</span></div>
    </div>
  </div>
  <svg class="hero-wave" viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true"><path d="M0 140V80C300 20 620 10 900 50s420 60 540 20v70z" fill="#fff"/><path d="M0 92C320 30 640 22 920 60s400 50 520 12" fill="none" stroke="#f2b705" stroke-width="7"/></svg>
</section>

<section class="section" id="services">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow">What we do</p><h2>Cleaning and property maintenance, under one roof</h2><p class="lede">From a weekly home clean to an after-builders clean for a new estate, choose the service you need, or tell us about the job and we will recommend the right one.</p></div>
    <div class="grid g4">${categories.map(catCard).join("")}</div>
  </div>
</section>

<section class="section tint">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow">Popular services</p><h2>The cleaning services Lagos clients ask for most</h2></div>
    <div class="grid g4 svc-grid">${["home-cleaning-services-lagos", "deep-cleaning-services-lagos", "post-construction-cleaning-lagos", "move-in-move-out-cleaning-lagos", "office-cleaning-services-lagos", "apartment-cleaning-lagos", "upholstery-sofa-cleaning-lagos", "window-cleaning-services-lagos"].map((s) => svcCard(svcBySlug[s])).join("")}</div>
    <p class="center" style="margin-top:28px"><a class="btn btn-dark" href="/services/">See all 14 services ${icon("arrow")}</a></p>
  </div>
</section>

<section class="section">
  <div class="wrap split">
    <div class="media stack">${pic("yumamis-cleaners-wiping-table-and-sofa", { sizes: "(min-width: 900px) 40vw, 100vw" })}<div class="stack-2">${pic("yumamis-uniform", { sizes: "(min-width: 900px) 18vw, 45vw" })}</div></div>
    <div>
      <p class="eyebrow">Why Yumamis</p>
      <h2>A cleaning company built on clear promises</h2>
      <p class="lede">Yumamis Integrated Services Limited is a Lagos company focused on cleaner, safer and well-managed spaces. We understand each client's needs, agree the work clearly, send the right people, and check the result against what we agreed.</p>
      ${commitmentsHtml.replace('grid g3 feats', 'grid g2 feats')}
      <div class="btns"><a class="btn btn-dark" href="/about/">About Yumamis ${icon("arrow")}</a></div>
    </div>
  </div>
</section>

<section class="section navy" id="areas">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow light">Areas we serve</p><h2>Cleaners in Victoria Island, Ikoyi, Lekki and Ajah</h2><p class="lede">Based in Victoria Island, we focus on the Lagos Island and Lekki–Ajah corridor, so our teams spend less time in traffic and more time cleaning.</p></div>
    <div class="grid g4">${areas.map(areaCard).join("")}</div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow">How it works</p><h2>Booking a cleaner with Yumamis is simple</h2></div>
    ${stepsHtml}
    <div class="btns center-btns"><a class="btn btn-gold" href="/book/" data-track="book_click" data-label="steps">Start with step 1: Book Now ${icon("arrow")}</a></div>
  </div>
</section>

<section class="section tint">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow">Testimonials</p><h2>What our clients say</h2></div>
    ${testimonialsBlock(3)}
    ${testimonials.length ? `<p class="center" style="margin-top:26px"><a class="btn btn-line" href="/testimonials/">Read all testimonials ${icon("arrow")}</a></p>` : ""}
  </div>
</section>

${guidesSection(sorted.slice(0, 3), "Cleaning tips and local guides")}

<section class="section tint">
  <div class="wrap narrow">
    <div class="sec-head"><p class="eyebrow">FAQ</p><h2>Frequently asked questions</h2></div>
    ${faqHtml(generalFaqs)}
    <p class="center" style="margin-top:22px"><a href="/faq/">More questions and answers ${icon("arrow")}</a></p>
  </div>
</section>
${ctaBand()}`,
});

// ======================= SERVICES HUB =======================
add("/services/", {
  priority: "0.9",
  title: "Cleaning & Maintenance Services in Lagos | All Services | Yumamis",
  description: "All Yumamis services: residential, commercial and specialised cleaning, plus plumbing, electrical and property maintenance in Victoria Island, Ikoyi, Lekki and Ajah.",
  schema: [crumbsSchema([["Home", "/"], ["Services", "/services/"]])],
  body: `${pageHero({ crumbs: [["Home", "/"], ["Services", "/services/"]], eyebrow: "Our services", h1: "Cleaning and Property Maintenance Services in Lagos", lede: `Fourteen services across four groups, delivered in ${areaList}. Every job starts with a clear, written scope and quote.`, image: "yumamis-cleaners-wiping-table-and-sofa", btns: `<a class="btn btn-gold" href="/book/">Book Now ${icon("arrow")}</a>${waBtn(WA_GENERAL, "Ask on WhatsApp", "btn btn-wa", "services-hub")}` })}
${categories.map((c, i) => `<section class="section${i % 2 ? " tint" : ""}"><div class="wrap"><div class="sec-head left"><p class="eyebrow">${icon(c.icon)} ${esc(c.nav)}</p><h2><a href="/services/${c.slug}/">${esc(c.h1)}</a></h2><p class="lede">${esc(c.intro)}</p></div><div class="grid g4 svc-grid">${services.filter((s) => s.cat === c.id).map((s) => svcCard(s)).join("")}</div></div></section>`).join("")}
${ctaBand()}`,
});

// ======================= CATEGORY PAGES =======================
for (const c of categories) {
  const path = `/services/${c.slug}/`;
  const crumbs = [["Home", "/"], ["Services", "/services/"], [c.nav, path]];
  const list = services.filter((s) => s.cat === c.id);
  const faqs = list.flatMap((s) => s.faqs.slice(1, 2)).concat(list[0].faqs.slice(0, 1));
  add(path, {
    priority: "0.9",
    title: c.title, description: c.meta, ogImage: c.image,
    schema: [crumbsSchema(crumbs), faqSchema(faqs), { "@type": "ItemList", name: c.nav, itemListElement: list.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/services/${s.slug}/`), name: s.nav })) }],
    body: `${pageHero({ crumbs, eyebrow: esc(c.nav), h1: esc(c.h1), lede: esc(c.intro), image: c.image, btns: `<a class="btn btn-gold" href="/book/">Book Now ${icon("arrow")}</a>${waBtn(WA_GENERAL, "Get a Quote", "btn btn-wa", c.id)}` })}
<section class="section"><div class="wrap"><div class="sec-head"><h2>${esc(c.nav)} services</h2></div><div class="grid ${list.length === 4 ? "g4" : "g3"} svc-grid">${list.map((s) => svcCard(s)).join("")}</div></div></section>
<section class="section navy"><div class="wrap"><div class="sec-head"><p class="eyebrow light">Where we work</p><h2>${esc(c.nav)} in Victoria Island, Ikoyi, Lekki and Ajah</h2></div><div class="grid g4">${areas.map(areaCard).join("")}</div></div></section>
<section class="section"><div class="wrap"><div class="sec-head"><p class="eyebrow">How it works</p><h2>From enquiry to a job well done</h2></div>${stepsHtml}</div></section>
<section class="section tint"><div class="wrap narrow"><div class="sec-head"><h2>Questions about ${esc(c.nav.toLowerCase())}</h2></div>${faqHtml(faqs)}</div></section>
${guidesSection(articlesFor((a) => a.services.some((s) => list.some((x) => x.slug === s))))}
${ctaBand()}`,
  });
}

// ======================= SERVICE PAGES =======================
for (const s of services) {
  const path = `/services/${s.slug}/`;
  const c = catById[s.cat];
  const crumbs = [["Home", "/"], ["Services", "/services/"], [c.nav, `/services/${c.slug}/`], [s.nav, path]];
  const rel = s.related.map((r) => svcBySlug[r]).filter(Boolean);
  const guides = articlesFor((a) => a.services.includes(s.slug), 3);
  add(path, {
    priority: "0.9",
    title: s.title, description: s.meta, ogImage: s.image, waMsg: s.wa,
    schema: [crumbsSchema(crumbs), faqSchema(s.faqs), { "@type": "Service", "@id": abs(path + "#service"), name: s.h1, serviceType: s.nav, description: s.meta, provider: { "@id": abs("/#business") }, areaServed: areas.map((a) => ({ "@type": "Place", name: `${a.name}, Lagos` })), url: abs(path), image: abs(imgUrl(s.image)) }],
    body: `${pageHero({ crumbs, eyebrow: `${icon(s.icon)} ${esc(c.nav)}`, h1: esc(s.h1), lede: esc(s.intro), image: s.image, btns: `${waBtn(s.wa, "Get a Quote on WhatsApp", "btn btn-wa", s.slug)}<a class="btn btn-gold" href="/book/?service=${encodeURIComponent(s.nav)}" data-track="book_click" data-label="${s.slug}">Book Now ${icon("arrow")}</a>` })}
<section class="section"><div class="wrap split start">
  <div>
    <p class="eyebrow">What's included</p>
    <h2>Our ${esc(s.nav.toLowerCase())} checklist</h2>
    <ul class="checks">${s.included.map((x) => `<li>${icon("check")}${esc(x)}</li>`).join("")}</ul>
    <p class="note">The exact tasks are confirmed in your written quote and can be adjusted to your property.</p>
  </div>
  <aside class="side-card">
    <h3>Ideal for</h3>
    <ul class="checks sm">${s.idealFor.map((x) => `<li>${icon("check")}${esc(x)}</li>`).join("")}</ul>
    <h3>Available in</h3>
    <ul class="area-links">${areas.map((a) => `<li><a href="/${a.slug}/">${icon("pin")}${esc(s.nav)} in ${esc(a.name)}</a></li>`).join("")}</ul>
    ${waBtn(s.wa, "Ask About This Service", "btn btn-wa btn-block", s.slug + "-side")}
    ${callBtn("btn btn-line btn-block", s.slug + "-side")}
  </aside>
</div></section>
<section class="section tint"><div class="wrap split start">${s.details.map(([h, p]) => `<div><h2>${esc(h)}</h2><p>${esc(p)}</p></div>`).join("")}</div></section>
<section class="section"><div class="wrap"><div class="sec-head"><p class="eyebrow">How it works</p><h2>How to book ${esc(s.nav.toLowerCase())} with Yumamis</h2></div>${stepsHtml}</div></section>
<section class="section navy"><div class="wrap"><div class="sec-head"><p class="eyebrow light">Service areas</p><h2>${esc(s.nav)} across Lagos Island and Lekki</h2><p class="lede">We provide ${esc(s.nav.toLowerCase())} in ${areaList}, and nearby estates.</p></div><div class="grid g4">${areas.map(areaCard).join("")}</div></div></section>
<section class="section"><div class="wrap narrow"><div class="sec-head"><p class="eyebrow">FAQ</p><h2>${esc(s.nav)}: frequently asked questions</h2></div>${faqHtml(s.faqs)}</div></section>
${guidesSection(guides, `Guides about ${s.nav.toLowerCase()}`)}
<section class="section tint"><div class="wrap"><div class="sec-head"><h2>Related services</h2></div><div class="grid g3 svc-grid">${rel.map((r) => svcCard(r)).join("")}</div></div></section>
${ctaBand(s.wa, `Get a quote for ${s.nav.toLowerCase()}`)}`,
  });
}

// ======================= AREAS HUB =======================
add("/areas-we-serve/", {
  priority: "0.9",
  title: "Areas We Serve: Victoria Island, Ikoyi, Lekki & Ajah | Yumamis",
  description: "Yumamis cleaning and maintenance teams cover Victoria Island, Ikoyi, Lekki and Ajah, Lagos, including Oniru, Banana Island, Chevron, VGC, Sangotedo and Badore.",
  schema: [crumbsSchema([["Home", "/"], ["Areas we serve", "/areas-we-serve/"]])],
  body: `${pageHero({ crumbs: [["Home", "/"], ["Areas we serve", "/areas-we-serve/"]], eyebrow: "Areas we serve", h1: "Cleaning Services Across Victoria Island, Ikoyi, Lekki and Ajah", lede: "We are based in Victoria Island and focus on Lagos Island and the Lekki–Ajah corridor. Choose your area to see local services, neighbourhoods and answers to common questions.", image: "yumamis-cleaner-wiping-glass-table", btns: `<a class="btn btn-gold" href="/book/">Book Now ${icon("arrow")}</a>${waBtn("Hello Yumamis, do you cover my area? My location is: ", "Ask About Your Area", "btn btn-wa", "areas-hub")}` })}
<section class="section"><div class="wrap"><div class="grid g2 area-big">${areas.map((a) => `<a class="area-row" href="/${a.slug}/"><div class="ar-img">${pic(a.image, { sizes: "(min-width: 900px) 20vw, 100vw", alt: "" })}</div><div><h2>Cleaning services in ${esc(a.name)}</h2><p>${esc(a.intro)}</p><p class="chips">${a.neighbourhoods.slice(0, 8).map((n) => `<span>${esc(n)}</span>`).join("")}</p><span class="more">See ${esc(a.name)} services ${icon("arrow")}</span></div></a>`).join("")}</div></div></section>
<section class="section tint"><div class="wrap split"><div><h2>Outside these areas?</h2><p>Enquiries from other parts of Lagos can be considered depending on the size of the job, logistics and team availability. Send your location on WhatsApp and we will tell you honestly whether we can help.</p>${waBtn("Hello Yumamis, I am outside your main areas. My location and job: ", "Ask on WhatsApp", "btn btn-wa", "outside-areas")}</div>${mapEmbed("Victoria Island to Ajah, Lagos", "Map of Victoria Island, Ikoyi, Lekki and Ajah, Lagos")}</div></section>
${ctaBand()}`,
});

// ======================= AREA PAGES =======================
for (const a of areas) {
  const path = `/${a.slug}/`;
  const crumbs = [["Home", "/"], ["Areas we serve", "/areas-we-serve/"], [a.name, path]];
  const msg = `Hello Yumamis, I am in ${a.name} and I would like a cleaning quote. My exact location is: `;
  const focus = a.focus.map((f) => svcBySlug[f]);
  const guides = articlesFor((x) => x.areas.includes(a.name), 3);
  const more = guides.length < 3 ? guides.concat(articlesFor((x) => !x.areas.includes(a.name) && x.services.some((s) => a.focus.includes(s)), 3 - guides.length)) : guides;
  add(path, {
    priority: "0.9",
    title: a.title, description: a.meta, ogImage: a.image, waMsg: msg,
    schema: [crumbsSchema(crumbs), faqSchema(a.faqs), { "@type": "Service", "@id": abs(path + "#service"), name: `Cleaning services in ${a.name}, Lagos`, serviceType: "Cleaning and property maintenance", provider: { "@id": abs("/#business") }, areaServed: { "@type": "Place", name: `${a.name}, Lagos, Nigeria`, containsPlace: a.neighbourhoods.map((n) => ({ "@type": "Place", name: n })) }, url: abs(path) }],
    body: `${pageHero({ crumbs, eyebrow: `${icon("pin")} ${esc(a.name)}, Lagos`, h1: esc(a.h1), lede: esc(a.intro), image: a.image, btns: `${waBtn(msg, `Book a Cleaner in ${a.name}`, "btn btn-wa", "area-" + a.short)}<a class="btn btn-gold" href="/book/?area=${encodeURIComponent(a.name)}" data-track="book_click" data-label="area-${esc(a.short)}">Book Now ${icon("arrow")}</a>` })}
<section class="section"><div class="wrap"><div class="sec-head"><p class="eyebrow">Most requested in ${esc(a.name)}</p><h2>Top cleaning services in ${esc(a.name)}</h2></div><div class="grid g4 svc-grid">${focus.map((s) => svcCard(s, a.name)).join("")}</div></div></section>
<section class="section tint"><div class="wrap split start">
  <div>${a.body.map(([h, p]) => `<h2>${esc(h)}</h2><p>${esc(p)}</p>`).join("")}</div>
  <aside class="side-card">
    <h3>Neighbourhoods we cover in ${esc(a.name)}</h3>
    <p class="chips">${a.neighbourhoods.map((n) => `<span>${esc(n)}</span>`).join("")}</p>
    <p class="small">Not listed? Send your location. Nearby estates are usually covered.</p>
    ${waBtn(msg, "Check my location", "btn btn-wa btn-block", "area-side-" + a.short)}
  </aside>
</div></section>
<section class="section"><div class="wrap"><div class="sec-head"><p class="eyebrow">Everything we do in ${esc(a.name)}</p><h2>All Yumamis services in ${esc(a.name)}</h2></div>
  <div class="grid g4 all-svcs">${categories.map((c) => `<div class="svc-col"><h3>${icon(c.icon)}<a href="/services/${c.slug}/">${esc(c.nav)}</a></h3><ul>${services.filter((s) => s.cat === c.id).map((s) => `<li><a href="/services/${s.slug}/">${esc(s.nav)} in ${esc(a.name)}</a></li>`).join("")}</ul></div>`).join("")}</div>
</div></section>
<section class="section navy"><div class="wrap split"><div><p class="eyebrow light">Why ${esc(a.name)} chooses Yumamis</p><h2>Clear promises, every visit</h2>${commitmentsHtml.replace("grid g3 feats", "grid g2 feats light")}</div>${mapEmbed(a.mapQuery, `Map of ${a.name}, Lagos`)}</div></section>
<section class="section"><div class="wrap narrow"><div class="sec-head"><p class="eyebrow">FAQ</p><h2>Cleaning in ${esc(a.name)}: common questions</h2></div>${faqHtml(a.faqs)}</div></section>
${guidesSection(more, `Guides for ${a.name} homes and businesses`)}
<section class="section tint"><div class="wrap"><div class="sec-head"><h2>We also clean in</h2></div><div class="grid g3">${areas.filter((x) => x !== a).map(areaCard).join("")}</div></div></section>
${ctaBand(msg, `Need a cleaner in ${a.name}?`, `Send your location and the job on WhatsApp. We reply with availability and a written quote.`)}`,
  });
}

// ======================= OUR WORK (gallery from content/gallery.json) =======================
const ytId = (u) => (String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
const galleryItem = (g) => {
  const s = svcBySlug[g.service];
  const meta = [s?.nav, g.area].filter(Boolean).map(esc).join(" · ");
  const cap = `<figcaption><b>${esc(g.title || s?.nav || "Yumamis at work")}</b>${meta ? `<small>${meta}</small>` : ""}${g.caption ? `<span>${esc(g.caption)}</span>` : ""}</figcaption>`;
  const vid = g.video ? ytId(g.video) : null;
  if (vid) return `<figure class="work" data-cat="${esc(s?.cat || "other")}"><div class="yt" data-yt="${vid}"><img src="https://i.ytimg.com/vi/${vid}/hqdefault.jpg" alt="${esc(g.title || "Video")}" loading="lazy" width="480" height="360"><button type="button" aria-label="Play video: ${esc(g.title || "")}">${icon("play")}</button></div>${cap}</figure>`;
  if (g.video && /\.mp4$/i.test(g.video)) return `<figure class="work" data-cat="${esc(s?.cat || "other")}"><video src="${esc(g.video)}" controls muted playsinline preload="none"${g.image ? ` poster="${imgUrl(g.image)}"` : ""}></video>${cap}</figure>`;
  if (g.before && g.image) return `<figure class="work ba" data-cat="${esc(s?.cat || "other")}"><div class="ba-pair"><div>${pic(g.before, { sizes: "(min-width: 980px) 16vw, 50vw", alt: `Before: ${g.title || ""}` })}<span>Before</span></div><div>${pic(g.image, { sizes: "(min-width: 980px) 16vw, 50vw", alt: `After: ${g.title || ""}` })}<span class="after">After</span></div></div>${cap}</figure>`;
  return `<figure class="work" data-cat="${esc(s?.cat || "other")}"><button type="button" class="zoom" data-full="/assets/img/${imgInfo[g.image].name}.jpg" data-alt="${esc(g.title || "")}" aria-label="View larger: ${esc(g.title || "")}">${pic(g.image, { sizes: "(min-width: 980px) 33vw, 50vw", alt: g.alt || g.title || "" })}</button>${cap}</figure>`;
};
const usedCats = categories.filter((c) => gallery.some((g) => svcBySlug[g.service]?.cat === c.id));
add("/our-work/", {
  priority: "0.8",
  title: "Our Work: Cleaning Projects in Lekki, Ikoyi, VI & Ajah | Yumamis",
  description: "Photos and videos of Yumamis cleaning and maintenance work in Victoria Island, Ikoyi, Lekki and Ajah: homes, apartments, offices and post-construction projects.",
  ogImage: gallery[0]?.image || "yumamis-team-mopping-living-room",
  schema: [crumbsSchema([["Home", "/"], ["Our Work", "/our-work/"]]), { "@type": "ImageGallery", name: "Yumamis work gallery", url: abs("/our-work/"), image: gallery.filter((g) => g.image).map((g) => ({ "@type": "ImageObject", contentUrl: abs(imgUrl(g.image)), caption: g.title || "" })) }],
  body: `${pageHero({ crumbs: [["Home", "/"], ["Our Work", "/our-work/"]], eyebrow: "Our work", h1: "Our Work: Cleaning and Maintenance in Lagos", lede: "Photos and videos from Yumamis jobs across Victoria Island, Ikoyi, Lekki and Ajah. We add new projects as we complete them, so check back often.", btns: `<a class="btn btn-gold" href="/book/">Book Now ${icon("arrow")}</a>${waBtn("Hello Yumamis, I saw your work on the website and I would like a quote.", "Get a Quote", "btn btn-wa", "our-work")}` })}
<section class="section"><div class="wrap">
  ${usedCats.length > 1 ? `<div class="filters" role="group" aria-label="Filter work"><button type="button" data-cat="all" aria-pressed="true">All</button>${usedCats.map((c) => `<button type="button" data-cat="${c.id}" aria-pressed="false">${esc(c.nav)}</button>`).join("")}</div>` : ""}
  <div class="works">${gallery.map(galleryItem).join("")}</div>
</div></section>
<dialog class="lightbox" aria-label="Photo"><button class="x" type="button" aria-label="Close">×</button><img alt=""><p></p></dialog>
${ctaBand(WA_GENERAL, "Want results like these?")}`,
});

// ======================= TESTIMONIALS =======================
add("/testimonials/", {
  priority: "0.8",
  title: "Testimonials: What Clients Say About Yumamis Cleaning Services",
  description: "Read genuine feedback from Yumamis clients in Victoria Island, Ikoyi, Lekki and Ajah, and share your own experience of our cleaning and maintenance services.",
  schema: [crumbsSchema([["Home", "/"], ["Testimonials", "/testimonials/"]])],
  body: `${pageHero({ crumbs: [["Home", "/"], ["Testimonials", "/testimonials/"]], eyebrow: "Testimonials", h1: "What Our Clients Say", lede: "Genuine feedback from the homes, offices and estates we serve. We only publish real comments from real clients.", btns: `${reviewBtn("btn btn-gold", "Leave a review")}${waBtn("Hello Yumamis, I'd like to give feedback on my cleaning.", "Send feedback on WhatsApp", "btn btn-wa", "testimonials")}` })}
<section class="section"><div class="wrap">${testimonials.length ? `<div class="grid g3">${testimonials.map(testimonialCard).join("")}</div>` : testimonialsBlock()}</div></section>
<section class="section tint"><div class="wrap narrow center"><h2>Have we worked for you?</h2><p class="lede">Your review helps other families and businesses in Lagos find a cleaner they can trust, and helps us keep improving.</p><div class="btns center-btns">${reviewBtn("btn btn-dark", "Write a review")}<a class="btn btn-line" href="mailto:${site.email}?subject=Feedback%20for%20Yumamis">${icon("mail")}<span>Email feedback</span></a></div></div></section>
${ctaBand()}`,
});

// ======================= REVIEW (short link for QR codes / receipts) =======================
add("/review/", {
  noindex: true,
  title: "Leave a Review for Yumamis Integrated Services",
  description: "Thank you for choosing Yumamis. Share your experience in under a minute.",
  body: `<section class="section"><div class="wrap narrow center review-page">
  <img src="/brand/yumamis-logo.png" alt="${esc(site.brand)}" width="260" height="187">
  <h1>Thank you for choosing Yumamis</h1>
  <p class="lede">How did we do? Your honest review helps other people in Lagos find a cleaner they can trust. It takes less than a minute.</p>
  <div class="btns center-btns">${site.googleReviewUrl ? `<a class="btn btn-gold btn-lg" href="${site.googleReviewUrl}" target="_blank" rel="noopener" data-track="review_click" data-label="review-page">${icon("star")}<span>Review us on Google</span></a>` : ""}${waBtn("Hello Yumamis, here is my feedback: ", "Send feedback on WhatsApp", "btn btn-wa btn-lg", "review-page")}</div>
  <p class="small">Something not right? Tell us on WhatsApp or at <a href="mailto:${site.email}">${esc(site.email)}</a> and we will follow up.</p>
</div></section>`,
});

// ======================= ABOUT =======================
add("/about/", {
  priority: "0.7",
  title: "About Yumamis Integrated Services Limited | Cleaning Company Lagos",
  description: "Yumamis Integrated Services Limited is a Lagos cleaning and property maintenance company based in Victoria Island. Our vision, mission, values and how we work.",
  schema: [crumbsSchema([["Home", "/"], ["About", "/about/"]]), { "@type": "AboutPage", url: abs("/about/"), about: { "@id": abs("/#business") } }],
  body: `${pageHero({ crumbs: [["Home", "/"], ["About", "/about/"]], eyebrow: "About us", h1: "About Yumamis Integrated Services Limited", lede: "A Nigerian service company helping homes, businesses and property owners keep cleaner, safer, more comfortable and well-managed spaces. One service partner. Multiple solutions.", image: "yumamis-uniform", alt: photos["yumamis-uniform"], btns: `<a class="btn btn-gold" href="/book/">Book Now ${icon("arrow")}</a>${waBtn(WA_GENERAL, "Talk to us", "btn btn-wa", "about")}` })}
<section class="section"><div class="wrap split start">
  <div>
    <p class="eyebrow">Who we are</p>
    <h2>One coordinated point of contact for cleaning and property care</h2>
    <p>Yumamis Integrated Services Limited is building an integrated service around the care, cleaning and maintenance of homes, offices and managed properties in Lagos. We are based in Victoria Island and focus on Victoria Island, Ikoyi, Lekki and Ajah.</p>
    <p>Our approach is simple: understand each client's requirements, agree the work clearly, send suitable people, and review the result against what we agreed. Every property is different, so every service is tailored to the site, its condition, your schedule and your priorities.</p>
    <p>From routine home cleaning to post-construction cleaning and maintenance coordination, Yumamis exists to support people and the spaces they use. That is what our tagline means: <b>People • Spaces • Solutions</b>.</p>
  </div>
  <div class="vm">
    <div class="vm-card"><span class="ic-wrap">${icon("search")}</span><h3>Our vision</h3><p>To become a trusted Nigerian integrated services company recognised for dependable service, professional conduct and well-managed spaces.</p></div>
    <div class="vm-card gold"><span class="ic-wrap">${icon("heart")}</span><h3>Our mission</h3><p>To provide practical, client-focused cleaning and property maintenance solutions through clear communication, responsible work practices and consistent service standards.</p></div>
  </div>
</div></section>
<section class="section tint"><div class="wrap"><div class="sec-head"><p class="eyebrow">Our values</p><h2>What we stand for</h2></div>
<div class="grid g5 values">${[["clock", "Reliability", "We respect agreed schedules and commitments."], ["users", "Professionalism", "We treat clients, workers and properties with respect."], ["heart", "Care", "We pay attention to the details that matter."], ["shield", "Accountability", "We clarify responsibilities and follow up on feedback."], ["refresh", "Continuous improvement", "We strengthen our processes as we grow."]].map(([ic, h, p]) => `<div class="feat"><span class="ic-wrap">${icon(ic)}</span><h3>${h}</h3><p>${p}</p></div>`).join("")}</div></div></section>
<section class="section"><div class="wrap"><div class="sec-head"><p class="eyebrow">Our commitments</p><h2>What you can expect from us</h2></div>${commitmentsHtml}</div></section>
<section class="section navy"><div class="wrap split">
  <div><p class="eyebrow light">Who we serve</p><h2>Homes, businesses and managed properties</h2><ul class="checks light">${["Homeowners, tenants and busy households", "Landlords, letting agents and property managers", "Estate management companies and residential communities", "Property developers and construction companies", "Offices, retailers and corporate organisations", "Hotels, serviced apartments and short-let operators"].map((x) => `<li>${icon("check")}${x}</li>`).join("")}</ul></div>
  <div><p class="eyebrow light">How we operate</p><h2>The right people for each job</h2><p>Depending on the nature and size of an assignment, work is delivered by our own personnel or by vetted specialist providers. The arrangement, responsibilities and your point of contact are made clear before work begins.</p><p>Specialist and technical work, such as electrical repairs, is assigned only to suitably competent people. Work that needs licences, permits or specialist insurance is accepted only when those requirements can be met.</p></div>
</div></section>
<section class="section"><div class="wrap"><div class="sec-head"><p class="eyebrow">Our process</p><h2>How every job runs</h2></div>${stepsHtml}</div></section>
${ctaBand(WA_GENERAL, "Let's take care of your space")}`,
});

// ======================= BLOG =======================
const blogCats = [...new Set(sorted.map((a) => a.category))];
add("/blog/", {
  priority: "0.8",
  title: "Cleaning Tips & Guides for Lagos Homes and Offices | Yumamis Blog",
  description: "Practical cleaning guides for Lagos: how to find a reliable cleaner, post-construction cleaning, deep cleaning, harmattan dust, mould, sofas, windows and more.",
  schema: [crumbsSchema([["Home", "/"], ["Cleaning Guides", "/blog/"]]), { "@type": "Blog", name: "Yumamis Cleaning Guides", url: abs("/blog/"), publisher: { "@id": abs("/#business") }, blogPost: sorted.map((a) => ({ "@type": "BlogPosting", headline: a.title, url: abs(`/blog/${a.slug}/`), datePublished: a.date })) }],
  body: `${pageHero({ crumbs: [["Home", "/"], ["Cleaning Guides", "/blog/"]], eyebrow: "Cleaning guides", h1: "Cleaning Tips and Guides for Lagos Homes and Businesses", lede: "Honest, practical advice from the Yumamis team: how to clean, what to look for in a cleaner, and what to expect from professional cleaning in Victoria Island, Ikoyi, Lekki and Ajah.", btns: `<a class="btn btn-gold" href="/book/">Book a Cleaner ${icon("arrow")}</a>` })}
<section class="section"><div class="wrap">
  <div class="filters" role="group" aria-label="Filter guides"><button type="button" data-cat="all" aria-pressed="true">All guides</button>${blogCats.map((c) => `<button type="button" data-cat="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join("")}</div>
  <div class="grid g3 posts">${sorted.map(postCard).join("")}</div>
</div></section>
${ctaBand()}`,
});
for (const a of articles) {
  const path = `/blog/${a.slug}/`;
  const crumbs = [["Home", "/"], ["Cleaning Guides", "/blog/"], [a.title, path]];
  const relSvc = a.services.map((s) => svcBySlug[s]).filter(Boolean);
  const relAreas = a.areas.map((n) => areaByName[n]).filter(Boolean);
  const more = sorted.filter((x) => x.slug !== a.slug).map((x) => ({ x, score: x.services.filter((s) => a.services.includes(s)).length * 2 + x.areas.filter((n) => a.areas.includes(n)).length })).sort((p, q) => q.score - p.score || q.x.date.localeCompare(p.x.date)).slice(0, 3).map((p) => p.x);
  const nice = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const html = marked.parse(a.md);
  const toc = [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)];
  const words = stripTags(html).split(/\s+/).length;
  add(path, {
    priority: "0.7",
    title: a.seoTitle, description: a.description, ogImage: a.image, waMsg: a.wa, type: "article", lastmod: a.updated,
    schema: [crumbsSchema(crumbs), { "@type": "BlogPosting", "@id": abs(path + "#article"), headline: a.title, description: a.description, datePublished: a.date, dateModified: a.updated, ...(a.image ? { image: abs(imgUrl(a.image)) } : {}), mainEntityOfPage: abs(path), author: { "@type": "Organization", name: site.brand, url: abs("/about/") }, publisher: { "@id": abs("/#business") }, keywords: a.keyword, wordCount: words, inLanguage: "en-NG", about: relSvc.map((s) => ({ "@type": "Service", name: s.nav, url: abs(`/services/${s.slug}/`) })), ...(relAreas.length ? { contentLocation: relAreas.map((x) => ({ "@type": "Place", name: `${x.name}, Lagos` })) } : {}) }, ...(a.faqs.length ? [faqSchema(a.faqs)] : [])],
    body: `<section class="article-hero"><div class="wrap narrow">${crumbsHtml(crumbs)}<p class="eyebrow">${esc(a.category)}</p><h1>${esc(a.title)}</h1><p class="lede">${esc(a.description)}</p><p class="meta">By the ${esc(site.brandShort)} team · <time datetime="${a.updated}">${a.updated !== a.date ? "Updated " : ""}${nice(a.updated)}</time> · ${Math.max(2, Math.round(words / 220))} min read</p></div></section>
<article class="article wrap narrow">
  ${a.image ? `<div class="cover">${pic(a.image, { eager: true, sizes: "(min-width: 820px) 780px, 100vw" })}</div>` : ""}
  ${toc.length > 2 ? `<nav class="toc" aria-label="In this guide"><b>In this guide</b><ol>${toc.map(([, id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ol></nav>` : ""}
  <div class="prose">${html}</div>
  ${a.faqs.length ? `<h2 class="faq-h">Frequently asked questions</h2>${faqHtml(a.faqs)}` : ""}
  <aside class="callout"><img src="/brand/yumamis-icon.png" alt="" width="56" height="48" loading="lazy"><div><h3>Want the professionals to handle it?</h3><p>Yumamis provides ${relSvc.slice(0, 2).map((s) => `<a href="/services/${s.slug}/">${esc(s.nav.toLowerCase())}</a>`).join(" and ") || "cleaning"} in ${relAreas.length ? relAreas.map((x) => `<a href="/${x.slug}/">${esc(x.name)}</a>`).join(", ") : areas.map((x) => `<a href="/${x.slug}/">${esc(x.name)}</a>`).join(", ")}, Lagos. Send photos and your location on WhatsApp for a written quote.</p><div class="btns">${waBtn(a.wa, "Chat on WhatsApp", "btn btn-wa", "article-" + a.slug)}<a class="btn btn-gold" href="/book/" data-track="book_click" data-label="article">Book Now</a></div></div></aside>
  ${relSvc.length ? `<h2 class="sub-h">Related services</h2><div class="grid g2 svc-grid">${relSvc.slice(0, 2).map((s) => svcCard(s)).join("")}</div>` : ""}
</article>
<section class="section tint"><div class="wrap"><div class="sec-head"><h2>Keep reading</h2></div><div class="grid g3">${more.map(postCard).join("")}</div></div></section>
${ctaBand(a.wa)}`,
  });
}

// ======================= FAQ =======================
const faqGroups = [["General", generalFaqs], ...categories.map((c) => [c.nav, services.filter((s) => s.cat === c.id).flatMap((s) => s.faqs.filter((f) => !/cost\?$/.test(f.q)).slice(0, 2))]), ["Areas", areas.map((a) => a.faqs[0])]];
add("/faq/", {
  priority: "0.7",
  title: "Cleaning Services FAQ: Prices, Booking & Areas | Yumamis Lagos",
  description: "Answers about booking a cleaner in Lagos, prices, what is included, areas covered (VI, Ikoyi, Lekki, Ajah), post-construction cleaning, maintenance and more.",
  schema: [crumbsSchema([["Home", "/"], ["FAQ", "/faq/"]]), faqSchema(faqGroups.flatMap(([, f]) => f))],
  body: `${pageHero({ crumbs: [["Home", "/"], ["FAQ", "/faq/"]], eyebrow: "FAQ", h1: "Frequently Asked Questions", lede: "Everything you might want to know before booking a cleaner or maintenance service with Yumamis. Can't find your question? Ask us on WhatsApp.", btns: waBtn("Hello Yumamis, I have a question: ", "Ask a question", "btn btn-wa", "faq") })}
<section class="section"><div class="wrap narrow">${faqGroups.map(([h, f]) => `<h2 class="faq-group">${esc(h)}</h2>${faqHtml(f)}`).join("")}</div></section>
${ctaBand()}`,
});

// ======================= BOOK =======================
const formFields = (id, intro) => `<form class="form" id="${id}" data-wa="${site.whatsapp}" data-email="${site.email}" novalidate>
  ${intro}
  <div class="row2"><div><label for="${id}-name">Full name *</label><input id="${id}-name" name="name" autocomplete="name" required></div>
  <div><label for="${id}-phone">Phone / WhatsApp *</label><input id="${id}-phone" name="phone" type="tel" autocomplete="tel" required></div></div>
  <div class="row2"><div><label for="${id}-service">Service *</label><select id="${id}-service" name="service" required><option value="">Choose a service</option>${categories.map((c) => `<optgroup label="${esc(c.nav)}">${services.filter((s) => s.cat === c.id).map((s) => `<option>${esc(s.nav)}</option>`).join("")}</optgroup>`).join("")}<option>Not sure / other</option></select></div>
  <div><label for="${id}-area">Area *</label><select id="${id}-area" name="area" required><option value="">Choose your area</option>${areas.map((a) => `<option>${esc(a.name)}</option>`).join("")}<option>Other part of Lagos</option></select></div></div>
  <div><label for="${id}-address">Estate / street / landmark</label><input id="${id}-address" name="address" placeholder="e.g. Chevron Drive, Lekki" autocomplete="street-address"></div>
  <div class="row2"><div><label for="${id}-property">Property type</label><select id="${id}-property" name="property"><option>Apartment / flat</option><option>Duplex / house</option><option>Short-let apartment</option><option>Office</option><option>Commercial building</option><option>Estate / common areas</option><option>New build / construction site</option><option>Other</option></select></div>
  <div><label for="${id}-rooms">Bedrooms / size</label><input id="${id}-rooms" name="rooms" placeholder="e.g. 3 bedrooms, or 200 m² office"></div></div>
  <div class="row2"><div><label for="${id}-date">Preferred date</label><input id="${id}-date" name="date" type="date"></div>
  <div><label for="${id}-time">Preferred time</label><select id="${id}-time" name="time"><option>Morning</option><option>Afternoon</option><option>Evening</option><option>Flexible</option></select></div></div>
  <div><label for="${id}-details">Anything else we should know?</label><textarea id="${id}-details" name="details" rows="4" placeholder="Condition of the property, special surfaces, access instructions…"></textarea><p class="hint">You can send photos in WhatsApp after it opens. Photos help us quote accurately.</p></div>
  <p class="err" role="alert"></p>
  <div class="btns"><button class="btn btn-wa btn-lg" type="submit" name="via" value="whatsapp">${WA_ICON}<span>Send booking on WhatsApp</span></button><button class="btn btn-line" type="submit" name="via" value="email">${icon("mail")}<span>Send by email instead</span></button></div>
</form>`;
add("/book/", {
  priority: "0.9",
  title: "Book a Cleaner in Lagos | Victoria Island, Ikoyi, Lekki & Ajah",
  description: "Book a Yumamis cleaner or maintenance service online in under a minute. Choose your service and area, and we send a written quote on WhatsApp before work starts.",
  schema: [crumbsSchema([["Home", "/"], ["Book Now", "/book/"]]), { "@type": "ReserveAction", target: abs("/book/"), object: { "@id": abs("/#business") } }],
  body: `<section class="page-hero slim"><div class="wrap">${crumbsHtml([["Home", "/"], ["Book Now", "/book/"]])}<h1>Book a Cleaner in Lagos</h1><p class="lede">Fill in the form and WhatsApp opens with your booking ready to send. We confirm availability and send a written quote before any work starts.</p></div></section>
<section class="section"><div class="wrap book-grid">
  ${formFields("booking", "")}
  <aside class="side-card">
    <h3>What happens next</h3>
    <ol class="mini-steps">${STEPS.slice(1, 5).map(([h, p]) => `<li><b>${esc(h)}</b><span>${esc(p)}</span></li>`).join("")}</ol>
    <h3>Prefer to talk?</h3>
    ${callBtn("btn btn-line btn-block", "book-side")}
    ${waBtn(WA_GENERAL, "Chat on WhatsApp", "btn btn-wa btn-block", "book-side")}
    <a class="btn btn-line btn-block" href="mailto:${site.email}" data-track="email_click" data-label="book-side">${icon("mail")}<span>Email us</span></a>
  </aside>
</div></section>`,
});

// ======================= CONTACT =======================
add("/contact/", {
  priority: "0.8",
  title: "Contact Yumamis | Cleaning Company in Victoria Island, Lagos",
  description: `Contact Yumamis Integrated Services, Victoria Island, Lagos. Call or WhatsApp ${site.phoneDisplay} for cleaning and property maintenance quotes.`,
  schema: [crumbsSchema([["Home", "/"], ["Contact", "/contact/"]]), { "@type": "ContactPage", url: abs("/contact/"), about: { "@id": abs("/#business") } }],
  body: `${pageHero({ crumbs: [["Home", "/"], ["Contact", "/contact/"]], eyebrow: "Contact", h1: "Contact Yumamis Integrated Services", lede: "Questions, quotes, site assessments or service proposals: reach us by WhatsApp, phone or email. We serve Victoria Island, Ikoyi, Lekki and Ajah.", btns: `${waBtn(WA_GENERAL, "WhatsApp us", "btn btn-wa", "contact-hero")}${callBtn("btn btn-gold", "contact-hero")}` })}
<section class="section"><div class="wrap contact-grid">
  <div class="contact-cards">
    <a class="c-card" href="${wa(WA_GENERAL)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-label="contact-card">${WA_ICON}<span><b>WhatsApp</b>${esc(site.phoneDisplay)}</span></a>
    <a class="c-card" href="${site.phoneHref}" data-track="phone_click" data-label="contact-card">${icon("phone")}<span><b>Call</b>${esc(site.phoneDisplay)}</span></a>
    <a class="c-card" href="mailto:${site.email}" data-track="email_click" data-label="contact-card">${icon("mail")}<span><b>Email</b>${esc(site.email)}</span></a>
    <div class="c-card">${icon("pin")}<span><b>Based in</b>Victoria Island, Lagos. Serving VI, Ikoyi, Lekki and Ajah.</span></div>
    ${site.hoursDisplay ? `<div class="c-card">${icon("clock")}<span><b>Hours</b>${esc(site.hoursDisplay)}</span></div>` : ""}
    <div class="c-card">${icon("users")}<span><b>Social media</b>Facebook and Instagram: ${esc(site.facebookName)}</span></div>
    ${mapEmbed("Victoria Island, Lagos, Nigeria", "Map: Yumamis is based in Victoria Island, Lagos")}
  </div>
  ${formFields("enquiry", '<h2 style="margin-top:0">Send us a message</h2>')}
</div></section>`,
});

// ======================= 404 =======================
write("404.html", layout({ path: "/404.html", noindex: true, title: "Page not found | Yumamis", description: "This page could not be found.", body: `<section class="section"><div class="wrap narrow center"><h1>Page not found</h1><p class="lede">The page you are looking for has moved or does not exist.</p><div class="btns center-btns"><a class="btn btn-dark" href="/">Go to the homepage</a><a class="btn btn-gold" href="/services/">See our services</a>${waBtn(WA_GENERAL, "WhatsApp us", "btn btn-wa", "404")}</div></div></section>` }));

// ======================= admin (Decap CMS) config, generated so the lists match the site =======================
{
  const q = (s) => JSON.stringify(String(s));
  const svcOpts = services.map((s) => `{ label: ${q(s.nav)}, value: ${q(s.slug)} }`).join(", ");
  const areaOpts = areas.map((a) => q(a.name)).join(", ");
  const P = cms.folder ? cms.folder.replace(/\/+$/, "") + "/" : ""; // where the site sits inside the repository
  const catOpts = [...new Set([...articles.map((a) => a.category), "Local Guides", "Cleaning Tips", "Post-Construction", "Checklists", "Business Cleaning", "Maintenance"])].map(q).join(", ");
  writeFileSync(join(DIST, "admin/config.yml"), `# Yumamis website admin (Decap CMS). Generated by scripts/build.mjs — edit cms settings in content/cms.mjs.
backend:
  name: github
  repo: ${cms.repo}
  branch: ${cms.branch}
  base_url: https://api.netlify.com
  site_domain: ${cms.siteDomain}
publish_mode: simple
media_folder: ${P}src/images/uploads
public_folder: /images/uploads
site_url: ${site.url}
display_url: ${site.url}
logo_url: ${site.url}/brand/yumamis-logo.png
locale: en

collections:
  - name: testimonials
    label: "Testimonials"
    description: "Genuine client feedback only. Each one appears on the Testimonials page and the newest three on the home page."
    files:
      - name: list
        label: "Client testimonials"
        file: ${P}content/testimonials.json
        format: json
        fields:
          - label: "Testimonials (newest first: drag to reorder)"
            name: items
            widget: list
            summary: "{{fields.name}} ({{fields.area}})"
            fields:
              - { label: "Client name (first name + initial is fine)", name: name, widget: string }
              - { label: "What they said", name: text, widget: text }
              - { label: "Stars (1 to 5)", name: stars, widget: number, value_type: int, min: 1, max: 5, default: 5 }
              - { label: "Service", name: service, widget: select, required: false, options: [${services.map((s) => q(s.nav)).join(", ")}] }
              - { label: "Area", name: area, widget: select, required: false, options: [${areaOpts}, "Other"] }
              - { label: "Where the feedback came from", name: source, widget: select, required: false, options: ["Google review", "WhatsApp message", "Facebook", "Instagram", "In person", "Email"] }
              - { label: "Date", name: date, widget: datetime, format: "YYYY-MM-DD", date_format: "YYYY-MM-DD", time_format: false, required: false }
              - { label: "Client photo (only with their permission)", name: photo, widget: image, required: false }

  - name: gallery
    label: "Our Work (photos and videos)"
    description: "Photos and videos of real jobs. Add a 'before' photo to show a before-and-after pair."
    files:
      - name: list
        label: "Work gallery"
        file: ${P}content/gallery.json
        format: json
        fields:
          - label: "Gallery items (top of the list shows first)"
            name: items
            widget: list
            summary: "{{fields.title}}"
            fields:
              - { label: "Title", name: title, widget: string, hint: "e.g. Post-construction cleaning of a duplex in Chevron, Lekki" }
              - { label: "Photo (the 'after' photo for before-and-after)", name: image, widget: image, required: false }
              - { label: "Before photo (optional)", name: before, widget: image, required: false }
              - { label: "Video link (optional: YouTube link)", name: video, widget: string, required: false }
              - { label: "Service", name: service, widget: select, required: false, options: [${svcOpts}] }
              - { label: "Area", name: area, widget: select, required: false, options: [${areaOpts}, "Other"] }
              - { label: "Short description", name: caption, widget: text, required: false }

  - name: articles
    label: "Cleaning Guides (blog)"
    label_singular: "Guide"
    description: "Each guide becomes a page at /blog/guide-name/. Link to services and areas inside the text to help Google."
    folder: ${P}content/articles
    create: true
    extension: md
    format: frontmatter
    slug: "{{slug}}"
    summary: "{{title}} ({{date}})"
    sortable_fields: [date, title]
    fields:
      - { label: "Title (the main heading)", name: title, widget: string }
      - { label: "Google title (optional, under 65 characters)", name: seoTitle, widget: string, required: false }
      - { label: "Google description (140 to 160 characters)", name: description, widget: text }
      - { label: "Main keyword (e.g. deep cleaning in Lekki)", name: keyword, widget: string }
      - { label: "Category", name: category, widget: select, options: [${catOpts}] }
      - { label: "Publish date", name: date, widget: datetime, format: "YYYY-MM-DD", date_format: "YYYY-MM-DD", time_format: false }
      - { label: "Cover photo", name: image, widget: image, required: false }
      - { label: "Related services", name: services, widget: select, multiple: true, options: [${svcOpts}] }
      - { label: "Related areas", name: areas, widget: select, multiple: true, required: false, options: [${areaOpts}] }
      - { label: "WhatsApp message (optional)", name: wa, widget: string, required: false }
      - label: "Questions and answers (optional)"
        name: faqs
        widget: list
        required: false
        fields:
          - { label: Question, name: q, widget: string }
          - { label: Answer, name: a, widget: text }
      - { label: "Hide from the website (draft)", name: draft, widget: boolean, default: false, required: false }
      - { label: "Article", name: body, widget: markdown }
`);
}

// ======================= sitemap, robots, llms.txt, headers =======================
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${abs(p.path)}</loc><lastmod>${p.lastmod || today}</lastmod>${p.priority ? `<priority>${p.priority}</priority>` : ""}</url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${abs("/sitemap.xml")}\n`);
writeFileSync(join(DIST, "llms.txt"), `# ${site.brand}\n\n> ${site.brandShort} is a cleaning and property maintenance company based in Victoria Island, Lagos, Nigeria, serving ${areaList}. Phone and WhatsApp: ${site.phoneDisplay}. Email: ${site.email}.\n\n## Services\n${services.map((s) => `- [${s.nav}](${abs(`/services/${s.slug}/`)}): ${s.meta}`).join("\n")}\n\n## Areas\n${areas.map((a) => `- [Cleaning services in ${a.name}](${abs(`/${a.slug}/`)}): ${a.meta}`).join("\n")}\n\n## Guides\n${sorted.map((a) => `- [${a.title}](${abs(`/blog/${a.slug}/`)}): ${a.description}`).join("\n")}\n\n## Company\n- [About](${abs("/about/")})\n- [Book a cleaner](${abs("/book/")})\n- [Contact](${abs("/contact/")})\n- [FAQ](${abs("/faq/")})\n`);
writeFileSync(join(DIST, "_headers"), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n\n/assets/*\n  Cache-Control: public, max-age=604800\n\n/admin/*\n  X-Robots-Tag: noindex\n`);
console.log(`Built ${pages.length} indexable pages (+ review page and 404) into dist/ for ${site.url}`);
