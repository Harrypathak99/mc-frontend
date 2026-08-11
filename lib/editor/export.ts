/**
 * Export pipeline.
 *
 * Renders a MapDocument to a full-resolution PNG or PDF.
 *
 * Approach:
 *   - Draw the page background + layout elements as SVG onto a canvas at
 *     the chosen DPI via data URLs.
 *   - Render the map itself with a fresh headless MapLibre instance at
 *     the exact frame resolution, then composite it under the layout.
 *   - PNG: single canvas → blob.
 *   - PDF: jsPDF page at true page size (mm). A raster version of the
 *     map + complex elements (grid, legend) is embedded, and the simple
 *     vector-friendly elements (title, subtitle, text, border, north
 *     arrow, scale bar) are re-drawn as native PDF vectors on top so
 *     they stay crisp at any zoom. Matches the "vector wherever
 *     possible" requirement.
 */

import { pageDimensions, type MapDocument, type LayoutElementType } from "@/lib/gis/document";
import { renderElement } from "@/lib/gis/layout-render";
import { buildBasemapStyle, buildMapStyle } from "@/lib/gis/maplibre-style";
import { pxPerMm } from "@/lib/gis/map-utils";
import * as maplibregl from "maplibre-gl";
import { jsPDF } from "jspdf";

function svgDataUrl(svg: string, w: number, h: number): string {
  const withRoot = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svg}</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(withRoot);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image"));
    img.src = src;
  });
}

/** Renders the map frame to a canvas at the target scale (px/mm). */
async function renderMapFrame(
  doc: MapDocument,
  mapFrame: { x: number; y: number; w: number; h: number },
  scale: number
): Promise<HTMLCanvasElement> {
  const w = Math.max(1, Math.round(mapFrame.w * scale));
  const h = Math.max(1, Math.round(mapFrame.h * scale));

  const host = document.createElement("div");
  host.style.width = `${w}px`;
  host.style.height = `${h}px`;
  host.style.position = "absolute";
  host.style.left = "-99999px";
  host.style.top = "0";
  host.style.overflow = "hidden";
  document.body.appendChild(host);

  const built = buildMapStyle(doc.layers);
  const style = built
    ? { ...built.style, sources: built.sources }
    : buildBasemapStyle();

  const map = new maplibregl.Map({
    container: host,
    style: style as never,
    center: doc.map.center,
    zoom: doc.map.zoom,
    bearing: doc.map.bearing,
    attributionControl: false,
    renderWorldCopies: false,
    maxPitch: 0,
    interactive: false,
    canvasContextAttributes: { preserveDrawingBuffer: true },
  });

  try {
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => resolve(), 5000);
      map.once("idle", () => {
        clearTimeout(t);
        resolve();
      });
      map.once("error", (e) => {
        clearTimeout(t);
        reject(e.error);
      });
    });
    // Give tiles a moment to paint.
    await new Promise((r) => setTimeout(r, 200));
    const canvas = map.getCanvas();
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    out.getContext("2d")!.drawImage(canvas, 0, 0);
    return out;
  } finally {
    map.remove();
    host.remove();
  }
}

function findMapFrame(doc: MapDocument) {
  const frame = doc.layout.elements.find((e) => e.type === "map-frame");
  const { width, height } = pageDimensions(doc.page);
  return frame
    ? { x: frame.x, y: frame.y, w: frame.w, h: frame.h }
    : { x: 15, y: 30, w: width - 30, h: height - 60 };
}

/**
 * Renders the full page to a canvas at the given DPI.
 * `excludeTypes` (default []) omits those element types from the raster
 * so they can be redrawn as vectors later (PDF).
 */
export async function renderPageToCanvas(
  doc: MapDocument,
  dpi: number,
  excludeTypes: LayoutElementType[] = []
): Promise<HTMLCanvasElement> {
  const { width, height } = pageDimensions(doc.page);
  const scale = pxPerMm(dpi);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const mapFrame = findMapFrame(doc);
  const frameEl = doc.layout.elements.find((e) => e.type === "map-frame");

  if (frameEl && frameEl.visible) {
    try {
      const mapCanvas = await renderMapFrame(doc, mapFrame, scale);
      ctx.drawImage(mapCanvas, mapFrame.x * scale, mapFrame.y * scale);
    } catch {
      ctx.fillStyle = "#eef1f4";
      ctx.fillRect(mapFrame.x * scale, mapFrame.y * scale, mapFrame.w * scale, mapFrame.h * scale);
    }
  }

  const drawables = doc.layout.elements.filter(
    (e) =>
      e.type !== "map-frame" &&
      e.visible &&
      !excludeTypes.includes(e.type)
  );

  for (const el of drawables) {
    try {
      const svg = renderElement(el, doc, { mapFrame, layers: doc.layers });
      if (!svg) continue;
      const w = Math.max(1, Math.round(el.w * scale));
      const h = Math.max(1, Math.round(el.h * scale));
      const img = await loadImage(svgDataUrl(svg, w, h));
      ctx.drawImage(img, el.x * scale, el.y * scale, w, h);
    } catch {
      // Skip broken element rather than failing the whole export.
    }
  }

  return canvas;
}

