// Checks each money page and article: is its focus keyword in the title, H1, meta description and first paragraph?
// Run after a build: npm run keywords
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { areas, categories, services } from "../content/site.mjs";

const DIST = new URL("../dist/", import.meta.url).pathname;
const strip = (s = "") => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, " ").toLowerCase();
const pick = (html, re) => strip((html.match(re) || [])[1] || "");
// A keyword counts as present if its main words appear (ignores "in", "and", "the").
// Words are compared by their first 5 letters, so "cleaner" matches "cleaning"; filler words are ignored.
const STOP = ["and", "the", "for", "your", "you", "how", "what", "services", "service"];
const words = (k) => k.toLowerCase().replace(/[-/]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.includes(w)).map((w) => w.slice(0, 5));
const has = (text, k) => words(k).every((w) => text.replace(/-/g, " ").includes(w));

const pages = [
  ...areas.map((a) => [`${a.slug}/`, a.keyword]),
  ...categories.map((c) => [`services/${c.slug}/`, c.keyword]).filter(([, k]) => k),
  ...services.map((s) => [`services/${s.slug}/`, s.keyword]),
];
const artDir = new URL("../content/articles/", import.meta.url).pathname;
for (const f of fs.readdirSync(artDir).filter((f) => f.endsWith(".md"))) {
  const fm = YAML.parse(fs.readFileSync(path.join(artDir, f), "utf8").split(/^---$/m)[1]);
  pages.push([`blog/${f.replace(/\.md$/, "")}/`, fm.keyword]);
}

let weak = 0;
console.log("page".padEnd(62), "title h1  desc intro");
for (const [p, k] of pages) {
  const file = path.join(DIST, p, "index.html");
  if (!fs.existsSync(file)) { console.log(`MISSING ${p}`); weak++; continue; }
  const html = fs.readFileSync(file, "utf8");
  const checks = [
    has(pick(html, /<title>([\s\S]*?)<\/title>/), k),
    has(pick(html, /<h1[^>]*>([\s\S]*?)<\/h1>/), k),
    has(pick(html, /<meta name="description" content="([^"]*)"/), k),
    has(pick(html, /<\/h1>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/), k),
  ];
  const score = checks.filter(Boolean).length;
  if (score < 3) weak++;
  console.log(`${score < 3 ? "!" : " "} ${p.padEnd(60)} ${checks.map((c) => (c ? " ✓  " : " ·  ")).join(" ")} ${k}`);
}
console.log(`\n${pages.length} pages checked, ${weak} with the keyword in fewer than 3 of 4 places.`);
