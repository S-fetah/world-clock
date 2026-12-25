// Rasterises world-countries GeoJSON into a dot grid for the daylight map.
// Run once: node scripts/build-land-dots.mjs  (output is committed)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const DIR = "node_modules/world-countries/data";
const STEP = 2.25;

const polygons = [];
for (const file of readdirSync(DIR)) {
  if (!file.endsWith(".geo.json") || file.startsWith("ata")) continue;
  const geo = JSON.parse(readFileSync(`${DIR}/${file}`, "utf8"));
  for (const feature of geo.features ?? [geo]) {
    const geometry = feature.geometry ?? feature;
    if (!geometry.coordinates) continue;
    const list = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    for (const rings of list) {
      const xs = rings[0].map((p) => p[0]);
      const ys = rings[0].map((p) => p[1]);
      polygons.push({ rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
    }
  }
}

const inRing = (x, y, ring) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const dots = [];
for (let lat = 82; lat >= -58; lat -= STEP) {
  for (let lng = -180 + STEP / 2; lng < 180; lng += STEP) {
    const hit = polygons.some(
      ({ rings, box }) =>
        lng >= box[0] && lat >= box[1] && lng <= box[2] && lat <= box[3] &&
        inRing(lng, lat, rings[0]) && !rings.slice(1).some((hole) => inRing(lng, lat, hole))
    );
    if (hit) dots.push(Math.round(lng * 100) / 100, Math.round(lat * 100) / 100);
  }
}

writeFileSync("src/data/land-dots.json", JSON.stringify(dots));
console.log(`${dots.length / 2} land dots`);
