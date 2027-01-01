// Prepares cutouts for the site and checks the closet files.
// Run `npm run closet` after changing anything in closet/.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, "closet", file), "utf8"));
const items = read("items.json");
const outfits = read("outfits.json");
const gaps = read("gaps.json");
const generatedPath = path.join(root, "closet", "generated.json");
const previous = fs.existsSync(generatedPath) ? JSON.parse(fs.readFileSync(generatedPath, "utf8")) : {};

const TYPES = ["tshirt", "top", "layer", "pants", "shoes", "accessory"];
const STYLES = ["streetwear", "clean-fit", "sporty", "old-money", "academia"];
const OCCASIONS = ["everyday", "office", "dinner", "travel"];
const WEATHER = ["hot", "cool"];
const SIZES = { sm: 420, lg: 1000 };

const problems = [];
const fail = (message) => problems.push(message);

// Use the same trimmed coordinate system as the WebPs, independent of image size.
function sleeveMeasurements(item, data, stride, box) {
  if (item.longSleeve && !item.wearUnder) return {};
  const { left, top, width, height } = box;
  const measure = (right) => {
    const edge = (y, start = 0, opaque = true) => {
      const row = (top + y) * stride + left;
      for (let x = start; x < width / 2; x++) {
        if ((data[4 * (row + (right ? width - 1 - x : x)) + 3] >= 100) === opaque) return x;
      }
      return width / 2;
    };
    if (item.wearUnder) {
      // Below the elbow the gap between arm and torso gives us the inner seam.
      const band = (fraction) => {
        const y = Math.round(height * fraction);
        const outside = edge(y);
        const inside = edge(y, outside, false);
        return { inside, width: inside - outside, centre: (outside + inside) / 2 };
      };
      const arm = band(0.72);
      // A dropped back hem can put the usual wrist row below both cuffs.
      const isSleeve = (part) => part.inside < width / 2 && part.width >= width * 0.03;
      const wristY = [0.95, 0.9, 0.85].find((y) => isSleeve(band(y)));
      if (!isSleeve(arm) || !wristY) return null;
      const wrist = band(wristY);
      const elbow = edge(Math.round(height * 0.55)) + arm.width / 2;
      const angle = Math.atan2((wristY - 0.55) * height, elbow - wrist.centre) * 180 / Math.PI;
      const percent = (n) => +(100 * n / width).toFixed(2);
      return {
        elbow: percent(elbow), angle: +angle.toFixed(1),
        upper: percent(edge(Math.round(height * 0.48)) + arm.width),
        inner: percent(arm.inside), wrist: percent(wrist.inside),
      };
    }
    // Follow the short sleeve hem from the widest point to the step at the armpit.
    const outline = Array.from({ length: Math.ceil(height * 0.62) + 1 }, (_, y) => edge(y));
    let tip = 0;
    for (let y = 1; y < height * 0.5; y++) if (outline[y] < outline[tip]) tip = y;
    let end = tip;
    let step = 0;
    for (let y = tip; y < outline.length - 1; y++) {
      const jump = outline[y + 1] - outline[y];
      if (jump > step) { step = jump; end = y; }
    }
    if (step < width * 0.01 || end - tip < height * 0.06) return null;
    const x = (outline[tip] + outline[end]) / (2 * width);
    return { x: +((right ? 1 - x : x)).toFixed(4), y: +((tip + end) / (2 * height)).toFixed(4) };
  };
  const pair = [measure(false), measure(true)];
  if (pair.includes(null)) {
    console.warn(`${item.id}: Could not locate both sleeves. Layering will use the whole cutout.`);
    return {};
  }
  return item.wearUnder ? { forearms: pair } : { cuffs: pair };
}

