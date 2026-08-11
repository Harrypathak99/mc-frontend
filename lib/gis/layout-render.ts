/**
 * SVG renderers for each cartographic layout element.
 *
 * CONVENTION: every renderer draws in a uniform coordinate space where
 * 1 unit = 1 mm. Typography props are specified in points (as carto
 * users expect) and converted to mm here via ptToMm. The page canvas
 * (editor) and the export pipeline both call these functions, so the
 * preview and the printed output stay consistent.
 *
 * The returned SVG has no width/height and no viewBox — callers supply
 * the element box. That lets a caller rasterize at any scale without
 * the SVG reflowing.
 */

import type { LayoutElement, MapDocument, MapLayer } from "@/lib/gis/document";
import { buildLegendItems } from "@/lib/gis/legend";

/** Convert a point size to mm. 1pt = 25.4/72 mm. */
export function ptToMm(pt: number): number {
  return (pt * 25.4) / 72;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// --- North arrow ----------------------------------------------------------

export function renderNorthArrow(
  el: LayoutElement,
  style: string = "simple"
): string {
  const size = Number(el.props.size ?? el.h ?? 16);
  const half = size / 2;
  const color = (el.props.color as string) ?? "#26231e";
  const stroke = (el.props.stroke as string) ?? "#ffffff";

  let inner = "";
  if (style === "fancy") {
    inner = `
      <polygon points="0,${-half} ${half * 0.42},${half * 0.9} 0,${half * 0.42} ${-half * 0.42},${half * 0.9}" fill="${color}"/>
      <polygon points="0,${-half} ${half * 0.24},${half * 0.5} 0,${half * 0.22} ${-half * 0.24},${half * 0.5}" fill="${stroke}"/>
    `;
  } else if (style === "solid") {
    inner = `
      <polygon points="0,${-half} ${half * 0.5},${half} 0,${half * 0.4} ${-half * 0.5},${half}" fill="${color}"/>
    `;
  } else {
    inner = `
      <polygon points="0,${-half} ${half * 0.45},${half} 0,${half * 0.35} ${-half * 0.45},${half}" fill="${color}" stroke="${stroke}" stroke-width="0.6"/>
    `;
  }

  const letter =
    el.props.showLabel ?? true
      ? `<text x="0" y="${half * 1.7}" text-anchor="middle" font-size="${ptToMm(size * 0.55)}" font-family="sans-serif" font-weight="600" fill="${color}">N</text>`
      : "";

  return `<g transform="translate(${size / 2}, ${size / 2})">${inner}${letter}</g>`;
}

// --- Scale bar ------------------------------------------------------------

export function renderScaleBar(
  el: LayoutElement,
  doc: MapDocument,
  mapFrame: { x: number; y: number; w: number; h: number }
): string {
  const segments = Math.max(2, Number(el.props.segments ?? 3));
  const height = Number(el.props.height ?? 3);
  const barWidthMm = el.w;
  const color = (el.props.color as string) ?? "#26231e";

  // Ground metres per mm at the map's center.
  const lat = doc.map.center[1];
  const pxPerMmScreen = 72 / 25.4;
  const resPx = (40075016.686 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, doc.map.zoom + 8);
  const resMm = resPx / pxPerMmScreen;

  const totalMetres = barWidthMm * resMm;

  // Choose a nice round distance for the whole bar (1/2/5 × 10^n metres).
  const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000];
  let nice = 1;
  for (const s of steps) {
    if (s <= totalMetres) nice = s;
    else break;
  }

  const unitPxMm = nice / resMm;
  const segPxMm = unitPxMm;
  const maxSegs = Math.max(1, Math.floor(barWidthMm / unitPxMm));
  const count = Math.min(segments, maxSegs);

  const label = (v: number) => {
    if (v >= 1000 && v % 1000 === 0) return `${v / 1000} km`;
    return `${v} m`;
  };

  const bars: string[] = [];
  const labels: string[] = [];
  for (let i = 0; i < count; i++) {
    bars.push(
      `<rect x="${i * segPxMm}" y="${height}" width="${segPxMm}" height="${height}" fill="${i % 2 === 0 ? color : "#ffffff"}" stroke="${color}" stroke-width="0.25"/>`
    );
  }
  for (let i = 0; i <= count; i++) {
    labels.push(
      `<text x="${i * segPxMm}" y="${height * 2 + ptToMm(1.5)}" text-anchor="middle" font-size="${ptToMm(7)}" font-family="sans-serif" fill="${color}">${label(i * nice)}</text>`
    );
  }

  void mapFrame;
  return `<g>${bars.join("")}${labels.join("")}</g>`;
}

