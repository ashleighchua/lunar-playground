/**
 * `fulfil audit`: independent check of the chart and every line distance the
 * report will quote. Deliberately does NOT import the report engine
 * (ephemeris.ts / houses.ts / lineCalculator.ts): it goes from astronomy-engine
 * primitives and textbook formulas, so an engine bug can't agree with itself.
 * Three real engine bugs (DC placement, antimeridian phantom, J2000-vs-of-date
 * RA) were found by exactly this kind of hand check.
 *
 * Timezone: geo-tz (shared with the engine) only names the zone; the UTC
 * conversion is done here with Intl, and the offset is printed so a human can
 * eyeball DST (e.g. Montreal 15 Mar 1975 was EST, UTC-5).
 */
import * as A from 'astronomy-engine';
import { find as findTz } from 'geo-tz';
import type { FulfilOrder, Place } from './order';
import type { Analysis } from './analyze';
import { SIGNS } from './analyze';

const R2D = 180 / Math.PI, D2R = Math.PI / 180;
const n360 = (x: number) => ((x % 360) + 360) % 360;
const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'] as const;

function tzOffsetMinutes(utcMs: number, tz: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(utcMs)).filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)])
  );
  return (Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - utcMs) / 60000;
}

export function birthUtc(order: FulfilOrder): { utc: Date; tz: string; offsetMinutes: number } {
  const tz = findTz(order.birth.lat, order.birth.lon)[0];
  const [y, m, d] = order.birth.date.split('-').map(Number);
  const [hh, mm] = order.birth.time.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let off = tzOffsetMinutes(wall, tz);
  off = tzOffsetMinutes(wall - off * 60000, tz); // second pass settles DST boundaries
  return { utc: new Date(wall - off * 60000), tz, offsetMinutes: off };
}

export interface AuditResult { lines: string[]; failures: string[] }

export function audit(order: FulfilOrder, analysis: Analysis, places: Place[]): AuditResult {
  const out: string[] = [];
  const failures: string[] = [];
  const { utc, tz, offsetMinutes } = birthUtc(order);
  const sign = offsetMinutes >= 0 ? '+' : '-';
  out.push(`Birth instant: ${utc.toISOString()} (${tz}, UTC${sign}${Math.abs(offsetMinutes) / 60}). Check DST by eye.`);
  if (tz !== analysis.timezone) failures.push(`timezone mismatch: engine ${analysis.timezone}, audit ${tz}`);

  const t = A.MakeTime(utc);
  const eps = 23.4392911 - 0.0130042 * (t.tt / 36525);
  const gast = A.SiderealTime(t) * 15;
  const pos: Record<string, { lon: number; ra: number; dec: number }> = {};
  for (const b of BODIES) {
    // Of-date equator (not J2000): the engine once used J2000 and lines were off by ~50 miles.
    const eq = A.EquatorFromVector(A.RotateVector(A.Rotation_EQJ_EQD(t), A.GeoVector(b as A.Body, t, true)));
    const ra = eq.ra * 15, dec = eq.dec;
    const lon = n360(Math.atan2(Math.sin(ra * D2R) * Math.cos(eps * D2R) + Math.tan(dec * D2R) * Math.sin(eps * D2R), Math.cos(ra * D2R)) * R2D);
    pos[b] = { lon, ra, dec };
    const engine = analysis.chart.find((p) => p.planet === b);
    const s = SIGNS[Math.floor(lon / 30)];
    const deg = Math.floor(lon % 30);
    if (engine && (engine.sign !== s || Math.abs(engine.degree - deg) > 1)) failures.push(`${b}: engine ${engine.sign} ${engine.degree}, audit ${s} ${deg}`);
  }

  const ascSign = (lat: number, lonE: number) => {
    const ramc = n360(gast + lonE);
    const asc = n360(Math.atan2(Math.cos(ramc * D2R), -(Math.sin(ramc * D2R) * Math.cos(eps * D2R) + Math.tan(lat * D2R) * Math.sin(eps * D2R))) * R2D);
    return { sign: SIGNS[Math.floor(asc / 30)], deg: asc % 30 };
  };
  const natalAsc = ascSign(order.birth.lat, order.birth.lon);
  if (natalAsc.sign !== analysis.rising.sign) failures.push(`rising: engine ${analysis.rising.sign}, audit ${natalAsc.sign}`);
  out.push(`Rising: ${natalAsc.sign} ${natalAsc.deg.toFixed(1)}° (engine ${analysis.rising.sign} ${analysis.rising.degree}°)`);

  const linePts = (b: string, ang: string) => {
    const { ra, dec } = pos[b];
    const pts: [number, number][] = [];
    for (let lat = -75; lat <= 75; lat += 0.05) {
      let L: number;
      if (ang === 'MC') L = ra - gast;
      else if (ang === 'IC') L = ra + 180 - gast;
      else {
        const c = -Math.tan(lat * D2R) * Math.tan(dec * D2R);
        if (Math.abs(c) > 1) continue;
        const H = Math.acos(c) * R2D;
        L = ang === 'AC' ? ra - H - gast : ra + H - gast;
      }
      pts.push([lat, ((n360(L) + 180) % 360) - 180]);
    }
    return pts;
  };
  const gc = (a: number, b: number, c: number, d: number) => {
    const p1 = a * D2R, p2 = c * D2R, dl = (d - b) * D2R;
    return 3958.8 * Math.acos(Math.min(1, Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(dl)));
  };
  const cache = new Map<string, [number, number][]>();
  const dist = (b: string, ang: string, la: number, lo: number) => {
    const k = `${b}${ang}`;
    if (!cache.has(k)) cache.set(k, linePts(b, ang));
    return Math.min(...cache.get(k)!.map(([a, c]) => gc(la, lo, a, c)));
  };

  let worst = 0, checked = 0;
  for (const city of analysis.cities) {
    const place = places.find((p) => p.name === city.name) ?? city;
    const a = ascSign(place.lat, place.lon);
    if (a.sign !== city.rising) failures.push(`${city.name} rising: engine ${city.rising}, audit ${a.sign}`);
    for (const l of city.lines) {
      const d = dist(l.planet, l.angle, place.lat, place.lon);
      const diff = Math.abs(d - l.miles);
      worst = Math.max(worst, diff);
      checked++;
      if (diff > Math.max(10, 0.08 * l.miles)) failures.push(`${city.name} ${l.planet} ${l.angle}: engine ${l.miles} mi, audit ${Math.round(d)} mi`);
    }
  }
  out.push(`Checked ${checked} city line distances and ${analysis.cities.length} relocated rising signs; worst distance difference ${worst.toFixed(1)} mi.`);
  return { lines: out, failures };
}