async function prepare(item) {
  const source = path.join(root, "closet", "cutouts", item.image);
  const outputs = Object.keys(SIZES).map((size) => path.join(root, "public", "items", `${item.id}-${size}.webp`));
  if (!fs.existsSync(source)) {
    if (previous[item.id] && outputs.every((file) => fs.existsSync(file))) return previous[item.id];
    fail(`${item.id}: closet/cutouts/${item.image} is missing`);
    return null;
  }
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  // Trim to the garment. Rows and columns with only a few stray pixels are ignored.
  const rows = new Uint32Array(height);
  const cols = new Uint32Array(width);
  const buckets = new Map();
  let clear = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 100) { clear++; continue; }
      rows[y]++;
      cols[x]++;
      const key = (data[i] >> 4) * 256 + (data[i + 1] >> 4) * 16 + (data[i + 2] >> 4);
      const b = buckets.get(key) ?? [0, 0, 0, 0];
      b[0]++; b[1] += data[i]; b[2] += data[i + 1]; b[3] += data[i + 2];
      buckets.set(key, b);
    }
  }
  if (clear / (width * height) < 0.05) fail(`${item.id}: ${item.image} has no transparent background`);
  const first = (counts) => counts.findIndex((n) => n > 4);
  const last = (counts) => counts.length - 1 - [...counts].reverse().findIndex((n) => n > 4);
  const box = { left: first(cols), top: first(rows) };
  box.width = last(cols) - box.left + 1;
  box.height = last(rows) - box.top + 1;

  for (const [size, max] of Object.entries(SIZES)) {
    await sharp(source).extract(box).resize({ width: max, height: max, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(root, "public", "items", `${item.id}-${size}.webp`));
  }
  const main = [...buckets.values()].sort((a, b) => b[0] - a[0])[0];
  const hex = "#" + main.slice(1).map((v) => Math.round(v / main[0]).toString(16).padStart(2, "0")).join("");
  const sleeves = item.type === "tshirt" || item.type === "top" ? sleeveMeasurements(item, data, width, box) : {};
  return { ratio: +(box.width / box.height).toFixed(4), hex, ...sleeves };
}

const ids = new Set();
for (const item of items) {
  if (ids.has(item.id)) fail(`${item.id}: used twice in items.json`);
  ids.add(item.id);
  for (const key of ["id", "type", "name", "colour", "cut", "lengthCm", "image"]) if (!item[key]) fail(`${item.id}: "${key}" is missing`);
  if (item.added ? !/^\d{4}-\d{2}-\d{2}$/.test(item.added) : !previous[item.id]) fail(`${item.id}: "added" must be the day it joined the closet, such as 2027-01-01`);
  if (!TYPES.includes(item.type)) fail(`${item.id}: type must be one of ${TYPES.join(", ")}`);
}
for (const gap of gaps) {
  if (ids.has(gap.id)) fail(`${gap.id}: used twice`);
  ids.add(gap.id);
}
const slugs = new Set();
for (const outfit of outfits) {
  if (slugs.has(outfit.id)) fail(`${outfit.id}: used twice in outfits.json`);
  slugs.add(outfit.id);
  if (!STYLES.includes(outfit.style)) fail(`${outfit.id}: unknown style "${outfit.style}"`);
  for (const o of outfit.occasions) if (!OCCASIONS.includes(o)) fail(`${outfit.id}: unknown occasion "${o}"`);
  for (const w of outfit.weather) if (!WEATHER.includes(w)) fail(`${outfit.id}: unknown weather "${w}"`);
  for (const key of ["top", "bottom", "under", "over", "beside", "accessory", "shoes"]) {
    if (outfit[key] && !ids.has(outfit[key])) fail(`${outfit.id}: ${key} "${outfit[key]}" is not in items.json or gaps.json`);
  }
  if (!outfit.top || !outfit.bottom) fail(`${outfit.id}: needs a top and a bottom`);
  const warm = Object.values(outfit).some((ref) => items.find((i) => i.id === ref)?.warm);
  if (warm && outfit.weather.includes("hot")) fail(`${outfit.id}: uses a warm item but is tagged for hot weather`);
}
for (const gap of gaps) {
  for (const pair of gap.pairs ?? []) for (const ref of Object.values(pair)) {
    if (typeof ref === "string" && !ids.has(ref)) fail(`${gap.id}: pair uses unknown item "${ref}"`);
  }
}

const generated = {};
for (const item of items) generated[item.id] = await prepare(item);

if (problems.length) {
  console.error(`Found ${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
fs.writeFileSync(generatedPath, JSON.stringify(generated, null, 1) + "\n");
const used = new Set(outfits.flatMap((o) => Object.values(o)).filter((v) => typeof v === "string"));
const unused = items.filter((i) => !used.has(i.id)).map((i) => i.id);
console.log(`${items.length} items, ${outfits.length} outfits, ${gaps.length} gaps. All good.`);
if (unused.length) console.log(`Not in any outfit yet: ${unused.join(", ")}`);
