/**
 * Map templates — configuration presets that generate an initial document.
 *
 * Templates are pure data: each one supplies page + layout defaults and
 * layer styling rules. The same configuration drives both the "new map"
 * wizard and one-click re-styling, so adding a template is a data change,
 * not a UI change.
 */

import type {
  PageSettings,
  LayoutElement,
  MapLayer,
} from "@/lib/gis/document";

export type TemplateCategory =
  | "Basic"
  | "Administrative"
  | "Location"
  | "Planning"
  | "Disaster"
  | "Survey";

export type TemplateDef = {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  /** Palette keyed by semantic role. */
  palette: {
    water?: string;
    land?: string;
    road?: string;
    building?: string;
    boundary?: string;
    parcel?: string;
    accent: string;
    ink: string;
    paper: string;
  };
  page: Omit<PageSettings, "width" | "height">;
  /** Default layout elements (position/size in mm). */
  elements: Omit<LayoutElement, "id">[];
  /** Layer symbol defaults by geometry kind. */
  layerStyle: (kind: "point" | "line" | "polygon") => MapLayer["style"];
};

function el(
  partial: Omit<LayoutElement, "id">
): Omit<LayoutElement, "id"> {
  return partial;
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: "basic",
    name: "Basic Map",
    category: "Basic",
    description: "Clean, minimal layout — a title, legend, north arrow and scale bar.",
    palette: {
      water: "#a8c4dc",
      land: "#f2efe9",
      road: "#ffffff",
      building: "#d8d2c7",
      boundary: "#5b4a3f",
      accent: "#b53a1e",
      ink: "#26231e",
      paper: "#ffffff",
    },
    page: { size: "A4", orientation: "landscape", unit: "mm", dpi: 300 },
    elements: [
      el({ type: "title", visible: true, x: 15, y: 12, w: 267, h: 14, props: { text: "Map Title", size: 28, align: "center" } }),
      el({ type: "subtitle", visible: false, x: 15, y: 26, w: 267, h: 10, props: { text: "", size: 14, align: "center" } }),
      el({ type: "legend", visible: true, x: 15, y: 60, w: 52, h: 120, props: { title: "Legend" } }),
      el({ type: "north-arrow", visible: true, x: 265, y: 52, w: 18, h: 18, props: { style: "simple", size: 18 } }),
      el({ type: "scale-bar", visible: true, x: 190, y: 185, w: 92, h: 10, props: { segments: 3 } }),
      el({ type: "grid", visible: false, x: 15, y: 40, w: 267, h: 140, props: { interval: 1000, opacity: 0.35 } }),
      el({ type: "border", visible: true, x: 10, y: 10, w: 277, h: 190, props: { width: 1, color: "#26231e", double: false } }),
      el({ type: "text", visible: false, x: 15, y: 190, w: 120, h: 10, props: { text: "", size: 9, align: "left" } }),
    ],
    layerStyle: (kind) =>
      kind === "polygon"
        ? { fillColor: "#cbbfa8", fillOpacity: 0.55, strokeColor: "#5b4a3f", strokeWidth: 0.7 }
        : kind === "line"
          ? { fillColor: "#7a4b1f", fillOpacity: 1, strokeColor: "#7a4b1f", strokeWidth: 1.2 }
          : { fillColor: "#b53a1e", fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.5 },
  },
  {
    id: "administrative",
    name: "Administrative Map",
    category: "Administrative",
    description: "Boundaries-first layout for administrative units.",
    palette: {
      water: "#bcd6e8",
      land: "#f5f1e8",
      road: "#ffffff",
      building: "#ddd6ca",
      boundary: "#8a1f1f",
      accent: "#8a1f1f",
      ink: "#2b241c",
      paper: "#ffffff",
    },
    page: { size: "A4", orientation: "portrait", unit: "mm", dpi: 300 },
    elements: [
      el({ type: "title", visible: true, x: 15, y: 12, w: 180, h: 14, props: { text: "Administrative Map", size: 24, align: "left" } }),
      el({ type: "subtitle", visible: true, x: 15, y: 26, w: 180, h: 9, props: { text: "Subtitle", size: 13, align: "left" } }),
      el({ type: "legend", visible: true, x: 15, y: 250, w: 60, h: 30, props: { title: "Legend" } }),
      el({ type: "north-arrow", visible: true, x: 172, y: 240, w: 16, h: 16, props: { style: "simple", size: 16 } }),
      el({ type: "scale-bar", visible: true, x: 15, y: 278, w: 80, h: 8, props: { segments: 3 } }),
      el({ type: "grid", visible: true, x: 15, y: 40, w: 180, h: 200, props: { interval: 500, opacity: 0.25 } }),
      el({ type: "border", visible: true, x: 10, y: 10, w: 190, h: 280, props: { width: 1.2, color: "#2b241c", double: false } }),
      el({ type: "text", visible: false, x: 15, y: 290, w: 120, h: 8, props: { text: "", size: 9, align: "left" } }),
    ],
    layerStyle: (kind) =>
      kind === "polygon"
        ? { fillColor: "#e7dcc8", fillOpacity: 0.7, strokeColor: "#8a1f1f", strokeWidth: 1.1 }
        : kind === "line"
          ? { fillColor: "#4a6fa5", fillOpacity: 1, strokeColor: "#4a6fa5", strokeWidth: 1 }
          : { fillColor: "#8a1f1f", fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.5 },
  },
  {
    id: "location",
    name: "Location Map",
    category: "Location",
    description: "Show a study area in context — great for reports.",
    palette: {
      water: "#bcd6e8",
      land: "#f2ede2",
      road: "#ffffff",
      building: "#d9d2c4",
      boundary: "#e08a3c",
      accent: "#c05621",
      ink: "#2b241c",
      paper: "#ffffff",
    },
    page: { size: "A5", orientation: "landscape", unit: "mm", dpi: 300 },
    elements: [
      el({ type: "title", visible: true, x: 10, y: 10, w: 128, h: 10, props: { text: "Location Map", size: 22, align: "left" } }),
      el({ type: "legend", visible: true, x: 10, y: 42, w: 44, h: 80, props: { title: "Legend" } }),
      el({ type: "north-arrow", visible: true, x: 128, y: 38, w: 12, h: 12, props: { style: "simple", size: 12 } }),
      el({ type: "scale-bar", visible: true, x: 60, y: 95, w: 66, h: 7, props: { segments: 2 } }),
      el({ type: "grid", visible: false, x: 10, y: 24, w: 128, h: 70, props: { interval: 100, opacity: 0.2 } }),
      el({ type: "border", visible: true, x: 7, y: 7, w: 134, h: 96, props: { width: 1, color: "#2b241c", double: false } }),
      el({ type: "text", visible: false, x: 10, y: 98, w: 100, h: 6, props: { text: "", size: 8, align: "left" } }),
    ],
    layerStyle: (kind) =>
      kind === "polygon"
        ? { fillColor: "#c05621", fillOpacity: 0.35, strokeColor: "#c05621", strokeWidth: 1 }
        : kind === "line"
          ? { fillColor: "#6d8fb5", fillOpacity: 1, strokeColor: "#6d8fb5", strokeWidth: 1 }
          : { fillColor: "#c05621", fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.5 },
  },
  {
    id: "landuse",
    name: "Land-use Map",
    category: "Planning",
    description: "Categorized fill styling for land parcels and zones.",
    palette: {
      water: "#a8c9e2",
      land: "#f6f2e9",
      road: "#ffffff",
      building: "#d5cfc2",
      boundary: "#6b6258",
      accent: "#7a5a2e",
      ink: "#2b241c",
      paper: "#ffffff",
    },
    page: { size: "A4", orientation: "landscape", unit: "mm", dpi: 300 },
    elements: [
      el({ type: "title", visible: true, x: 15, y: 12, w: 267, h: 12, props: { text: "Land-use Map", size: 24, align: "center" } }),
      el({ type: "legend", visible: true, x: 15, y: 52, w: 55, h: 130, props: { title: "Land Use" } }),
      el({ type: "north-arrow", visible: true, x: 264, y: 50, w: 16, h: 16, props: { style: "simple", size: 16 } }),
      el({ type: "scale-bar", visible: true, x: 185, y: 185, w: 90, h: 9, props: { segments: 3 } }),
      el({ type: "grid", visible: false, x: 15, y: 32, w: 267, h: 150, props: { interval: 200, opacity: 0.3 } }),
      el({ type: "border", visible: true, x: 10, y: 10, w: 277, h: 190, props: { width: 1, color: "#2b241c", double: false } }),
      el({ type: "text", visible: false, x: 15, y: 188, w: 120, h: 8, props: { text: "", size: 9, align: "left" } }),
    ],
    layerStyle: (kind) =>
      kind === "polygon"
        ? { fillColor: "#c9b88c", fillOpacity: 0.6, strokeColor: "#6b6258", strokeWidth: 0.8 }
        : kind === "line"
          ? { fillColor: "#4a6fa5", fillOpacity: 1, strokeColor: "#4a6fa5", strokeWidth: 1 }
          : { fillColor: "#7a5a2e", fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.5 },
  },
  {
    id: "parcel",
    name: "Parcel Map",
    category: "Survey",
    description: "Cadastral-style layout with a crisp boundary grid.",
    palette: {
      water: "#bcd6e8",
      land: "#fbfaf7",
      road: "#f0ece3",
      building: "#e2dccf",
      boundary: "#1d1a15",
      parcel: "#d8cfbd",
      accent: "#1d1a15",
      ink: "#1d1a15",
      paper: "#ffffff",
    },
    page: { size: "A4", orientation: "landscape", unit: "mm", dpi: 300 },
    elements: [
      el({ type: "title", visible: true, x: 15, y: 12, w: 267, h: 12, props: { text: "Parcel Map", size: 24, align: "left" } }),
      el({ type: "subtitle", visible: true, x: 15, y: 24, w: 200, h: 8, props: { text: "Survey of plot boundaries", size: 12, align: "left" } }),
      el({ type: "legend", visible: true, x: 15, y: 160, w: 55, h: 36, props: { title: "Legend" } }),
      el({ type: "north-arrow", visible: true, x: 264, y: 46, w: 16, h: 16, props: { style: "simple", size: 16 } }),
      el({ type: "scale-bar", visible: true, x: 195, y: 186, w: 85, h: 9, props: { segments: 3 } }),
      el({ type: "grid", visible: true, x: 15, y: 36, w: 267, h: 148, props: { interval: 250, opacity: 0.22 } }),
      el({ type: "border", visible: true, x: 10, y: 10, w: 277, h: 190, props: { width: 1.4, color: "#1d1a15", double: true } }),
      el({ type: "text", visible: false, x: 15, y: 190, w: 120, h: 8, props: { text: "", size: 9, align: "left" } }),
    ],
    layerStyle: (kind) =>
      kind === "polygon"
        ? { fillColor: "#d8cfbd", fillOpacity: 0.45, strokeColor: "#1d1a15", strokeWidth: 0.7 }
        : kind === "line"
          ? { fillColor: "#1d1a15", fillOpacity: 1, strokeColor: "#1d1a15", strokeWidth: 0.8 }
          : { fillColor: "#1d1a15", fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.4 },
  },
  {
    id: "disaster",
    name: "Disaster Map",
    category: "Disaster",
    description: "High-contrast layout for risk and hazard mapping.",
    palette: {
      water: "#9cc0dc",
      land: "#f4f0e6",
      road: "#ffffff",
      building: "#d9d2c4",
      boundary: "#b03a2e",
      accent: "#c0392b",
      ink: "#231f1a",
      paper: "#ffffff",
    },
    page: { size: "A4", orientation: "landscape", unit: "mm", dpi: 300 },
    elements: [
      el({ type: "title", visible: true, x: 15, y: 12, w: 267, h: 14, props: { text: "Disaster Risk Map", size: 26, align: "center" } }),
      el({ type: "subtitle", visible: true, x: 15, y: 26, w: 267, h: 9, props: { text: "Affected area — hazard zones", size: 13, align: "center" } }),
      el({ type: "legend", visible: true, x: 15, y: 56, w: 55, h: 122, props: { title: "Legend" } }),
      el({ type: "north-arrow", visible: true, x: 265, y: 52, w: 16, h: 16, props: { style: "simple", size: 16 } }),
      el({ type: "scale-bar", visible: true, x: 190, y: 185, w: 90, h: 9, props: { segments: 3 } }),
      el({ type: "grid", visible: true, x: 15, y: 40, w: 267, h: 140, props: { interval: 100, opacity: 0.18 } }),
      el({ type: "border", visible: true, x: 10, y: 10, w: 277, h: 190, props: { width: 1.5, color: "#c0392b", double: false } }),
      el({ type: "text", visible: false, x: 15, y: 190, w: 120, h: 8, props: { text: "", size: 9, align: "left" } }),
    ],
    layerStyle: (kind) =>
      kind === "polygon"
        ? { fillColor: "#d64541", fillOpacity: 0.4, strokeColor: "#c0392b", strokeWidth: 1 }
        : kind === "line"
          ? { fillColor: "#2c3e50", fillOpacity: 1, strokeColor: "#2c3e50", strokeWidth: 1.2 }
          : { fillColor: "#c0392b", fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.6 },
  },
  {
    id: "road",
    name: "Road Map",
    category: "Planning",
    description: "Transport-focused styling with a clean basemap feel.",
    palette: {
      water: "#bcd6e8",
      land: "#f3efe6",
      road: "#ffffff",
      building: "#d9d2c4",
      boundary: "#8c6a3f",
      accent: "#c05621",
      ink: "#2b241c",
      paper: "#ffffff",
    },
    page: { size: "A4", orientation: "landscape", unit: "mm", dpi: 300 },
    elements: [
      el({ type: "title", visible: true, x: 15, y: 12, w: 267, h: 12, props: { text: "Road Map", size: 24, align: "center" } }),
      el({ type: "legend", visible: true, x: 15, y: 52, w: 52, h: 120, props: { title: "Legend" } }),
      el({ type: "north-arrow", visible: true, x: 265, y: 50, w: 16, h: 16, props: { style: "simple", size: 16 } }),
      el({ type: "scale-bar", visible: true, x: 190, y: 186, w: 90, h: 9, props: { segments: 3 } }),
      el({ type: "grid", visible: false, x: 15, y: 32, w: 267, h: 152, props: { interval: 200, opacity: 0.25 } }),
      el({ type: "border", visible: true, x: 10, y: 10, w: 277, h: 190, props: { width: 1, color: "#2b241c", double: false } }),
      el({ type: "text", visible: false, x: 15, y: 190, w: 120, h: 8, props: { text: "", size: 9, align: "left" } }),
    ],
    layerStyle: (kind) =>
      kind === "polygon"
        ? { fillColor: "#e7dcc8", fillOpacity: 0.5, strokeColor: "#8c6a3f", strokeWidth: 0.8 }
        : kind === "line"
          ? { fillColor: "#e8a33d", fillOpacity: 1, strokeColor: "#e8a33d", strokeWidth: 1.6 }
          : { fillColor: "#2c3e50", fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.6 },
  },
];

export function getTemplate(id: string): TemplateDef | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function templateCategories(): TemplateCategory[] {
  return [...new Set(TEMPLATES.map((t) => t.category))];
}