// --- Grid -----------------------------------------------------------------

export function renderGrid(
  el: LayoutElement,
  doc: MapDocument,
  mapFrame: { x: number; y: number; w: number; h: number }
): string {
  const opacity = Number(el.props.opacity ?? 0.3);
  const color = (el.props.color as string) ?? "#26231e";
  const interval = Number(el.props.interval ?? 1000); // metres

  const lat = doc.map.center[1];
  const resPx = (40075016.686 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, doc.map.zoom + 8);
  const resMm = resPx / (72 / 25.4);
  const intervalMm = interval / resMm;

  const wMm = mapFrame.w;
  const hMm = mapFrame.h;

  const lines: string[] = [];
  for (let x = 0; x <= wMm; x += intervalMm) {
    lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${hMm}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="0.15"/>`);
  }
  for (let y = 0; y <= hMm; y += intervalMm) {
    lines.push(`<line x1="0" y1="${y}" x2="${wMm}" y2="${y}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="0.15"/>`);
  }

  return `<g transform="translate(${mapFrame.x}, ${mapFrame.y})">${lines.join("")}</g>`;
}

// --- Border ---------------------------------------------------------------

export function renderBorder(el: LayoutElement): string {
  const width = Number(el.props.width ?? 1);
  const color = (el.props.color as string) ?? "#26231e";
  const double = Boolean(el.props.double);

  if (double) {
    return `<g>
      <rect x="0" y="0" width="${el.w}" height="${el.h}" fill="none" stroke="${color}" stroke-width="${width}"/>
      <rect x="${width * 3}" y="${width * 3}" width="${el.w - width * 6}" height="${el.h - width * 6}" fill="none" stroke="${color}" stroke-width="${width * 0.5}"/>
    </g>`;
  }
  return `<g><rect x="0" y="0" width="${el.w}" height="${el.h}" fill="none" stroke="${color}" stroke-width="${width}"/></g>`;
}

// --- Title / Subtitle / Text ----------------------------------------------

export function renderTitle(el: LayoutElement): string {
  const text = (el.props.text as string) ?? "Map Title";
  const pt = Number(el.props.size ?? 24);
  const size = ptToMm(pt);
  const align = (el.props.align as string) ?? "center";
  const color = (el.props.color as string) ?? "#26231e";
  const weight = (el.props.weight as string) ?? "600";

  const anchor = align === "left" ? "start" : align === "right" ? "end" : "middle";
  const x = align === "left" ? 0 : align === "right" ? el.w : el.w / 2;

  return `<text x="${x}" y="${size}" text-anchor="${anchor}" font-size="${size}" font-family="'Times New Roman', Times, serif" font-weight="${weight}" fill="${color}">${escapeXml(text)}</text>`;
}

export function renderSubtitle(el: LayoutElement): string {
  const text = (el.props.text as string) ?? "";
  const size = ptToMm(Number(el.props.size ?? 12));
  const align = (el.props.align as string) ?? "center";
  const color = (el.props.color as string) ?? "#26231e";

  if (!text) return "";
  const anchor = align === "left" ? "start" : align === "right" ? "end" : "middle";
  const x = align === "left" ? 0 : align === "right" ? el.w : el.w / 2;

  return `<text x="${x}" y="${size}" text-anchor="${anchor}" font-size="${size}" font-family="sans-serif" fill="${color}">${escapeXml(text)}</text>`;
}

export function renderTextElement(el: LayoutElement): string {
  const text = (el.props.text as string) ?? "";
  const size = ptToMm(Number(el.props.size ?? 9));
  const align = (el.props.align as string) ?? "left";
  const color = (el.props.color as string) ?? "#26231e";

  if (!text) return "";
  const lines = String(text).split("\n");
  const anchor = align === "left" ? "start" : align === "right" ? "end" : "middle";
  const x = align === "left" ? 0 : align === "right" ? el.w : el.w / 2;

  return `<g>${lines
    .map(
      (line, i) =>
        `<text x="${x}" y="${size + i * (size * 1.35)}" text-anchor="${anchor}" font-size="${size}" font-family="sans-serif" fill="${color}">${escapeXml(line)}</text>`
    )
    .join("")}</g>`;
}

