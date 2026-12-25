// Builds the slim country list so the browser never downloads world-countries.
// Run after upgrading that package: node scripts/build-countries.mjs  (output is committed)
import { writeFileSync } from "node:fs";
import worldCountries from "world-countries";
import { getCountry as getTzCountry } from "countries-and-timezones";

const PRIMARY_TIMEZONE_OVERRIDES = {
  US: "America/New_York",
  CA: "America/Toronto",
  AU: "Australia/Sydney",
  RU: "Europe/Moscow",
  BR: "America/Sao_Paulo",
  ID: "Asia/Jakarta",
  CN: "Asia/Shanghai",
  ES: "Europe/Madrid",
  PT: "Europe/Lisbon",
  NZ: "Pacific/Auckland",
  MX: "America/Mexico_City",
  AR: "America/Argentina/Buenos_Aires",
  CL: "America/Santiago",
  KZ: "Asia/Almaty",
  CD: "Africa/Kinshasa",
  UA: "Europe/Kyiv",
  MN: "Asia/Ulaanbaatar",
  MY: "Asia/Kuala_Lumpur",
};

function toSlug(name) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildAllCountries() {
  const seenSlugs = new Set();
  const records = [];

  for (const wc of worldCountries) {
    if (wc.cca2 === "IL") {
      continue;
    }
    if (wc.independent !== true && wc.cca2 !== "PS") {
      continue;
    }

    const tzInfo = getTzCountry(wc.cca2);
    const primaryTimezone =
      PRIMARY_TIMEZONE_OVERRIDES[wc.cca2] ??
      tzInfo?.timezones?.[0] ??
      "UTC";

    const baseSlug = toSlug(wc.name.common);
    let slug = baseSlug;
    if (seenSlugs.has(slug)) {
      slug = `${baseSlug}-${wc.cca2.toLowerCase()}`;
    }
    seenSlugs.add(slug);

    const [lat, lng] = wc.latlng;

    records.push({
      slug,
      iso2: wc.cca2,
      name: wc.name.common,
      capital: wc.capital?.[0] ?? wc.name.common,
      region: wc.region || "World",
      primaryTimezone,
      coordinates: {
        lat: lat ?? 0,
        lng: lng ?? 0,
      },
    });
  }

  return records.sort((a, b) => a.name.localeCompare(b.name));
}

const records = buildAllCountries();
writeFileSync("src/data/countries.json", JSON.stringify(records));
console.log(`${records.length} countries`);
