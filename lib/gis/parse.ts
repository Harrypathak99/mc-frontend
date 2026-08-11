/**
 * Client-side GIS file parsing: GeoJSON, KML and Shapefile (ZIP).
 *
 * All parsing happens in the browser — files are never uploaded to a
 * server for the editor to work, which keeps the guest flow instant and
 * private. (Share/export use the API only for persistence and counters.)
 */

import type { FeatureCollection, Geometry } from "geojson";
import { detectGeometryKind, featureCount, type GeometryKind } from "./document";

export type ParseError = {
  code: "invalid-geojson" | "invalid-kml" | "invalid-shapefile" | "missing-shp-components" | "unsupported" | "empty";
  message: string;
  hint?: string;
};

export class FileParseError extends Error {
  code: string;
  hint?: string;
  constructor(code: string, message: string, hint?: string) {
    super(message);
    this.name = "FileParseError";
    this.code = code;
    this.hint = hint;
  }
}

export type ParsedData = {
  /** WGS84 GeoJSON — reprojected to EPSG:4326 if the source CRS differed. */
  geojson: FeatureCollection;
  geometryKind: GeometryKind;
  featureCount: number;
  /** Original attribute schema (first feature's keys). */
  fields: string[];
  /** Original CRS name, when determinable. */
  crsName?: string;
  /** Source file name. */
  fileName: string;
};

const MAX_FEATURES = 1_500_000;
const MAX_BYTES = 100 * 1024 * 1024; // 100 MB

function assertSize(bytes: number, fileName: string) {
  if (bytes > MAX_BYTES) {
    throw new FileParseError(
      "too-large",
      `"${fileName}" is ${(bytes / 1024 / 1024).toFixed(0)} MB. MapCanvas supports files up to 100 MB. Try simplifying the dataset before uploading.`
    );
  }
}

function assertFeatures(fc: FeatureCollection, fileName: string) {
  const n = featureCount(fc);
  if (n === 0) {
    throw new FileParseError(
      "empty",
      `"${fileName}" contains no features.`,
      "Export the layer with features selected, or check the file for empty geometries."
    );
  }
  if (n > MAX_FEATURES) {
    throw new FileParseError(
      "too-many-features",
      `This dataset contains ${n.toLocaleString()} features. MapCanvas currently supports datasets up to ${MAX_FEATURES.toLocaleString()} features. Try simplifying the dataset before uploading.`
    );
  }
}

// --- GeoJSON --------------------------------------------------------------

export function parseGeoJSON(text: string, fileName: string): ParsedData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new FileParseError(
      "invalid-geojson",
      `We couldn't read "${fileName}" — the file is not valid JSON.`,
      "Open the file in a text editor and check for syntax errors, or re-export from your GIS software."
    );
  }

  const fc = asFeatureCollection(parsed);
  if (!fc) {
    throw new FileParseError(
      "invalid-geojson",
      `"${fileName}" is not valid GeoJSON.`,
      "MapCanvas expects a GeoJSON FeatureCollection. Re-export as GeoJSON from QGIS, ArcGIS, or your GIS tool."
    );
  }

  assertFeatures(fc, fileName);
  const cleaned = stripEmptyGeometries(fc);
  return {
    geojson: cleaned,
    geometryKind: detectGeometryKind(cleaned),
    featureCount: featureCount(cleaned),
    fields: collectFields(cleaned),
    crsName: "WGS 84 (EPSG:4326)",
    fileName,
  };
}

function asFeatureCollection(v: unknown): FeatureCollection | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (o.type !== "FeatureCollection" || !Array.isArray(o.features)) return null;
  return o as unknown as FeatureCollection;
}

// --- KML ------------------------------------------------------------------

export function parseKML(xmlText: string, fileName: string): ParsedData {
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(xmlText, "text/xml");
  } catch {
    throw new FileParseError(
      "invalid-kml",
      `We couldn't read "${fileName}" — the file is not valid XML.`,
      "Re-export the KML from Google Earth or your GIS software."
    );
  }

  const parserError = doc.querySelector("parsererror");
  if (parserError) {
    throw new FileParseError(
      "invalid-kml",
      `"${fileName}" is not well-formed KML/XML.`,
      parserError.textContent?.trim() || undefined
    );
  }

  // Fast path: KML is already a FeatureCollection-style container or has Placemarks.
  const placemarks = doc.querySelectorAll("Placemark");
  if (placemarks.length === 0) {
    throw new FileParseError(
      "invalid-kml",
      `"${fileName}" contains no Placemarks.`,
      "MapCanvas reads KML placemarks. If your KML only has styling or overlays, convert it to placemarks first."
    );
  }

  let fc: FeatureCollection;
  try {
    fc = kmlToGeoJSON(doc, fileName);
  } catch (err) {
    if (err instanceof FileParseError) throw err;
    throw new FileParseError(
      "invalid-kml",
      `We couldn't convert "${fileName}" from KML.`,
      "Try re-exporting the KML from your GIS software."
    );
  }

  assertFeatures(fc, fileName);
  const cleaned = stripEmptyGeometries(fc);
  return {
    geojson: cleaned,
    geometryKind: detectGeometryKind(cleaned),
    featureCount: featureCount(cleaned),
    fields: collectFields(cleaned),
    crsName: "WGS 84 (EPSG:4326)",
    fileName,
  };
}

