import fs from "node:fs";
import path from "node:path";

const filePath = path.resolve("src/data/curated-photos.json");
const curated = JSON.parse(fs.readFileSync(filePath, "utf8"));

const tasks = [];
for (const [iso2, entry] of Object.entries(curated)) {
  for (const [phase, photo] of Object.entries(entry.photos)) {
    tasks.push({ iso2, phase, url: photo.url });
  }
}

let passed = 0;
let failed = 0;

// Verify in batches of 12
for (let i = 0; i < tasks.length; i += 12) {
  const batch = tasks.slice(i, i + 12);
  await Promise.all(
    batch.map(async ({ iso2, phase, url }) => {
      try {
        const res = await fetch(url, {
          method: "HEAD",
          signal: AbortSignal.timeout(8000),
        });
        const ct = res.headers.get("content-type") || "";
        if (res.ok && ct.startsWith("image/")) {
          passed++;
        } else {
          failed++;
          console.error(`FAIL ${iso2} [${phase}]: ${res.status} ${ct} -> ${url}`);
        }
      } catch (err) {
        failed++;
        console.error(`ERR  ${iso2} [${phase}]: ${err.message} -> ${url}`);
      }
    })
  );
}

console.log(`Verified ${tasks.length} curated URLs: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
