/**
 * Rebuilds src/data/cities.json: the original hand-picked list
 * (scripts/cities/curated.json, 242 cities) plus GeoNames cities.
 *
 *   curl -O https://download.geonames.org/export/dump/cities15000.zip && unzip cities15000.zip
 *   curl -O https://download.geonames.org/export/dump/countryInfo.txt
 *   node scripts/cities/build.mjs <dir with those files> scripts/cities/curated.json src/data/cities.json
 *
 * GeoNames is CC BY 4.0: keep the credit on /astrocartography.
 *
 * What gets added, in order (anything within 40 km of a city already in the
 * list is skipped, so "New York City" doesn't duplicate "New York"):
 *   1. Capitals over 300k, plus SMALL_CAPITALS people actually move to.
 *   2. Other capitals over 50k, as minor.
 *   3. Cities over 250k, capped at 15 per country. Without the cap China
 *      alone would add 300+ and crowd out everywhere else.
 *   4. Two cities for every country that has one over 100k.
 * Anything added in steps 2-4 under 1M people is flagged `minor`: report
 * lookups and "nearest city" pointers use it, automatic picks only fall back
 * to it (buildFacts.ts rankTopCities). Before the flag, a test chart's career
 * picks led with Tshikapa over Warsaw.
 */
// Usage: node geonames-build.mjs <geonames dir> <existing cities.json> <out>
import { readFileSync, writeFileSync } from 'fs';
const [dir, existingPath, out] = process.argv.slice(2);
const existing = JSON.parse(readFileSync(existingPath, 'utf8'));
const countryName = {};
for (const l of readFileSync(`${dir}/countryInfo.txt`, 'utf8').split('\n')) {
  if (!l || l.startsWith('#')) continue;
  const f = l.split('\t'); countryName[f[0]] = f[4];
}
// Match the names the existing list already uses for these countries.
const existingCountries = new Set(existing.map((c) => c.country));
const rename = { 'Czechia': 'Czech Republic', 'Turkey': 'Turkey', 'Türkiye': 'Turkey', 'Myanmar': 'Myanmar', 'Ivory Coast': "Côte d'Ivoire" };
const nameFor = (cc) => { const n = countryName[cc]; return rename[n] && existingCountries.has(rename[n]) ? rename[n] : n; };
const rows = readFileSync(`${dir}/cities15000.txt`, 'utf8').split('\n').filter(Boolean).map((l) => {
  const f = l.split('\t');
  return { name: f[1], cc: f[8], lat: +f[4], lon: +f[5], population: +f[14], code: f[7] };
});
const km = (a, b) => { const R = 6371, r = Math.PI / 180; const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const CAP = 15, BIG = 250000, SMALL_COUNTRY_MIN = 100000;
const kept = existing.map((c) => ({ ...c }));
let stage = "destination";
const perCountry = {};
for (const c of kept) perCountry[c.country] = (perCountry[c.country] || 0) + 1;
const tooClose = (c) => kept.some((k) => km(k, c) < 40);
const add = (r) => {
  const c = { name: r.name, country: nameFor(r.cc), lat: +r.lat.toFixed(4), lon: +r.lon.toFixed(4), population: r.population, ...(stage === "minor" && r.population < 1000000 ? { minor: true } : {}) };
  if (!c.country || tooClose(c)) return false;
  kept.push(c); perCountry[c.country] = (perCountry[c.country] || 0) + 1; return true;
};
const byPop = [...rows].sort((a, b) => b.population - a.population);
// 1. Every national capital.
const SMALL_CAPITALS = new Set(['Valletta', 'Monaco', 'Andorra la Vella', 'Luxembourg', 'Reykjavík', 'Reykjavik', 'Victoria', 'Malé', 'Port Louis', 'Bridgetown', 'Nassau', 'Suva', 'Apia', 'Port Vila', 'Nicosia', 'Ljubljana', 'Bratislava', 'Wellington', 'Canberra', 'Panama City', 'San José', 'Montevideo']);
for (const r of byPop) if (r.code === 'PPLC' && (r.population >= 300000 || SMALL_CAPITALS.has(r.name))) add(r);
stage = 'minor';
for (const r of byPop) if (r.code === 'PPLC' && r.population >= 50000) add(r);
// 2. Big cities, capped per country so China and India don't crowd out everywhere else.
for (const r of byPop) if (r.population >= BIG && (perCountry[nameFor(r.cc)] || 0) < CAP) add(r);
// 3. At least two cities for every country that has a city over 100k.
for (const r of byPop) if (r.population >= SMALL_COUNTRY_MIN && (perCountry[nameFor(r.cc)] || 0) < 2) add(r);
kept.sort((a, b) => b.population - a.population);
writeFileSync(out, '[\n' + kept.map((c) => '  ' + JSON.stringify(c).replace(/,"/g, ', "').replace(/":/g, '": ').replace(/^\{/, '{ ').replace(/\}$/, ' }')).join(',\n') + '\n]\n');
const counts = {}; kept.forEach((c) => (counts[c.country] = (counts[c.country] || 0) + 1));
console.log('total', kept.length, 'countries', Object.keys(counts).length, 'bytes', readFileSync(out).length);
console.log(Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10));