// --- Legend ---------------------------------------------------------------

export function renderLegend(el: LayoutElement, layers: MapLayer[]): string {
  const title = (el.props.title as string) ?? "Legend";
  const items = buildLegendItems(layers);

  const fontSize = ptToMm(Number(el.props.fontSize ?? 9));
  const titleSize = fontSize + ptToMm(2);
  const swatch = Math.max(3, fontSize * 0.7);
  const rowH = fontSize * 1.9;
  const pad = 4;
  const labelGap = 3;

  const titleY = pad + titleSize;
  let y = titleY + rowH;
  const rows: string[] = [];

  for (const item of items) {
    const label = escapeXml(item.label || "Untitled");
    const midY = y - fontSize * 0.3;
    if (item.kind === "point") {
      rows.push(`
        <circle cx="${pad + swatch / 2}" cy="${midY}" r="${swatch / 2}" fill="${item.color}" stroke="${item.stroke ?? "#ffffff"}" stroke-width="0.3"/>
        <text x="${pad + swatch + labelGap}" y="${y}" font-size="${fontSize}" font-family="sans-serif" fill="#26231e">${label}</text>
      `);
    } else if (item.kind === "line") {
      rows.push(`
        <line x1="${pad}" y1="${midY}" x2="${pad + swatch}" y2="${midY}" stroke="${item.color}" stroke-width="1"/>
        <text x="${pad + swatch + labelGap}" y="${y}" font-size="${fontSize}" font-family="sans-serif" fill="#26231e">${label}</text>
      `);
    } else {
      rows.push(`
        <rect x="${pad}" y="${midY - swatch / 2}" width="${swatch}" height="${swatch}" fill="${item.color}" stroke="${item.stroke ?? "#26231e"}" stroke-width="0.2"/>
        <text x="${pad + swatch + labelGap}" y="${y}" font-size="${fontSize}" font-family="sans-serif" fill="#26231e">${label}</text>
      `);
    }
    y += rowH;
  }

  const contentH = y - pad;
  const header = title
    ? `<text x="${pad}" y="${titleY}" font-size="${titleSize}" font-family="'Times New Roman', Times, serif" font-weight="600" fill="#26231e">${escapeXml(title)}</text>`
    : "";

  return `<g>
    <rect x="0" y="0" width="${el.w}" height="${Math.max(contentH + pad, el.h)}" fill="#ffffff" fill-opacity="0.85" stroke="#c9c4ba" stroke-width="0.25"/>
    ${header}
    ${rows.join("")}
  </g>`;
}

// --- Metadata footer ------------------------------------------------------

export function renderMetadata(el: LayoutElement, doc: MapDocument): string {
  const size = ptToMm(Number(el.props.size ?? 8));
  const meta = doc.metadata;
  const lines = [
    meta.source ? `Source: ${meta.source}` : "",
    meta.crs ? `Projection: ${meta.crs}` : "",
    meta.preparedBy ? `Prepared by: ${meta.preparedBy}` : "",
    meta.date ? `Date: ${meta.date}` : "",
  ].filter(Boolean);

  const color = (el.props.color as string) ?? "#5a554e";
  return `<g>${lines
    .map(
      (line, i) =>
        `<text x="0" y="${size + i * (size * 1.35)}" font-size="${size}" font-family="sans-serif" fill="${color}">${escapeXml(line)}</text>`
    )
    .join("")}</g>`;
}

// --- Dispatch -------------------------------------------------------------

export function renderElement(
  el: LayoutElement,
  doc: MapDocument,
  ctx: {
    mapFrame: { x: number; y: number; w: number; h: number };
    layers: MapLayer[];
  }
): string {
  switch (el.type) {
    case "map-frame":
      return "";
    case "title":
      return renderTitle(el);
    case "subtitle":
      return renderSubtitle(el);
    case "text":
      return renderTextElement(el);
    case "legend":
      return renderLegend(el, ctx.layers);
    case "north-arrow":
      return renderNorthArrow(el, (el.props.style as string) ?? "simple");
    case "scale-bar":
      return renderScaleBar(el, doc, ctx.mapFrame);
    case "grid":
      return renderGrid(el, doc, ctx.mapFrame);
    case "border":
      return renderBorder(el);
    default:
      return "";
  }
}