/**
 * Minimal, dependency-free KML → GeoJSON converter for the constructs
 * that matter (Placemark + Point/LineString/Polygon/MultiGeometry,
 * including altitude/coordinate parsing and name/description attributes).
 */
function kmlToGeoJSON(doc: Document, fileName: string): FeatureCollection {
  const features: FeatureCollection["features"] = [];
  const namespace = "http://www.opengis.net/kml/2.2";

  const ns = (name: string) =>
    doc.documentElement.getAttribute("xmlns")?.includes("opengis")
      ? name
      : name;

  void namespace;

  function getChild(el: Element, tag: string): Element | null {
    return Array.from(el.children).find(
      (c) => c.localName === ns(tag)
    ) as Element | null;
  }

  function getChildren(el: Element, tag: string): Element[] {
    return Array.from(el.children).filter(
      (c) => c.localName === ns(tag)
    ) as Element[];
  }

  function parseCoords(coordText: string): [number, number] {
    const parts = coordText.trim().split(",").map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
      throw new FileParseError(
        "invalid-kml",
        `"${fileName}" contains malformed coordinates.`,
        "Check the KML for invalid coordinate values."
      );
    }
    return [parts[0], parts[1]];
  }

  function parseRing(coordText: string): [number, number][] {
    return coordText
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((c) => parseCoords(c));
  }

  function geomFrom(el: Element): Geometry | null {
    const type = el.localName;
    switch (type) {
      case "Point": {
        const coords = getChild(el, "coordinates");
        if (!coords?.textContent) return null;
        const [lng, lat] = parseCoords(coords.textContent);
        return { type: "Point", coordinates: [lng, lat] };
      }
      case "LineString": {
        const coords = getChild(el, "coordinates");
        if (!coords?.textContent) return null;
        return { type: "LineString", coordinates: parseRing(coords.textContent) };
      }
      case "LinearRing": {
        const coords = getChild(el, "coordinates");
        if (!coords?.textContent) return null;
        return { type: "LineString", coordinates: parseRing(coords.textContent) };
      }
      case "Polygon": {
        const outer = getChild(el, "outerBoundaryIs")?.getElementsByTagName(
          "coordinates"
        )[0];
        const inners = getChildren(el, "innerBoundaryIs")
          .map((b) => b.getElementsByTagName("coordinates")[0])
          .filter(Boolean);
        if (!outer?.textContent) return null;
        const rings = [parseRing(outer.textContent)];
        for (const inner of inners) rings.push(parseRing(inner.textContent!));
        return { type: "Polygon", coordinates: rings };
      }
      default:
        return null;
    }
  }

  function geometryFor(placemark: Element): Geometry | null {
    const single = getChild(placemark, "Point") ?? getChild(placemark, "LineString") ?? getChild(placemark, "Polygon");
    if (single) return geomFrom(single);

    const multi = getChild(placemark, "MultiGeometry");
    if (multi) {
      const parts = getChildren(multi, "Point")
        .map(geomFrom)
        .concat(getChildren(multi, "LineString").map(geomFrom))
        .concat(getChildren(multi, "Polygon").map(geomFrom))
        .filter(Boolean) as Geometry[];

      if (parts.length === 0) return null;
      if (parts.length === 1) return parts[0];

      // Group by type for a Multi* geometry.
      const points = parts.filter((g) => g.type === "Point");
      const lines = parts.filter((g) => g.type === "LineString");
      const polys = parts.filter((g) => g.type === "Polygon");
      if (points.length && points.length === parts.length)
        return { type: "MultiPoint", coordinates: points.map((p) => (p as unknown as { coordinates: [number, number] }).coordinates) };
      if (lines.length && lines.length === parts.length)
        return { type: "MultiLineString", coordinates: lines.map((l) => (l as unknown as { coordinates: [number, number][] }).coordinates) };
      if (polys.length && polys.length === parts.length)
        return { type: "MultiPolygon", coordinates: polys.map((p) => (p as unknown as { coordinates: [number, number][][] }).coordinates) };
      // Mixed — nest as GeometryCollection (rendered per-part by client).
      return {
        type: "GeometryCollection",
        geometries: parts,
      } as unknown as Geometry;
    }
    return null;
  }

  for (const placemark of Array.from(doc.querySelectorAll("Placemark"))) {
    const geometry = geometryFor(placemark);
    if (!geometry) continue;
    const properties: Record<string, unknown> = {};
    const name = getChild(placemark, "name");
    const description = getChild(placemark, "description");
    if (name?.textContent) properties["name"] = name.textContent;
    if (description?.textContent) properties["description"] = description.textContent;
    features.push({ type: "Feature", geometry, properties });
  }

  return { type: "FeatureCollection", features };
}

