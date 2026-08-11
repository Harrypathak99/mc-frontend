/**
 * Generates legend entries from document layers.
 * Used both in the editor preview and the export pipeline.
 */

import type { MapLayer } from "@/lib/gis/document";

export type LegendItem = {
  label: string;
  kind: "polygon" | "line" | "point";
  color: string;
  opacity: number;
  stroke?: string;
};

export function buildLegendItems(layers: MapLayer[]): LegendItem[] {
  const items: LegendItem[] = [];
  for (const layer of layers) {
    if (!layer.visible) continue;

    if (layer.categorized?.field && layer.categorized.classes.length) {
      for (const c of layer.categorized.classes) {
        items.push({
          label: c.value || "(empty)",
          kind: layer.geometryKind === "point" ? "point" : layer.geometryKind === "line" ? "line" : "polygon",
          color: c.color,
          opacity: layer.style.fillOpacity,
          stroke: layer.style.strokeColor,
        });
      }
    } else {
      items.push({
        label: layer.name,
        kind: layer.geometryKind === "point" ? "point" : layer.geometryKind === "line" ? "line" : "polygon",
        color: layer.style.fillColor,
        opacity: layer.style.fillOpacity,
        stroke: layer.style.strokeColor,
      });
    }
  }
  return items;
}
