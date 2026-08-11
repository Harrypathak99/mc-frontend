"use client";

import * as React from "react";
import { useEditor } from "@/lib/editor/store";
import { pageDimensions, type LayoutElement } from "@/lib/gis/document";
import { renderElement } from "@/lib/gis/layout-render";
import { snapRect, type Rect } from "@/lib/editor/snap";
import { MapView } from "@/components/editor/map-view";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";

const MIN_SCALE = 0.5;
const MAX_SCALE = 6;

type Interaction =
  | {
      mode: "move" | "resize";
      id: string;
      startPointer: { x: number; y: number };
      startRect: Rect;
      currentRect: Rect;
      dir?: string;
    }
  | null;

const RESIZE_HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

export function PageCanvas() {
  const { document, patch, setView, selectedElementId: selected, selectElement } = useEditor();
  const pageRef = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(2.2);
  const [interaction, setInteraction] = React.useState<Interaction>(null);
  const [guides, setGuides] = React.useState<{ x: number[]; y: number[] }>({
    x: [],
    y: [],
  });
  // Double-clicking the map enters "drag mode" so the frame can be moved on
  // the page. While active, an overlay eats all pointer events so the map
  // stays put and the frame moves instead. Press Esc / click away to exit.
  const [frameDragMode, setFrameDragMode] = React.useState(false);
  // Bumped whenever a new layer is added so the map zooms to its extent.
  const [fitSignal, setFitSignal] = React.useState(0);
  const prevLayerIdsRef = React.useRef<string[]>(document.layers.map((l) => l.id));

  React.useEffect(() => {
    const ids = document.layers.map((l) => l.id);
    const prev = prevLayerIdsRef.current;
    if (ids.some((id) => !prev.includes(id))) setFitSignal((s) => s + 1);
    prevLayerIdsRef.current = ids;
  }, [document.layers]);

  React.useEffect(() => {
    if (!frameDragMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFrameDragMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [frameDragMode]);

  const { width, height } = pageDimensions(document.page);

  const referenceRects = React.useMemo(() => {
    return document.layout.elements
      .filter((e) => e.id !== interaction?.id && e.visible)
      .map((e) => ({ x: e.x, y: e.y, w: e.w, h: e.h }));
  }, [document.layout.elements, interaction?.id]);

  const getPointerMm = (clientX: number, clientY: number) => {
    const rect = pageRef.current!.getBoundingClientRect();
    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale };
  };

  const beginInteraction = (
    e: React.PointerEvent,
    el: LayoutElement,
    mode: "move" | "resize",
    dir?: string
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    selectElement(el.id);
    const start = getPointerMm(e.clientX, e.clientY);
    setInteraction({
      mode,
      id: el.id,
      startPointer: start,
      startRect: { x: el.x, y: el.y, w: el.w, h: el.h },
      currentRect: { x: el.x, y: el.y, w: el.w, h: el.h },
      dir,
    });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  React.useEffect(() => {
    if (!interaction) return;

    const onMove = (e: PointerEvent) => {
      const rect = pageRef.current!.getBoundingClientRect();
      const px = (e.clientX - rect.left) / scale;
      const py = (e.clientY - rect.top) / scale;
      const s = interaction.startRect;
      const deltaX = px - interaction.startPointer.x;
      const deltaY = py - interaction.startPointer.y;

      let draft: Rect;
      if (interaction.mode === "move") {
        draft = { x: s.x + deltaX, y: s.y + deltaY, w: s.w, h: s.h };
      } else {
        const dir = interaction.dir ?? "se";
        let { x, y, w, h } = s;
        if (dir.includes("e")) w = Math.max(5, s.w + deltaX);
        if (dir.includes("s")) h = Math.max(5, s.h + deltaY);
        if (dir.includes("w")) {
          w = Math.max(5, s.w - deltaX);
          x = s.x + (s.w - w);
        }
        if (dir.includes("n")) {
          h = Math.max(5, s.h - deltaY);
          y = s.y + (s.h - h);
        }
        draft = { x, y, w, h };
      }

      const snapped = snapRect(draft, referenceRects, width, height);
      // Clamp to page bounds.
      snapped.rect.x = Math.max(0, Math.min(width - snapped.rect.w, snapped.rect.x));
      snapped.rect.y = Math.max(0, Math.min(height - snapped.rect.h, snapped.rect.y));
      setInteraction({ ...interaction, currentRect: snapped.rect });
      setGuides({ x: snapped.guidesX, y: snapped.guidesY });
    };

    const onUp = () => {
      if (interaction.currentRect) {
        patch((doc) => ({
          ...doc,
          layout: {
            ...doc.layout,
            elements: doc.layout.elements.map((el) =>
              el.id === interaction.id
                ? { ...el, x: interaction.currentRect.x, y: interaction.currentRect.y, w: interaction.currentRect.w, h: interaction.currentRect.h }
                : el
            ),
          },
        }), interaction.mode === "resize" ? "Resize element" : "Move element");
      }
      setInteraction(null);
      setGuides({ x: [], y: [] });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [interaction, referenceRects, scale, width, height, patch]);

  const selectedEl = document.layout.elements.find((e) => e.id === selected);
  const mapFrame = document.layout.elements.find((e) => e.type === "map-frame");

  const viewportRef = React.useRef<{ w: number; h: number }>({ w: 800, h: 600 });

  // Measure the scroll container and auto-fit the page. Re-runs when the page
  // size changes so the page is always fitted to the viewport.
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const viewport = window.document.getElementById("canvas-scroll");
    if (!viewport) return;
    const fit = () => {
      const v = { w: viewport.clientWidth - 48, h: viewport.clientHeight - 48 };
      viewportRef.current = v;
      setScale((prev) => {
        const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.min(v.w / width, v.h / height)));
        return prev === next ? prev : next;
      });
    };
    const ro = new ResizeObserver(fit);
    ro.observe(viewport);
    return () => ro.disconnect();
  }, [width, height]);

  const fitPage = () => {
    const v = viewportRef.current;
    setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.min(v.w / width, v.h / height))));
  };

  return (
    <div className="relative flex-1 overflow-hidden bg-[var(--canvas-bg,#ece9e4)]">
      <div
        id="canvas-scroll"
        className="absolute inset-0 overflow-auto"
      >
        <div className="flex min-h-full min-w-full items-center justify-center p-6">
          <div
            ref={pageRef}
            className="relative shrink-0 bg-white shadow-xl shadow-black/20"
            style={{
              width: width * scale,
              height: height * scale,
            }}
            onPointerDown={() => {
              selectElement(null);
              setFrameDragMode(false);
            }}
          >
            {/* Page background (soft off-white like print paper). */}
            <div className="absolute inset-0" style={{ background: "#ffffff" }} />

            {/* Map frame — rendered first so layout elements sit on top.
                The map is fully interactive (pan/zoom) by default. Only a
                double-click on it enters drag mode to move the frame. */}
            {mapFrame && (
              <div
                className={cn(
                  "absolute overflow-hidden",
                  selected === mapFrame.id && "ring-2 ring-[var(--accent,#b53a1e)] ring-offset-0",
                  frameDragMode && "cursor-move"
                )}
                style={{
                  left: mapFrame.x * scale,
                  top: mapFrame.y * scale,
                  width: mapFrame.w * scale,
                  height: mapFrame.h * scale,
                  opacity: mapFrame.visible ? 1 : 0.15,
                }}
                onClick={() => selectElement(mapFrame.id)}
                onDoubleClick={() => {
                  selectElement(mapFrame.id);
                  setFrameDragMode(true);
                }}
              >
                <MapView
                  layers={document.layers}
                  center={document.map.center}
                  zoom={document.map.zoom}
                  bearing={document.map.bearing}
                  onViewChange={(view) => setView(view)}
                  fitSignal={fitSignal}
                />
                {frameDragMode && (
                  <>
                    {/* Overlay: eats map events so dragging moves the frame. */}
                    <div
                      className="absolute inset-0 z-10"
                      onPointerDown={(e) => beginInteraction(e, mapFrame, "move")}
                    />
                    <button
                      className="absolute left-1/2 top-1.5 z-20 -translate-x-1/2 cursor-pointer rounded border bg-white/95 px-2 py-0.5 text-[10px] text-muted-foreground shadow-sm hover:bg-white"
                      onClick={() => setFrameDragMode(false)}
                      title="Release the map frame (Esc)"
                    >
                      Drag to move — click or Esc to release
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Layout elements (excluding the map frame, handled above).
                Render order in the document = stacking order: later elements
                sit in front, so the sortable panel order drives front/back. */}
            {document.layout.elements
              .filter((e) => e.type !== "map-frame")
              .map((el, index) => {
                const rect =
                  interaction?.id === el.id ? interaction.currentRect : el;
                const isSel = selected === el.id;
                return (
                  <ElementOverlay
                    key={el.id}
                    el={{ ...el, x: rect.x, y: rect.y, w: rect.w, h: rect.h }}
                    scale={scale}
                    selected={isSel}
                    interactive={el.visible}
                    zIndex={10 + index}
                    onSelect={() => selectElement(el.id)}
                    onBeginMove={(e) => beginInteraction(e, el, "move")}
                    onBeginResize={(e, dir) => beginInteraction(e, el, "resize", dir)}
                  />
                );
              })}

            {/* Snap guides */}
            {guides.x.map((gx, i) => (
              <div
                key={`gx-${i}`}
                className="pointer-events-none absolute z-50 bg-[#e8342c]"
                style={{
                  left: gx * scale,
                  top: 0,
                  bottom: 0,
                  width: 1,
                  opacity: 0.9,
                }}
              />
            ))}
            {guides.y.map((gy, i) => (
              <div
                key={`gy-${i}`}
                className="pointer-events-none absolute z-50 bg-[#e8342c]"
                style={{
                  top: gy * scale,
                  left: 0,
                  right: 0,
                  height: 1,
                  opacity: 0.9,
                }}
              />
            ))}

            {selectedEl && (
              <ElementHandles
                rect={selectedEl}
                scale={scale}
                onBeginResize={(e, dir) => beginInteraction(e, selectedEl, "resize", dir)}
              />
            )}
          </div>
        </div>
      </div>

      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 z-20 flex items-center gap-1 rounded-lg border bg-white/95 p-1 shadow-sm">
        <button
          className="grid size-7 place-items-center rounded hover:bg-muted"
          onClick={() => setScale((s) => Math.max(MIN_SCALE, s * 0.85))}
          title="Zoom out"
        >
          <ZoomOut className="size-4" />
        </button>
        <span className="w-11 text-center text-xs tabular-nums text-muted-foreground">
          {Math.round(scale * 100)}%
        </span>
        <button
          className="grid size-7 place-items-center rounded hover:bg-muted"
          onClick={() => setScale((s) => Math.min(MAX_SCALE, s * 1.18))}
          title="Zoom in"
        >
          <ZoomIn className="size-4" />
        </button>
        <button
          className="grid size-7 place-items-center rounded hover:bg-muted"
          onClick={fitPage}
          title="Fit page"
        >
          <Maximize2 className="size-4" />
        </button>
      </div>
    </div>
  );
}

function ElementOverlay({
  el,
  scale,
  selected,
  interactive,
  zIndex,
  onSelect,
  onBeginMove,
  onBeginResize,
}: {
  el: LayoutElement;
  scale: number;
  selected: boolean;
  interactive: boolean;
  zIndex: number;
  onSelect: () => void;
  onBeginMove: (e: React.PointerEvent) => void;
  onBeginResize: (e: React.PointerEvent, dir: string) => void;
}) {
  const { document } = useEditor();
  const mapFrame = document.layout.elements.find((e) => e.type === "map-frame");
  const svg = renderElement(el, document, {
    mapFrame: mapFrame
      ? { x: mapFrame.x, y: mapFrame.y, w: mapFrame.w, h: mapFrame.h }
      : { x: 0, y: 0, w: 0, h: 0 },
    layers: document.layers,
  });

  return (
    <div
      className={cn(
        "group absolute select-none",
        interactive ? "cursor-move" : "pointer-events-none"
      )}
      style={{
        left: el.x * scale,
        top: el.y * scale,
        width: el.w * scale,
        height: el.h * scale,
        zIndex,
        opacity: el.visible ? 1 : 0.15,
      }}
      onPointerDown={(e) => {
        onSelect();
        onBeginMove(e);
      }}
    >
      <svg
        className="pointer-events-none h-full w-full"
        width={el.w * scale}
        height={el.h * scale}
        viewBox={`0 0 ${el.w} ${el.h}`}
        preserveAspectRatio="none"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {selected && interactive && (
        <div className="pointer-events-none absolute -inset-px rounded-sm ring-1 ring-[var(--accent,#b53a1e)]" />
      )}
      {selected && interactive && (
        <div className="absolute -top-0.5 -right-0.5 flex items-center">
          {RESIZE_HANDLES.map((dir) => (
            <span
              key={dir}
              className="pointer-events-auto absolute grid size-2.5 cursor-nwse-resize place-items-center bg-[var(--accent,#b53a1e)]"
              style={handlePos(dir)}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onBeginResize(e, dir);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function handlePos(dir: string): React.CSSProperties {
  switch (dir) {
    case "nw": return { left: -3, top: -3 };
    case "n": return { left: "calc(50% - 5px)", top: -3 };
    case "ne": return { right: -3, top: -3 };
    case "e": return { right: -3, top: "calc(50% - 5px)" };
    case "se": return { right: -3, bottom: -3 };
    case "s": return { left: "calc(50% - 5px)", bottom: -3 };
    case "sw": return { left: -3, bottom: -3 };
    case "w": return { left: -3, top: "calc(50% - 5px)" };
    default: return {};
  }
}

function ElementHandles({
  rect,
  scale,
  onBeginResize,
}: {
  rect: LayoutElement;
  scale: number;
  onBeginResize: (e: React.PointerEvent, dir: string) => void;
}) {
  return (
    <div
      className="pointer-events-none absolute z-20"
      style={{
        left: rect.x * scale,
        top: rect.y * scale,
        width: rect.w * scale,
        height: rect.h * scale,
      }}
    >
      {RESIZE_HANDLES.map((dir) => (
        <div
          key={dir}
          className="pointer-events-auto absolute size-2 rounded-full border border-white bg-[var(--accent,#b53a1e)] shadow"
          style={handlePos(dir)}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onBeginResize(e, dir);
          }}
        />
      ))}
    </div>
  );
}
