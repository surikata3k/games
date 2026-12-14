import {
  geoArea,
  geoAzimuthalEqualArea,
  geoCentroid,
  geoCircle,
  geoDistance,
  geoGraticule10,
  geoOrthographic,
  geoPath,
  type GeoPermissibleObjects,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldUrl from 'world-atlas/countries-50m.json?url';
import { capitalCoords } from './data/capitalCoords';
import { mapIds } from './data/mapIds';

type World = FeatureCollection<Geometry, { name: string }>;

const EARTH_KM = 6371;
const NEAR_KM = 2500; // islands/exclaves further than this from the mainland are left out of the zoomed view

/** World map (Natural Earth via world-atlas), downloaded once and only when a map is first shown. */
let worldPromise: Promise<World> | null = null;
function loadWorld(): Promise<World> {
  worldPromise ??= fetch(worldUrl)
    .then((r) => r.json() as Promise<Topology<{ countries: GeometryCollection<{ name: string }> }>>)
    .then((tj) => feature(tj, tj.objects.countries) as World);
  return worldPromise;
}

/** The part of a country to zoom on: its largest landmass plus anything close to it or to the capital. */
function mainland(f: Feature<Geometry>, capital: [number, number]): Geometry {
  if (f.geometry.type !== 'MultiPolygon') return f.geometry;
  const polys = (f.geometry as MultiPolygon).coordinates.map((coordinates): Polygon => ({ type: 'Polygon', coordinates }));
  const largest = polys.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
  const anchor = geoCentroid(largest);
  const keep = polys.filter((p) => {
    const c = geoCentroid(p);
    return Math.min(geoDistance(c, anchor), geoDistance(c, capital)) * EARTH_KM < NEAR_KM;
  });
  return { type: 'MultiPolygon', coordinates: keep.map((p) => p.coordinates) };
}

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** A <path>, or nothing when the shape is entirely outside the view. */
const pathEl = (cls: string, d: string | null): string => (d ? `<path class="${cls}" d="${d}"/>` : '');

const svg = (w: number, h: number, body: string, label: string): string =>
  `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;

function drawMaps(world: World, code: string, rawCapital: string, rawCountry: string): string {
  const capitalName = esc(rawCapital);
  const countryName = esc(rawCountry);
  const [lat, lon] = capitalCoords[code];
  const capital: [number, number] = [lon, lat];
  const target = world.features.find((f) => f.id === mapIds[code]);
  const others = world.features.filter((f) => f !== target);

  /* ---- Globe: where in the world ---- */
  const G = 200;
  const globe = geoOrthographic()
    .rotate([-lon, -lat])
    .fitExtent(
      [
        [4, 4],
        [G - 4, G - 4],
      ],
      { type: 'Sphere' },
    );
  const gp = geoPath(globe);
  const [gx, gy] = globe(capital) ?? [G / 2, G / 2];
  const small = !target || gp.area(target) < 60;
  const globeSvg = svg(
    G,
    G,
    `${pathEl('map-ocean', gp({ type: 'Sphere' }))}
     ${pathEl('map-grid', gp(geoGraticule10()))}
     ${pathEl('map-land', gp({ type: 'FeatureCollection', features: others }))}
     ${target ? pathEl('map-target', gp(target)) : ''}
     ${small ? `<circle class="map-ring" cx="${gx}" cy="${gy}" r="9"/>` : ''}
     <circle class="map-capital" cx="${gx}" cy="${gy}" r="3.5"/>`,
    `${countryName} on the globe`,
  );

  /* ---- Zoomed map: shape of the country and its capital ---- */
  const W = 320;
  const H = 200;
  const shape = target ? mainland(target, capital) : null;
  // Always include a small circle around the capital, so tiny countries still show their surroundings.
  const context = geoCircle().center(capital).radius(1.2)();
  const fitObj: GeoPermissibleObjects = {
    type: 'GeometryCollection',
    geometries: shape ? [shape, context] : [context],
  };
  const center = geoCentroid(fitObj);
  const zoom = geoAzimuthalEqualArea()
    .rotate([-center[0], -center[1]])
    .clipAngle(90)
    .fitExtent(
      [
        [18, 18],
        [W - 18, H - 18],
      ],
      fitObj,
    );
  zoom.clipExtent([
    [0, 0],
    [W, H],
  ]);
  const zp = geoPath(zoom);
  const [zx, zy] = zoom(capital) ?? [W / 2, H / 2];
  const tiny = !target || zp.area(target) < 150;
  const left = zx > W * 0.62;
  const zoomSvg = svg(
    W,
    H,
    `<rect class="map-ocean" width="${W}" height="${H}"/>
     ${pathEl('map-grid', zp(geoGraticule10()))}
     ${pathEl('map-land', zp({ type: 'FeatureCollection', features: others }))}
     ${target ? pathEl('map-target', zp(target)) : ''}
     ${tiny ? `<circle class="map-ring" cx="${zx}" cy="${zy}" r="12"/>` : ''}
     <circle class="map-capital" cx="${zx}" cy="${zy}" r="4.5"/>
     <text class="map-label" x="${zx + (left ? -9 : 9)}" y="${zy + 4}" text-anchor="${left ? 'end' : 'start'}">${capitalName}</text>`,
    `Map of ${countryName} with its capital ${capitalName}`,
  );

  return `
    <figure class="fl-map fl-map-globe">${globeSvg}<figcaption>Location in the world</figcaption></figure>
    <figure class="fl-map fl-map-zoom">${zoomSvg}<figcaption><span class="map-key"></span> Capital: ${capitalName}</figcaption></figure>`;
}

/** Fill every `.fl-maps` placeholder inside `scope` with the globe and zoomed map. */
export function mountMaps(scope: ParentNode): void {
  scope.querySelectorAll<HTMLElement>('.fl-maps:not([data-ready])').forEach((el) => {
    el.dataset.ready = '1';
    el.innerHTML = '<p class="fl-map-loading">Loading map…</p>';
    loadWorld()
      .then((world) => {
        el.innerHTML = drawMaps(world, el.dataset.code!, el.dataset.capital!, el.dataset.name!);
      })
      .catch(() => {
        el.innerHTML = '<p class="fl-map-loading">The map could not be loaded.</p>';
      });
  });
}
