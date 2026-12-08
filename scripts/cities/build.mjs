/**
 * Rebuilds src/data/cities.json: the original hand-picked list
 * (scripts/cities/curated.json, 242 cities) plus WELL_KNOWN below, with
 * coordinates and population from GeoNames.
 *
 *   curl -O https://download.geonames.org/export/dump/cities5000.zip && unzip cities5000.zip
 *   node scripts/cities/build.mjs <dir with cities5000.txt> scripts/cities/curated.json src/data/cities.json
 *
 * GeoNames is CC BY 4.0: keep the credit on /astrocartography.
 *
 * Every city here can be an automatic pick, so every city is one a client
 * would recognise: famous, or popular with travellers and people relocating.
 * A first pass (2026-12-08) added every city over 250k instead; test charts
 * then got picks like Tshikapa and Chattogram because they sat a few miles
 * closer to a line. Being 1 mile from a line instead of 20 changes little;
 * a city nobody has heard of changes a lot. Add cities by hand, here.
 */
import { readFileSync, writeFileSync } from 'fs';

// [name shown in reports, country as cities.json spells it, ISO code, GeoNames name if different]
const WELL_KNOWN = [
  // Europe
  ['Bordeaux', 'France', 'FR'], ['Toulouse', 'France', 'FR'], ['Strasbourg', 'France', 'FR'], ['Montpellier', 'France', 'FR'],
  ['Bologna', 'Italy', 'IT'], ['Turin', 'Italy', 'IT'], ['Verona', 'Italy', 'IT'], ['Palermo', 'Italy', 'IT'],
  ['Bilbao', 'Spain', 'ES'], ['San Sebastian', 'Spain', 'ES', 'San Sebastián'], ['Granada', 'Spain', 'ES'], ['Palma', 'Spain', 'ES'],
  ['Las Palmas', 'Spain', 'ES', 'Las Palmas de Gran Canaria'], ['Santa Cruz de Tenerife', 'Spain', 'ES'],
  ['Funchal', 'Portugal', 'PT'], ['Faro', 'Portugal', 'PT'],
  ['Valletta', 'Malta', 'MT'], ['Luxembourg', 'Luxembourg', 'LU'], ['Monaco', 'Monaco', 'MC'],
  ['Salzburg', 'Austria', 'AT'], ['Innsbruck', 'Austria', 'AT'], ['Basel', 'Switzerland', 'CH'], ['Lausanne', 'Switzerland', 'CH'], ['Bern', 'Switzerland', 'CH'],
  ['Stuttgart', 'Germany', 'DE'], ['Dusseldorf', 'Germany', 'DE', 'Düsseldorf'], ['Leipzig', 'Germany', 'DE'], ['Dresden', 'Germany', 'DE'],
  ['Utrecht', 'Netherlands', 'NL'], ['The Hague', 'Netherlands', 'NL'], ['Antwerp', 'Belgium', 'BE'], ['Ghent', 'Belgium', 'BE'], ['Bruges', 'Belgium', 'BE'],
  ['Bristol', 'United Kingdom', 'GB'], ['Brighton', 'United Kingdom', 'GB'], ['Liverpool', 'United Kingdom', 'GB'], ['Oxford', 'United Kingdom', 'GB'],
  ['Cambridge', 'United Kingdom', 'GB'], ['Bath', 'United Kingdom', 'GB'], ['Cardiff', 'United Kingdom', 'GB'], ['Belfast', 'United Kingdom', 'GB'],
  ['Cork', 'Ireland', 'IE'], ['Galway', 'Ireland', 'IE'],
  ['Reykjavik', 'Iceland', 'IS', 'Reykjavík'], ['Bergen', 'Norway', 'NO'], ['Aarhus', 'Denmark', 'DK'], ['Malmo', 'Sweden', 'SE', 'Malmö'],
  ['Gdansk', 'Poland', 'PL', 'Gdańsk'], ['Wroclaw', 'Poland', 'PL', 'Wrocław'],
  ['Split', 'Croatia', 'HR'], ['Dubrovnik', 'Croatia', 'HR'], ['Kotor', 'Montenegro', 'ME'], ['Sarajevo', 'Bosnia and Herzegovina', 'BA'],
  ['Nicosia', 'Cyprus', 'CY'], ['Limassol', 'Cyprus', 'CY'], ['Heraklion', 'Greece', 'GR'],
  // Asia
  ['Fukuoka', 'Japan', 'JP'], ['Nagoya', 'Japan', 'JP'], ['Yokohama', 'Japan', 'JP'], ['Naha', 'Japan', 'JP'],
  ['Jeju', 'South Korea', 'KR', 'Jeju City'], ['Kaohsiung', 'Taiwan', 'TW'], ['Tainan', 'Taiwan', 'TW'], ['Macau', 'Macao', 'MO', 'Macau'],
  ['Hangzhou', 'China', 'CN'], ["Xi'an", 'China', 'CN', 'Xi’an'],
  ['Chiang Mai', 'Thailand', 'TH'], ['Phuket', 'Thailand', 'TH'],
  ['Da Nang', 'Vietnam', 'VN', 'Da Nang'], ['Hoi An', 'Vietnam', 'VN', 'Hội An'], ['Siem Reap', 'Cambodia', 'KH'],
  ['Luang Prabang', 'Laos', 'LA'], ['Vientiane', 'Laos', 'LA'],
  ['Penang', 'Malaysia', 'MY', 'George Town'], ['Kuching', 'Malaysia', 'MY'], ['Kota Kinabalu', 'Malaysia', 'MY'],
  ['Yogyakarta', 'Indonesia', 'ID'], ['Ubud', 'Indonesia', 'ID'], ['Cebu', 'Philippines', 'PH', 'Cebu City'],
  ['Goa', 'India', 'IN', 'Panaji'], ['Pune', 'India', 'IN'], ['Udaipur', 'India', 'IN'], ['Varanasi', 'India', 'IN'], ['Rishikesh', 'India', 'IN'],
  ['Pokhara', 'Nepal', 'NP'], ['Male', 'Maldives', 'MV', 'Malé'], ['Galle', 'Sri Lanka', 'LK'],
  // Middle East and Africa
  ['Fes', 'Morocco', 'MA'], ['Tangier', 'Morocco', 'MA'], ['Essaouira', 'Morocco', 'MA'], ['Agadir', 'Morocco', 'MA'],
  ['Luxor', 'Egypt', 'EG'], ['Hurghada', 'Egypt', 'EG'],
  ['Arusha', 'Tanzania', 'TZ'], ['Port Louis', 'Mauritius', 'MU'], ['Victoria', 'Seychelles', 'SC'], ['Stellenbosch', 'South Africa', 'ZA'],
  // Americas
  ['Victoria', 'Canada', 'CA'], ['Savannah', 'United States', 'US'], ['Charleston', 'United States', 'US'], ['Asheville', 'United States', 'US'],
  ['Santa Fe', 'United States', 'US'], ['Boulder', 'United States', 'US'], ['Santa Barbara', 'United States', 'US'], ['Palm Springs', 'United States', 'US'],
  ['Key West', 'United States', 'US'], ['Oaxaca', 'Mexico', 'MX', 'Oaxaca'], ['Tulum', 'Mexico', 'MX'], ['Playa del Carmen', 'Mexico', 'MX'],
  ['Puerto Vallarta', 'Mexico', 'MX'], ['San Miguel de Allende', 'Mexico', 'MX'], ['Merida', 'Mexico', 'MX', 'Mérida'],
  ['Antigua', 'Guatemala', 'GT', 'Antigua Guatemala'], ['Havana', 'Cuba', 'CU'], ['Santo Domingo', 'Dominican Republic', 'DO'],
  ['Nassau', 'Bahamas', 'BS'], ['Bridgetown', 'Barbados', 'BB'], ['Montego Bay', 'Jamaica', 'JM'],
  ['Florianopolis', 'Brazil', 'BR', 'Florianópolis'], ['Mendoza', 'Argentina', 'AR'], ['Bariloche', 'Argentina', 'AR', 'San Carlos de Bariloche'],
  ['Arequipa', 'Peru', 'PE'], ['Cali', 'Colombia', 'CO'], ['Santa Marta', 'Colombia', 'CO'], ['Punta del Este', 'Uruguay', 'UY'],
  // Oceania
  ['Byron Bay', 'Australia', 'AU'], ['Cairns', 'Australia', 'AU'], ['Darwin', 'Australia', 'AU'], ['Queenstown', 'New Zealand', 'NZ'],
  ['Nadi', 'Fiji', 'FJ'], ['Papeete', 'French Polynesia', 'PF'],
];

