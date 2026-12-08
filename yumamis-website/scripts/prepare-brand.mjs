// One-off: turns the files in brand/ (as supplied by the client) into website images.
// Photos go to src/images/ (the build makes fast WebP sizes from them); logo files go to src/brand/.
// Run: node scripts/prepare-brand.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

mkdirSync("src/images", { recursive: true });
mkdirSync("src/brand", { recursive: true });

// Photos: crop the promotional flyers to the photo part only (no baked-in text).
await sharp("brand/flyer-healthier-family.jpg").extract({ left: 262, top: 40, width: 600, height: 720 }).jpeg({ quality: 88 }).toFile("src/images/yumamis-cleaners-wiping-table-and-sofa.jpg");
await sharp("brand/flyer-professional-cleaning.jpg").extract({ left: 0, top: 0, width: 760, height: 720 }).jpeg({ quality: 88 }).toFile("src/images/yumamis-cleaner-wiping-glass-table.jpg");
await sharp("brand/team-cleaning-living-room.jpg").jpeg({ quality: 88 }).toFile("src/images/yumamis-team-mopping-living-room.jpg");
await sharp("brand/uniform-design.jpg").jpeg({ quality: 90 }).toFile("src/images/yumamis-uniform.jpg");

// Logo: white background → transparent.
async function transparent(input, region, { white = false } = {}) {
  const { data, info } = await sharp(input).extract(region).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += info.channels, j += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const m = Math.min(r, g, b);
    const a = Math.max(0, Math.min(1, (250 - m) / 70));
    const un = (c) => (a > 0 ? Math.max(0, Math.min(255, Math.round((c - (1 - a) * 255) / a))) : 0);
    let [R, G, B] = [un(r), un(g), un(b)];
    if (white && B > R) [R, G, B] = [255, 255, 255]; // navy parts become white for dark backgrounds
    out[j] = R; out[j + 1] = G; out[j + 2] = B; out[j + 3] = Math.round(a * 255);
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}
const ICON = { left: 286, top: 46, width: 496, height: 424 };
const FULL = { left: 0, top: 30, width: 1080, height: 760 };
await sharp(await transparent("brand/logo.jpg", ICON)).trim().resize({ height: 128 }).png({ palette: true, quality: 90 }).toFile("src/brand/yumamis-icon.png");
await sharp(await transparent("brand/logo.jpg", ICON, { white: true })).trim().resize({ height: 128 }).png({ palette: true, quality: 90 }).toFile("src/brand/yumamis-icon-white.png");
await sharp(await transparent("brand/logo.jpg", FULL)).trim().resize({ width: 720 }).png({ palette: true, quality: 90 }).toFile("src/brand/yumamis-logo.png");
await sharp(await transparent("brand/logo.jpg", FULL, { white: true })).trim().resize({ width: 720 }).png({ palette: true, quality: 90 }).toFile("src/brand/yumamis-logo-white.png");
// Favicons and social card
const icon = await sharp(await transparent("brand/logo.jpg", ICON)).trim().toBuffer();
const pad = (size) => sharp({ create: { width: size, height: size, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
  .composite([{ input: icon, gravity: "centre" }]);
const iconSquare = async (size) => sharp(await sharp(icon).resize({ width: Math.round(size * 0.78), height: Math.round(size * 0.78), fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toBuffer());
for (const s of [32, 180, 192, 512]) {
  const inner = await (await iconSquare(s)).toBuffer();
  await sharp({ create: { width: s, height: s, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } }).composite([{ input: inner, gravity: "centre" }]).png().toFile(`src/brand/icon-${s}.png`);
}
// Open Graph card 1200x630: logo on white, left; team photo right.
const photo = await sharp("src/images/yumamis-team-mopping-living-room.jpg").resize({ width: 520, height: 630, fit: "cover", position: "top" }).toBuffer();
const logo = await sharp("src/brand/yumamis-logo.png").resize({ width: 560 }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: "#ffffff" } })
  .composite([{ input: logo, left: 60, top: 150 }, { input: photo, left: 680, top: 0 }])
  .jpeg({ quality: 86 }).toFile("src/images/yumamis-social-card.jpg");
console.log("Brand images prepared.");
