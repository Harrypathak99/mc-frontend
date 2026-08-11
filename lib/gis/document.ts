/**
 * MapCanvas document model.
 *
 * A map project is a structured document with three clearly separated
 * concerns (per the product spec):
 *
 *   - `page`   — physical output page (size, orientation, dpi)
 *   - `map`    — the spatial view (center, zoom, bearing) + data layers
 *   - `layout` — cartographic layout elements (title, legend, north arrow…)
 *
 * These are deliberately NOT mixed. Layers live in `map.layers`; the
 * title/legend/etc. live in `layout.elements`.
 */

import type { FeatureCollection, GeoJsonProperties } from "geojson";

// --- Page -----------------------------------------------------------------

export const PAGE_SIZES = {
  A5: { width: 148, height: 210, label: "A5" },
  A4: { width: 210, height: 297, label: "A4" },
  A3: { width: 297, height: 420, label: "A3" },
  A2: { width: 420, height: 594, label: "A2" },
  A1: { width: 594, height: 841, label: "A1" },
} as const;

export type PageSizeId = keyof typeof PAGE_SIZES | "custom";

export type PageSettings = {
  size: PageSizeId;
  orientation: "portrait" | "landscape";
  width: number; // mm
  height: number; // mm
  unit: "mm";
  dpi: number; // export resolution
};

export function pageDimensions(page: PageSettings): {
  width: number;
  height: number;
} {
  if (page.size === "custom") {
    return {
      width: page.orientation === "landscape" ? Math.max(page.width, page.height) : Math.min(page.width, page.height),
      height: page.orientation === "landscape" ? Math.min(page.width, page.height) : Math.max(page.width, page.height),
    };
  }
  const base = PAGE_SIZES[page.size as Exclude<PageSizeId, "custom">];
  return page.orientation === "landscape"
    ? { width: base.height, height: base.width }
    : { width: base.width, height: base.height };
}

// --- Layers ---------------------------------------------------------------

export type GeometryKind = "point" | "line" | "polygon" | "mixed";

export type LayerLabels = {
  enabled: boolean;
  field: string | null;
  size: number; // px
  halo: number; // px
  placement: "point" | "line";
};

export type CategorizedClass = {
  value: string;
  color: string;
};

export type LayerStyle = {
  /** Primary symbol color — fill for polygons, line for lines, dot for points. */
  fillColor: string;
  fillOpacity: number; // 0..1
  /** Outline/stroke color. */
  strokeColor: string;
  strokeWidth: number; // px
};

export type MapLayer = {
  id: string;
  name: string;
  visible: boolean;
  geometryKind: GeometryKind;
  data: FeatureCollection;
  style: LayerStyle;
  labels: LayerLabels;
  /** Categorized (data-driven) styling — null means single-symbol. */
  categorized: {
    field: string | null;
    classes: CategorizedClass[];
  } | null;
};

// --- Layout elements ------------------------------------------------------

export type LayoutElementType =
  | "map-frame"
  | "title"
  | "subtitle"
  | "legend"
  | "north-arrow"
  | "scale-bar"
  | "grid"
  | "border"
  | "text"
  | "image";

export type LayoutElement = {
  id: string;
  type: LayoutElementType;
  visible: boolean;
  /** Position + size in millimetres, relative to the page top-left. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Type-specific configuration. */
  props: Record<string, unknown>;
};

// --- Metadata -------------------------------------------------------------

export type MapMetadata = {
  source?: string;
  preparedBy?: string;
  date?: string;
  crs?: string;
};

// --- Document -------------------------------------------------------------

export type MapDocument = {
  version: 1;
  name: string;
  page: PageSettings;
  map: {
    center: [number, number]; // [lng, lat]
    zoom: number;
    bearing: number;
  };
  layers: MapLayer[];
  layout: {
    elements: LayoutElement[];
  };
  metadata: MapMetadata;
};

// --- Attribute helpers ----------------------------------------------------

/** Distinct, non-empty property keys across a feature collection. */
export function attributeFields(fc: FeatureCollection): string[] {
  const fields = new Set<string>();
  for (const f of fc.features) {
    const props = f.properties ?? {};
    for (const [k, v] of Object.entries(props)) {
      if (v !== null && v !== undefined && typeof v !== "object") {
        fields.add(k);
      }
    }
  }
  return [...fields];
}

export function detectGeometryKind(fc: FeatureCollection): GeometryKind {
  const kinds = new Set<GeometryKind>();
  for (const f of fc.features) {
    if (!f.geometry) continue;
    switch (f.geometry.type) {
      case "Point":
      case "MultiPoint":
        kinds.add("point");
        break;
      case "LineString":
      case "MultiLineString":
        kinds.add("line");
        break;
      case "Polygon":
      case "MultiPolygon":
        kinds.add("polygon");
        break;
      default:
        kinds.add("mixed");
    }
  }
  if (kinds.size === 0) return "mixed";
  if (kinds.size === 1) return [...kinds][0];
  return "mixed";
}

export function featureCount(fc: FeatureCollection): number {
  return fc.features.length;
}

export function guessLabelField(
  fc: FeatureCollection,
  preferred: string[] = ["name", "Name", "label", "title", "NAME"]
): string | null {
  const fields = attributeFields(fc);
  for (const p of preferred) {
    if (fields.includes(p)) return p;
  }
  // Prefer a shortish string field that looks like a human label.
  const candidate = fields.find((f) =>
    /name|label|title|ward|road|dist|city|town/i.test(f)
  );
  return candidate ?? fields[0] ?? null;
}

export function propertiesToRecord(
  p: GeoJsonProperties
): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  if (!p) return out;
  for (const [k, v] of Object.entries(p)) {
    if (v === null || v === undefined) continue;
    if (typeof v === "object") continue;
    out[k] = v as string | number;
  }
  return out;
}
