/**
 * Builds a MapLibre GL style from the document's layers.
 * Each MapLayer becomes a geojson source + one or more style layers
 * (symbol + outline). Layer order in the document = render order.
 */

import type { MapLayer } from "@/lib/gis/document";

export type BuiltLayer = {
  sourceId: string;
  /** MapLibre layer ids in render order. */
  layerIds: string[];
};

const BASEMAP_STYLE = {
  version: 8,
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#e4ecf3" },
    },
    {
      id: "osm",
      type: "raster",
      source: "osm",
      paint: { "raster-opacity": 0.85 },
    },
  ],
} as const;

export function buildBasemapStyle() {
  return JSON.parse(JSON.stringify(BASEMAP_STYLE));
}

function hexToRgba(hex: string, alpha: number): string {
  const m = hex.replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return hex;
  const int = parseInt(full, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type LayerSpec = {
  id: string;
  type: string;
  source: string;
  filter?: unknown[];
  layout?: Record<string, unknown>;
  paint: Record<string, unknown>;
};

/**
 * Emits render layers for every geometry type, each filtered to its own
 * feature kind. This makes rendering robust for any GeoJSON — point, line,
 * polygon or mixed — regardless of the detected `geometryKind`. Multi*
 * geometries match their `$type` automatically in MapLibre.
 */
function symbolLayerFor(
  layer: MapLayer,
  sourceId: string,
  baseId: string
): LayerSpec[] {
  const color = layer.style.fillColor;
  return [
    {
      id: `${baseId}-pt`,
      type: "circle",
      source: sourceId,
      filter: ["==", "$type", "Point"],
      paint: {
        "circle-color": color,
        "circle-radius": 4,
        "circle-opacity": layer.style.fillOpacity,
        "circle-stroke-color": layer.style.strokeColor,
        "circle-stroke-width": layer.style.strokeWidth,
      },
    },
    {
      id: `${baseId}-ln`,
      type: "line",
      source: sourceId,
      filter: ["==", "$type", "LineString"],
      paint: {
        "line-color": color,
        "line-width": layer.style.strokeWidth,
        "line-opacity": layer.style.fillOpacity,
      },
    },
    {
      id: `${baseId}-fill`,
      type: "fill",
      source: sourceId,
      filter: ["==", "$type", "Polygon"],
      paint: {
        "fill-color": color,
        "fill-opacity": layer.style.fillOpacity,
      },
    },
    {
      id: `${baseId}-line`,
      type: "line",
      source: sourceId,
      filter: ["==", "$type", "Polygon"],
      paint: {
        "line-color": layer.style.strokeColor,
        "line-width": layer.style.strokeWidth,
        "line-opacity": 1,
      },
    },
  ];
}

function labelLayerFor(
  layer: MapLayer,
  sourceId: string,
  baseId: string
): LayerSpec[] {
  if (!layer.labels.enabled || !layer.labels.field) return [];

  const kind = layer.geometryKind;
  const placement =
    kind === "line" && layer.labels.placement === "line"
      ? "line"
      : "symbol";

  if (placement === "line") {
    return [
      {
        id: `${baseId}-label`,
        type: "symbol",
        source: sourceId,
        filter: ["==", "$type", "LineString"],
        layout: {
          "symbol-placement": "line",
          "text-field": ["get", layer.labels.field],
          "text-font": ["Noto Sans Regular"],
          "text-size": layer.labels.size,
          "text-offset": [0, 1.2],
        },
        paint: {
          "text-color": "#1d1a15",
          "text-halo-color": "#ffffff",
          "text-halo-width": layer.labels.halo,
        },
      },
    ];
  }

  return [
    {
      id: `${baseId}-label`,
      type: "symbol",
      source: sourceId,
      layout: {
        "text-field": ["get", layer.labels.field],
        "text-font": ["Noto Sans Regular"],
        "text-size": layer.labels.size,
        "text-anchor": "top",
        "text-offset": [0, 0.8],
      },
      paint: {
        "text-color": "#1d1a15",
        "text-halo-color": "#ffffff",
        "text-halo-width": layer.labels.halo,
      },
    },
  ];
}

/**
 * Converts document layers into a full MapLibre style + source list.
 * Returns null for a document with no visible layers.
 */
export function buildMapStyle(
  layers: MapLayer[]
): { style: Record<string, unknown>; sources: { [k: string]: unknown }; built: BuiltLayer[] } | null {
  const visible = layers.filter((l) => l.visible);
  if (visible.length === 0) return null;

  const style = buildBasemapStyle();
  // Keep the basemap's sources (OSM tiles) alongside the data sources —
  // otherwise the `osm` layer would reference a missing source.
  const sources: Record<string, unknown> = {
    ...(style.sources as Record<string, unknown>),
  };
  const built: BuiltLayer[] = [];

  for (const layer of visible) {
    const sourceId = `src-${layer.id}`;
    sources[sourceId] = {
      type: "geojson",
      data: layer.data,
    };
    const baseId = `lyr-${layer.id}`;
    const symbolLayers = symbolLayerFor(layer, sourceId, baseId);
    const labelLayers = labelLayerFor(layer, sourceId, baseId);
    const all = [...symbolLayers, ...labelLayers];

    // Categorized styling: override fill colors via a data-driven paint
    // expression when a category field + classes are present.
    if (layer.categorized?.field && layer.categorized.classes.length) {
      const matchExpr: unknown[] = [
        "match",
        ["get", layer.categorized.field],
      ];
      for (const c of layer.categorized.classes) {
        matchExpr.push(c.value, hexToRgba(c.color, layer.style.fillOpacity));
      }
      matchExpr.push(hexToRgba(layer.style.fillColor, layer.style.fillOpacity));

      for (const l of all) {
        if (l.type === "fill") {
          l.paint["fill-color"] = matchExpr;
        } else if (l.type === "circle") {
          l.paint["circle-color"] = matchExpr;
        }
      }
    }

    for (const l of all) {
      (style.layers as unknown[]).push(l);
      built.push({ sourceId, layerIds: [l.id as string] });
    }
  }

  return { style, sources, built };
}

export function hexToRgbaExport(hex: string, alpha: number): string {
  return hexToRgba(hex, alpha);
}
