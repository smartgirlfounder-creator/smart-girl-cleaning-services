// Quality checks on the built site. Runs after every build (npm run build) or on its own: npm run check
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const htmlFiles = walk(DIST).filter((f) => f.endsWith(".html") && !f.includes("/admin/"));
const fail = [], warn = [], titles = new Map(), descs = new Map();
const WA = "https://wa.me/2348143686278";
const inbound = new Map();

for (const f of htmlFiles) {
  const h = readFileSync(f, "utf8"), rel = f.replace(DIST, "");
  const page = rel.replace(/index\.html$/, "");
  const h1 = (h.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) fail.push(`${rel}: ${h1} <h1> tags`);
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1], d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  const tl = t ? t.replace(/&amp;/g, "&").length : 0, dl = d ? d.replace(/&amp;/g, "&").length : 0;
  if (!t) fail.push(`${rel}: no title`); else { if (tl > 70) fail.push(`${rel}: title ${tl} chars`); if (titles.has(t)) fail.push(`${rel}: duplicate title with ${titles.get(t)}`); titles.set(t, rel); }
  if (!d) fail.push(`${rel}: no description`); else { if (dl > 170) fail.push(`${rel}: description ${dl} chars`); if (dl < 110 && !/404|review/.test(rel)) warn.push(`${rel}: short description (${dl})`); if (descs.has(d)) fail.push(`${rel}: duplicate description`); descs.set(d, rel); }
  if (!/rel="canonical"/.test(h)) fail.push(`${rel}: no canonical`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { fail.push(`${rel}: invalid JSON-LD`); } }
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) fail.push(`${rel}: img without alt`);
  for (const [, href] of h.matchAll(/href="([^"]+)"/g)) {
    if (href.startsWith("/") && !href.startsWith("//")) {
      const p = href.split("#")[0].split("?")[0];
      const target = p.endsWith("/") ? join(DIST, p, "index.html") : join(DIST, p);
      if (!existsSync(target)) fail.push(`${rel}: broken link ${href}`);
      else if (p !== page) inbound.set(p, (inbound.get(p) || 0) + 1);
    } else if (href.startsWith("https://wa.me/") && !href.startsWith(WA + "?text=")) fail.push(`${rel}: wrong WhatsApp link ${href.slice(0, 40)}`);
    else if (href.startsWith("tel:") && href !== "tel:+2348143686278") fail.push(`${rel}: wrong phone link ${href}`);
  }
  for (const [, src] of h.matchAll(/(?:src|poster)="(\/[^"]+)"/g)) if (!existsSync(join(DIST, src))) fail.push(`${rel}: missing file ${src}`);
  for (const [, set] of h.matchAll(/srcset="([^"]+)"/g)) for (const part of set.split(",")) { const u = part.trim().split(" ")[0]; if (!existsSync(join(DIST, u))) fail.push(`${rel}: missing ${u}`); }
  if (!/data-track="whatsapp_click"/.test(h)) fail.push(`${rel}: no WhatsApp button`);
  if (/TODO|lorem|undefined|\[object Object\]/i.test(h.replace(/<!--[\s\S]*?-->/g, "").replace(/<script[\s\S]*?<\/script>/g, ""))) fail.push(`${rel}: placeholder or broken text`);
}
const sm = readFileSync(join(DIST, "sitemap.xml"), "utf8");
for (const [, loc] of sm.matchAll(/<loc>([^<]*)<\/loc>/g)) {
  const path = loc.replace(/^https?:\/\/[^/]+/, "");
  if (!existsSync(join(DIST, path, "index.html"))) fail.push(`sitemap: ${path} does not exist`);
  if (path !== "/" && (inbound.get(path) || 0) < 3) warn.push(`${path}: only ${inbound.get(path) || 0} internal links point here`);
}
console.log(`${htmlFiles.length} HTML pages, ${(sm.match(/<loc>/g) || []).length} sitemap URLs, ${titles.size} unique titles`);
if (warn.length) console.log("Warnings:\n- " + warn.join("\n- "));
if (fail.length) { console.error("FAILED:\n- " + fail.join("\n- ")); process.exit(1); }
console.log("All checks passed.");