const [dir, curatedPath, out] = process.argv.slice(2);
const curated = JSON.parse(readFileSync(curatedPath, 'utf8'));
const rows = readFileSync(`${dir}/cities5000.txt`, 'utf8').split('\n').filter(Boolean).map((l) => {
  const f = l.split('\t');
  return { name: f[1], ascii: f[2], alt: f[3].split(','), cc: f[8], lat: +f[4], lon: +f[5], population: +f[14], code: f[7] };
});
const missing = [];
const added = [];
for (const [name, country, cc, gn = name] of WELL_KNOWN) {
  if (curated.some((c) => c.name === name && c.country === country)) continue;
  const hits = rows.filter((r) => r.cc === cc && (r.name === gn || r.ascii === gn || r.alt.includes(gn))).sort((a, b) => b.population - a.population);
  if (!hits.length) { missing.push(`${name}, ${country}`); continue; }
  const r = hits[0];
  added.push({ name, country, lat: +r.lat.toFixed(4), lon: +r.lon.toFixed(4), population: r.population });
}
if (missing.length) { console.error('Not found in GeoNames:', missing.join('; ')); process.exit(1); }
const all = [...curated, ...added].sort((a, b) => b.population - a.population);
writeFileSync(out, '[\n' + all.map((c) => '  ' + JSON.stringify(c).replace(/,"/g, ', "').replace(/":/g, '": ').replace(/^\{/, '{ ').replace(/\}$/, ' }')).join(',\n') + '\n]\n');
console.log(`curated ${curated.length} + added ${added.length} = ${all.length}`);
for (const a of added) console.log(`  ${a.name}, ${a.country}  ${a.lat}, ${a.lon}  pop ${a.population}`);
