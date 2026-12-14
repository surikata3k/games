import fs from 'fs';
import { geoContains, geoDistance } from 'd3-geo';
import { feature } from 'topojson-client';
// Checks that every capital lies inside its country on the map, and regenerates mapIds.ts.
// Usage: node scripts/check-geo.mjs
const root = process.argv[2] ?? process.cwd();
const tj = JSON.parse(fs.readFileSync(root + '/node_modules/world-atlas/countries-50m.json'));
const fc = feature(tj, tj.objects.countries);
const wc = JSON.parse(fs.readFileSync(root + '/node_modules/world-countries/countries.json'));
const src = fs.readFileSync(root + '/src/games/flags/data/capitalCoords.ts', 'utf8');
const coords = {};
for (const m of src.matchAll(/(\w{2}): \[(-?[\d.]+), (-?[\d.]+)\]/g)) coords[m[1]] = [+m[2], +m[3]];
console.log('coords', Object.keys(coords).length);
const ids = {};
const bad = [];
for (const [code, [lat, lon]] of Object.entries(coords)) {
  const w = wc.find((c) => c.cca2.toLowerCase() === code);
  ids[code] = w.ccn3;
  const f = fc.features.find((x) => x.id === w.ccn3);
  if (!f) { bad.push(code + ' (no polygon)'); continue; }
  if (!geoContains(f, [lon, lat])) {
    // distance to nearest vertex, km
    let min = Infinity;
    const walk = (a) => (typeof a[0] === 'number' ? (min = Math.min(min, geoDistance(a, [lon, lat]) * 6371)) : a.forEach(walk));
    walk(f.geometry.coordinates);
    bad.push(`${code} outside, nearest border point ${min.toFixed(0)} km`);
  }
}
console.log(bad.join('\n'));
fs.writeFileSync(root + '/src/games/flags/data/mapIds.ts',
  '/** ISO 3166-1 numeric codes, used as feature ids in the world-atlas map. */\nexport const mapIds: Record<string, string> = ' +
  JSON.stringify(ids).replace(/"(\w\w)":/g, '$1: ').replace(/,/g, ', ').replace(/"/g, "'") + ';\n');
