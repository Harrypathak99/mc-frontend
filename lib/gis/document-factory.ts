/**
 * Builds a MapDocument from uploaded data + a template.
 * This is the "Create Map Automatically" logic: it computes the extent,
 * chooses a sensible zoom, sizes the map frame, generates layers, and
 * produces a professional initial layout.
 */

import type { FeatureCollection } from "geojson";
import {
  type MapDocument,
  type MapLayer,
  type PageSettings,
  pageDimensions,
} from "@/lib/gis/document";
import { computeBBox, fitBBox, pxPerMm } from "@/lib/gis/map-utils";
import { getTemplate } from "@/config/templates";
import type { ParsedData } from "@/lib/gis/parse";

const DEFAULT_PALETTE = [
  "#c05b2a",
  "#3d6ea5",
  "#7a8f3d",
  "#8a4f9e",
  "#b0a03a",
  "#4e9e86",
  "#b5496b",
  "#6a6a6a",
];

export type GenerateOptions = {
  templateId: string;
  name?: string;
  /** Optional extra layers to merge in (multi-file upload). */
  extraLayers?: ParsedData[];
};

function layerStyleFor(
  kind: MapLayer["geometryKind"],
  template: ReturnType<typeof getTemplate>,
  index: number
): MapLayer["style"] {
  const t = template;
  if (t) {
    const kindKey = kind === "point" ? "point" : kind === "line" ? "line" : "polygon";
    return t.layerStyle(kindKey);
  }
  const color = DEFAULT_PALETTE[index % DEFAULT_PALETTE.length];
  if (kind === "line") {
    return { fillColor: color, fillOpacity: 1, strokeColor: color, strokeWidth: 1.4 };
  }
  if (kind === "point") {
    return { fillColor: color, fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.6 };
  }
  return { fillColor: color, fillOpacity: 0.55, strokeColor: color, strokeWidth: 0.8 };
}

export function buildLayers(data: ParsedData[]): MapLayer[] {
  const template = getTemplate("basic");
  return data.map((d, index) => {
    const kind = d.geometryKind;
    const layerName = d.fileName
      .replace(/\.(geojson|json|kml|zip)$/i, "")
      .replace(/[_-]+/g, " ")
      .trim()
      .slice(0, 40) || `Layer ${index + 1}`;

    return {
      id: `layer-${index}-${Date.now().toString(36)}`,
      name: layerName,
      visible: true,
      geometryKind: kind,
      data: d.geojson,
      style: layerStyleFor(kind, template, index),
      labels: {
        enabled: false,
        field: null,
        size: 10,
        halo: 2,
        placement: kind === "line" ? "line" : "point",
      },
      categorized: null,
    };
  });
}

export function buildDocument(
  data: ParsedData[],
  options: GenerateOptions
): MapDocument {
  const template = getTemplate(options.templateId) ?? getTemplate("basic")!;
  const page: PageSettings = { ...template.page, width: 0, height: 0 };
  const { width, height } = pageDimensions(page);
  page.width = width;
  page.height = height;

  const layers = buildLayers(data);

  // Compute extent across all layers.
  const allFeatures: FeatureCollection = {
    type: "FeatureCollection",
    features: data.flatMap((d) => d.geojson.features),
  };
  const bbox = computeBBox(allFeatures);

  // The map frame occupies the largest rectangle inside the page borders,
  // avoiding the template's legend/title zones. We use a generous frame
  // sized to the page minus margins.
  const mapFrame = layoutMapFrame(template.id, page);

  // Fit the data into the map frame (in px @ screen resolution).
  const frameWpx = mapFrame.w * pxPerMm(72);
  const frameHpx = mapFrame.h * pxPerMm(72);
  const { center, zoom } = bbox
    ? fitBBox(bbox, frameWpx, frameHpx, 30)
    : DEFAULT_MAP_VIEW;

  const elements = template.elements.map((e) => ({
    ...e,
    id: `${e.type}-${Date.now().toString(36)}`,
  }));

  // The map frame is an element like any other — editable on the canvas.
  const frame = layoutMapFrame(template.id, page);
  const mapFrameElement = {
    id: `map-frame-${Date.now().toString(36)}`,
    type: "map-frame" as const,
    visible: true,
    x: frame.x,
    y: frame.y,
    w: frame.w,
    h: frame.h,
    props: {},
  };
  elements.push(mapFrameElement);

  const metadata = {
    source: "User-provided data",
    preparedBy: "MapCanvas",
    date: new Date().toISOString().slice(0, 10),
    crs: data.map((d) => d.crsName).find(Boolean) ?? "WGS 84",
  };

  return {
    version: 1,
    name: options.name?.trim() || inferMapName(data),
    page,
    map: {
      center: center as [number, number],
      zoom,
      bearing: 0,
    },
    layers,
    layout: { elements },
    metadata,
  };
}

/** Works out a sensible name from the first file. */
function inferMapName(data: ParsedData[]): string {
  const base = data[0]?.fileName
    .replace(/\.(geojson|json|kml|zip)$/i, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return base && base.length ? base.slice(0, 80) : "Untitled map";
}

/** Default map view: centred on Nepal, zoomed to fit the whole country. */
export const DEFAULT_MAP_VIEW = {
  center: [84.13, 28.23] as [number, number],
  zoom: 5,
  bearing: 0,
};

/** A blank document for the guest editor (no data yet). */
export function createEmptyDocument(): MapDocument {
  const template = getTemplate("basic")!;
  const page: PageSettings = { ...template.page, width: 0, height: 0 };
  const { width, height } = pageDimensions(page);
  page.width = width;
  page.height = height;

  const frame = layoutMapFrame("basic", page);
  const elements = template.elements.map((e) => ({
    ...e,
    id: `${e.type}-${Date.now().toString(36)}`,
  }));
  elements.push({
    id: `map-frame-${Date.now().toString(36)}`,
    type: "map-frame" as const,
    visible: true,
    x: frame.x,
    y: frame.y,
    w: frame.w,
    h: frame.h,
    props: {},
  });

  return {
    version: 1,
    name: "Untitled map",
    page,
    map: { ...DEFAULT_MAP_VIEW },
    layers: [],
    layout: { elements },
    metadata: {},
  };
}

/**
 * Where the map canvas sits on the page, in mm.
 * Different templates reserve different areas for title/legend/etc.
 */
export function layoutMapFrame(
  templateId: string,
  page: PageSettings
): { x: number; y: number; w: number; h: number } {
  const { width, height } = page;

  switch (templateId) {
    case "administrative":
      return { x: 15, y: 40, w: width - 30, h: height - 78 };
    case "location":
      return { x: 10, y: 24, w: width - 20, h: height - 40 };
    case "parcel":
    case "road":
    case "disaster":
    case "basic":
    case "landuse":
    default: {
      // Landscape pages: legend on the left, map fills the rest.
      const legendW = 62;
      return {
        x: 15 + legendW + 8,
        y: 40,
        w: width - (15 + legendW + 8) - 15,
        h: height - 78,
      };
    }
  }
}