/** Exports the page as a PNG blob at the requested DPI. */
export async function exportPng(doc: MapDocument, dpi: number): Promise<Blob> {
  const canvas = await renderPageToCanvas(doc, dpi);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG encoding failed"))),
      "image/png"
    )
  );
}

const VECTOR_TYPES: LayoutElementType[] = [
  "title",
  "subtitle",
  "text",
  "border",
  "north-arrow",
  "scale-bar",
];

/** Exports the page as a PDF (jsPDF). Map raster + vector layout on top. */
export async function exportPdf(doc: MapDocument, dpi: number): Promise<Blob> {
  const { width, height } = pageDimensions(doc.page);
  const raster = await renderPageToCanvas(doc, dpi, VECTOR_TYPES);

  const pdf = new jsPDF({
    orientation: width >= height ? "landscape" : "portrait",
    unit: "mm",
    format: [width, height],
    compress: true,
  });

  const img = await loadImage(raster.toDataURL("image/png"));
  pdf.addImage(img, "PNG", 0, 0, width, height, undefined, "FAST");

  drawVectorElements(pdf, doc);
  return pdf.output("blob");
}

function drawVectorElements(pdf: jsPDF, doc: MapDocument) {
  const mapFrame = findMapFrame(doc);
  const ink = "#26231e";

  for (const el of doc.layout.elements) {
    if (!el.visible || el.type === "map-frame") continue;

    switch (el.type) {
      case "border": {
        const w = Number(el.props.width ?? 1);
        pdf.setLineWidth(w);
        pdf.setDrawColor((el.props.color as string) ?? ink);
        pdf.rect(el.x, el.y, el.w, el.h, "S");
        if (el.props.double) {
          pdf.setLineWidth(w * 0.5);
          pdf.rect(el.x + w * 3, el.y + w * 3, el.w - w * 6, el.h - w * 6, "S");
        }
        break;
      }
      case "title": {
        const text = (el.props.text as string) || "Map Title";
        const size = Number(el.props.size ?? 24);
        const align = (el.props.align as string) ?? "center";
        pdf.setFont("times", "bold");
        pdf.setFontSize(size);
        pdf.setTextColor(ink);
        const x = align === "left" ? el.x : align === "right" ? el.x + el.w : el.x + el.w / 2;
        const a = align === "left" ? "left" : align === "right" ? "right" : "center";
        pdf.text(text, x, el.y + size * 0.35, { align: a });
        break;
      }
      case "subtitle": {
        const text = (el.props.text as string) ?? "";
        if (!text) break;
        const size = Number(el.props.size ?? 12);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(size);
        pdf.setTextColor("#5a554e");
        pdf.text(text, el.x, el.y + size * 0.35);
        break;
      }
      case "text": {
        const text = (el.props.text as string) ?? "";
        const size = Number(el.props.size ?? 9);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(size);
        pdf.setTextColor("#5a554e");
        String(text)
          .split("\n")
          .forEach((line, i) => {
            pdf.text(line, el.x, el.y + size * 0.35 + i * size * 1.25);
          });
        break;
      }
      case "north-arrow": {
        const size = Number(el.props.size ?? 16);
        const cx = el.x + el.w / 2;
        const top = el.y;
        const baseY = el.y + size;
        pdf.setFillColor(ink);
        pdf.triangle(cx, top, cx - size * 0.3, baseY, cx + size * 0.3, baseY, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(size * 0.55);
        pdf.setTextColor(ink);
        pdf.text("N", cx, baseY + size * 0.5, { align: "center" });
        break;
      }
      case "scale-bar": {
        const segments = Math.max(2, Number(el.props.segments ?? 3));
        const segW = el.w / segments;
        pdf.setLineWidth(0.35);
        pdf.setDrawColor(ink);
        for (let i = 0; i < segments; i++) {
          if (i % 2 === 0) {
            pdf.setFillColor(ink);
            pdf.rect(el.x + i * segW, el.y, segW, 2.5, "F");
          } else {
            pdf.setFillColor("#ffffff");
            pdf.rect(el.x + i * segW, el.y, segW, 2.5, "S");
          }
        }
        break;
      }
      default:
        break;
    }
  }

  void mapFrame;
}
