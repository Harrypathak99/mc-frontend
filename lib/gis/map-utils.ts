/**
 * Geometry utilities: bounding boxes, extents, zoom fitting.
 * Pure functions — no DOM/map dependency so they work in any context.
 */

import type { FeatureCollection } from "geojson";

export type BBox = [number, number, number, number]; // [west, south, east, north]

/** Computes the WGS84 bounding box of a feature collection. */
export function computeBBox(fc: FeatureCollection): BBox | null {
  let west = Infinity,
    south = Infinity,
    east = -Infinity,
    north = -Infinity;
  let found = false;

  const visit = (coords: number[][]) => {
    for (const c of coords) {
      if (c.length < 2) continue;
      const [lng, lat] = c;
      if (Number.isNaN(lng) || Number.isNaN(lat)) continue;
      found = true;
      if (lng < west) west = lng;
      if (lng > east) east = lng;
      if (lat < south) south = lat;
      if (lat > north) north = lat;
    }
  };

  const walk = (geo: { type: string; coordinates: unknown } | null) => {
    if (!geo) return;
    switch (geo.type) {
      case "Point":
        visit([geo.coordinates as number[]]);
        break;
      case "MultiPoint":
        visit(geo.coordinates as number[][]);
        break;
      case "LineString":
        visit(geo.coordinates as number[][]);
        break;
      case "MultiLineString":
        for (const line of geo.coordinates as number[][][]) visit(line);
        break;
      case "Polygon":
        for (const ring of geo.coordinates as number[][][]) visit(ring);
        break;
      case "MultiPolygon":
        for (const poly of geo.coordinates as number[][][][])
          for (const ring of poly) visit(ring);
        break;
      case "GeometryCollection": {
        const g = geo as unknown as {
          geometries: { type: string; coordinates: unknown }[];
        };
        for (const sub of g.geometries) walk(sub);
        break;
      }
    }
  };

  for (const f of fc.features) walk(f.geometry as never);
  if (!found) return null;

  return [west, south, east, north];
}

/** Merges multiple bounding boxes into one (skips nulls). */
export function combineBBoxes(bboxes: (BBox | null)[]): BBox | null {
  let result: BBox | null = null;
  for (const b of bboxes) {
    if (!b) continue;
    if (!result) {
      result = [...b] as BBox;
    } else {
      result[0] = Math.min(result[0], b[0]);
      result[1] = Math.min(result[1], b[1]);
      result[2] = Math.max(result[2], b[2]);
      result[3] = Math.max(result[3], b[3]);
    }
  }
  return result;
}

/** Returns the map center + zoom for a bbox to fit inside a pixel viewport. */
export function fitBBox(
  bbox: BBox,
  viewportWidth: number,
  viewportHeight: number,
  padding = 40
): { center: [number, number]; zoom: number } {
  const [west, south, east, north] = bbox;
  const center: [number, number] = [(west + east) / 2, (south + north) / 2];

  const lngSpan = Math.abs(east - west) || 0.0001;
  const latSpan = Math.abs(north - south) || 0.0001;

  const worldLng = 256 * Math.pow(2, 0);
  const worldLat = 256 * Math.pow(2, 0);

  const zoomX = Math.log2((worldLng * 360) / (lngSpan * (viewportWidth - padding * 2)));
  const zoomY = Math.log2((worldLat * 170.1022 * 2) / (latSpan * (viewportHeight - padding * 2)));

  const zoom = Math.min(zoomX, zoomY);
  return { center, zoom: Math.max(0, Math.min(zoom, 20)) };
}

/** Rough pixels-per-mm for a given DPI. */
export function pxPerMm(dpi: number): number {
  return dpi / 25.4;
}

export function mmToPx(mm: number, dpi: number): number {
  return (mm / 25.4) * dpi;
}

export function pxToMm(px: number, dpi: number): number {
  return (px / dpi) * 25.4;
}

/** Distance in metres between two WGS84 points (haversine). */
export function haversine(
  [lng1, lat1]: [number, number],
  [lng2, lat2]: [number, number]
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Approximate ground resolution (m/px) at a given latitude + zoom (tile z). */
export function groundResolution(lat: number, zoom: number): number {
  const circumference = 40075016.686; // WGS84 equator, metres
  return (circumference * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom + 8);
}

export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  if (m < 100_000) return `${(m / 1000).toFixed(1)} km`;
  return `${Math.round(m / 1000)} km`;
}