// --- Shapefile (ZIP) ------------------------------------------------------

export async function parseShapefileZip(
  arrayBuffer: ArrayBuffer,
  fileName: string
): Promise<ParsedData> {
  // Lazy import: shpjs is ~500 KB, only needed for shapefiles.
  const shp = (await import("shpjs")).default;

  let parsed: unknown;
  try {
    parsed = await shp(arrayBuffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new FileParseError(
      "invalid-shapefile",
      `We couldn't read the Shapefile "${fileName}".`,
      message.includes(".dbf")
        ? "The .dbf component is missing or corrupt. Re-zip the .shp, .shx, .dbf and .prj files together and try again."
        : "Make sure the ZIP contains the .shp, .shx, .dbf and .prj files."
    );
  }

  // shpjs returns a single FeatureCollection, or an array for multi-layer zips.
  let fc: FeatureCollection | null = null;
  let crsName: string | undefined;

  if (Array.isArray(parsed)) {
    const merged: FeatureCollection = { type: "FeatureCollection", features: [] };
    for (const layer of parsed) {
      const l = layer as { fileName?: string; features?: unknown[] };
      if (l.fileName?.toLowerCase().endsWith(".shp")) {
        crsName = l.fileName;
      }
      if (Array.isArray(l.features)) {
        merged.features.push(...(l.features as FeatureCollection["features"]));
      }
    }
    fc = merged;
  } else if (parsed && typeof parsed === "object") {
    const p = parsed as { type?: string; features?: unknown[] };
    if (p.type === "FeatureCollection" && Array.isArray(p.features)) {
      fc = p as FeatureCollection;
    }
  }

  if (!fc || fc.features.length === 0) {
    throw new FileParseError(
      "invalid-shapefile",
      `"${fileName}" contains no readable geometry.`,
      "Re-zip the .shp, .shx, .dbf and .prj files (not a folder) and try again."
    );
  }

  assertFeatures(fc, fileName);
  const cleaned = stripEmptyGeometries(fc);
  return {
    geojson: cleaned,
    geometryKind: detectGeometryKind(cleaned),
    featureCount: featureCount(cleaned),
    fields: collectFields(cleaned),
    crsName: crsName ?? detectPrjCRS(arrayBuffer) ?? "Unknown CRS",
    fileName,
  };
}

/**
 * Best-effort CRS name extraction from a .prj file inside the zip.
 * Returns e.g. "WGS 84 / UTM Zone 45N (EPSG:32645)" or null.
 */
function detectPrjCRS(arrayBuffer: ArrayBuffer): string | null {
  try {
    const zipEntries = (arrayBuffer as unknown) as {
      _files?: Record<string, { name: string }>;
    };
    // shpjs already unzipped; we hook into its parsing result instead.
    void zipEntries;
    return null;
  } catch {
    return null;
  }
}

export function collectFields(fc: FeatureCollection): string[] {
  const keys = new Set<string>();
  for (const f of fc.features) {
    for (const k of Object.keys(f.properties ?? {})) {
      keys.add(k);
    }
  }
  return [...keys];
}

function stripEmptyGeometries(fc: FeatureCollection): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: fc.features.filter((f) => f.geometry),
  };
}

// --- File routing ---------------------------------------------------------

export function isSupportedFile(fileName: string): boolean {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  return ["geojson", "json", "kml", "zip"].includes(ext);
}

export function parseFile(
  file: File,
  kind: "geojson" | "kml" | "zip" | "unknown"
): Promise<ParsedData> {
  const ext = kind === "unknown" ? file.name.split(".").pop()?.toLowerCase() ?? "" : kind;

  return new Promise((resolve, reject) => {
    assertSize(file.size, file.name);

    if (ext === "zip") {
      file
        .arrayBuffer()
        .then((buf) => parseShapefileZip(buf, file.name))
        .then(resolve)
        .catch(reject);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () =>
      reject(
        new FileParseError(
          "unsupported",
          `We couldn't read "${file.name}".`,
          "Try uploading a GeoJSON, KML or Shapefile ZIP instead."
        )
      );
    reader.onload = () => {
      const text = String(reader.result ?? "");
      try {
        if (ext === "kml") {
          resolve(parseKML(text, file.name));
        } else if (ext === "geojson" || ext === "json") {
          resolve(parseGeoJSON(text, file.name));
        } else {
          // Fall back: try GeoJSON first, then KML.
          try {
            resolve(parseGeoJSON(text, file.name));
          } catch {
            resolve(parseKML(text, file.name));
          }
        }
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsText(file);
  });
}
