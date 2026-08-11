"use client";

import * as React from "react";
import { useEditor } from "@/lib/editor/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createId, cn } from "@/lib/utils";
import {
  Type,
  Heading1,
  Heading2,
  List,
  Compass,
  Ruler,
  Grid3X3,
  SquareDashed,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  Frame,
  GripVertical,
  ChevronDown,
  MoreHorizontal,
} from "lucide-react";
import { pageDimensions, type LayoutElement, type LayoutElementType } from "@/lib/gis/document";

const ELEMENT_TYPES: {
  type: LayoutElementType;
  label: string;
  icon: React.ReactNode;
  defaults: { w: number; h: number; props: Record<string, unknown> };
}[] = [
  { type: "title", label: "Title", icon: <Heading1 className="size-4" />, defaults: { w: 150, h: 12, props: { text: "Map Title", size: 24, align: "center" } } },
  { type: "subtitle", label: "Subtitle", icon: <Heading2 className="size-4" />, defaults: { w: 150, h: 8, props: { text: "Subtitle", size: 12, align: "center" } } },
  { type: "legend", label: "Legend", icon: <List className="size-4" />, defaults: { w: 48, h: 60, props: { title: "Legend" } } },
  { type: "north-arrow", label: "North arrow", icon: <Compass className="size-4" />, defaults: { w: 16, h: 18, props: { style: "simple", size: 16 } } },
  { type: "scale-bar", label: "Scale bar", icon: <Ruler className="size-4" />, defaults: { w: 70, h: 8, props: { segments: 3 } } },
  { type: "grid", label: "Grid", icon: <Grid3X3 className="size-4" />, defaults: { w: 120, h: 80, props: { interval: 500, opacity: 0.3 } } },
  { type: "border", label: "Border", icon: <SquareDashed className="size-4" />, defaults: { w: 180, h: 120, props: { width: 1, color: "#26231e", double: false } } },
  { type: "text", label: "Text", icon: <Type className="size-4" />, defaults: { w: 90, h: 8, props: { text: "Add a note…", size: 9, align: "left" } } },
];

const TYPE_LABEL: Record<LayoutElementType, string> = {
  "map-frame": "Map frame",
  title: "Title",
  subtitle: "Subtitle",
  legend: "Legend",
  "north-arrow": "North arrow",
  "scale-bar": "Scale bar",
  grid: "Grid",
  border: "Border",
  text: "Text",
  image: "Image",
};

export function ElementsPanel() {
  const { document, patch, selectedElementId, selectElement } = useEditor();
  const [dragIndex, setDragIndex] = React.useState<number | null>(null);
  const [dropIndex, setDropIndex] = React.useState<number | null>(null);
  const { width, height } = pageDimensions(document.page);

  // Elements that can be reordered (the map frame is pinned to the back).
  const movable = document.layout.elements.filter((e) => e.type !== "map-frame");

  const addElement = (t: (typeof ELEMENT_TYPES)[number]) => {
    const cx = width / 2;
    const cy = height / 2;
    const el: LayoutElement = {
      id: createId("el"),
      type: t.type,
      visible: true,
      x: Math.max(0, cx - t.defaults.w / 2),
      y: Math.max(0, cy - t.defaults.h / 2),
      w: t.defaults.w,
      h: t.defaults.h,
      props: { ...t.defaults.props },
    };
    patch((doc) => ({ ...doc, layout: { ...doc.layout, elements: [...doc.layout.elements, el] } }), `Add ${t.label}`);
    selectElement(el.id);
  };

  // Moves an element within the reorderable list (keeping the map frame in
  // place). Later in the list = drawn in front on the canvas.
  const reorder = (from: number, to: number) => {
    if (from === to) return;
    patch((doc) => {
      const movables = doc.layout.elements.filter((e) => e.type !== "map-frame");
      const mapFrames = doc.layout.elements.filter((e) => e.type === "map-frame");
      const [moved] = movables.splice(from, 1);
      movables.splice(to, 0, moved);
      const elements: LayoutElement[] = [];
      let m = 0;
      let x = 0;
      for (const e of doc.layout.elements) {
        if (e.type === "map-frame") elements.push(mapFrames[m++]);
        else elements.push(movables[x++]);
      }
      return { ...doc, layout: { ...doc.layout, elements } };
    }, "Reorder element");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-3 py-2.5">
        <h2 className="text-sm font-semibold">Elements</h2>
      </div>

      {/* Add palette */}
      <div className="grid grid-cols-2 gap-1.5 border-b p-2">
        {ELEMENT_TYPES.map((t) => (
          <Button
            key={t.type}
            variant="ghost"
            size="sm"
            className="justify-start gap-1.5 px-2 text-xs"
            onClick={() => addElement(t)}
          >
            {t.icon}
            {t.label}
          </Button>
        ))}
      </div>

      {/* Element list (sortable — bottom of the list = front of the canvas) */}
      <div className="flex-1 overflow-y-auto p-2">
        {document.layout.elements.length === 0 ? (
          <p className="px-3 py-6 text-xs text-muted-foreground">
            Nothing on the page yet. Pick an element above to add it.
          </p>
        ) : (
          <div className="space-y-1">
            <p className="px-1 pb-1 text-[10px] text-muted-foreground">
              Drag to reorder — bottom of the list = front.
            </p>
            {document.layout.elements.map((el) => {
              const isSel = selectedElementId === el.id;
              const sortIndex = el.type === "map-frame" ? -1 : movable.indexOf(el);
              const isDragOver = dropIndex === sortIndex;
              return (
                <div
                  key={el.id}
                  className={cn(
                    "rounded-md border border-transparent",
                    isSel && "border-border bg-background shadow-sm",
                    isDragOver && "border-dashed border-[var(--accent,#b53a1e)]",
                    dragIndex === sortIndex && "opacity-50"
                  )}
                  onDragOver={(e) => {
                    if (el.type === "map-frame") return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDropIndex(sortIndex);
                  }}
                  onDragLeave={() => setDropIndex((d) => (d === sortIndex ? null : d))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropIndex(null);
                    if (el.type === "map-frame" || dragIndex === null) return;
                    reorder(dragIndex, sortIndex);
                    setDragIndex(null);
                  }}
                >
                  <div className="group flex items-center gap-1.5 px-1.5 py-1.5">
                    <span
                      draggable={el.type !== "map-frame"}
                      onDragStart={(e) => {
                        if (el.type === "map-frame") return;
                        setDragIndex(sortIndex);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", String(sortIndex));
                      }}
                      onDragEnd={() => setDragIndex(null)}
                      title={
                        el.type === "map-frame"
                          ? undefined
                          : "Drag to reorder (bottom = front)"
                      }
                      className={cn(
                        "shrink-0 cursor-grab text-muted-foreground/60 hover:text-foreground",
                        el.type === "map-frame" && "cursor-default opacity-30"
                      )}
                    >
                      <GripVertical className="size-4" />
                    </span>

                    <button
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                      onClick={() =>
                        patch(
                          (doc) => ({
                            ...doc,
                            layout: {
                              ...doc.layout,
                              elements: doc.layout.elements.map((e) =>
                                e.id === el.id ? { ...e, visible: !e.visible } : e
                              ),
                            },
                          }),
                          el.visible ? "Hide element" : "Show element"
                        )
                      }
                    >
                      {el.visible ? <Eye className="size-4" /> : <EyeOff className="size-4 text-muted-foreground/50" />}
                    </button>

                    <button
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      onClick={() => selectElement(isSel ? null : el.id)}
                      title="Expand settings / select on canvas"
                    >
                      <span className="text-muted-foreground">
                        {el.type === "map-frame" ? <Frame className="size-4" /> : null}
                      </span>
                      <span className={cn("truncate text-sm", !el.visible && "text-muted-foreground line-through")}>
                        {TYPE_LABEL[el.type]}
                      </span>
                      <ChevronDown
                        className={cn(
                          "ml-auto size-3.5 shrink-0 text-muted-foreground/50 transition-transform",
                          isSel && "rotate-180"
                        )}
                      />
                    </button>

                    {el.type !== "map-frame" && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="shrink-0 text-muted-foreground/60 hover:text-foreground"
                            title="More"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              const copy: LayoutElement = { ...el, id: createId("el"), x: el.x + 4, y: el.y + 4 };
                              patch(
                                (doc) => ({ ...doc, layout: { ...doc.layout, elements: [...doc.layout.elements, copy] } }),
                                "Duplicate element"
                              );
                              selectElement(copy.id);
                            }}
                          >
                            <Copy className="size-4" />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              patch(
                                (doc) => ({
                                  ...doc,
                                  layout: {
                                    ...doc.layout,
                                    elements: doc.layout.elements.filter((e) => e.id !== el.id),
                                  },
                                }),
                                "Delete element"
                              );
                              if (selectedElementId === el.id) selectElement(null);
                            }}
                          >
                            <Trash2 className="size-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  {isSel && (
                    <div className="border-t px-2 py-2">
                      <ElementProperties elementId={el.id} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function ElementProperties({ elementId }: { elementId: string }) {
  const { document, patch } = useEditor();
  const el = document.layout.elements.find((e) => e.id === elementId);
  if (!el) return null;

  const set = (patchObj: Partial<LayoutElement>) => {
    patch(
      (doc) => ({
        ...doc,
        layout: {
          ...doc.layout,
          elements: doc.layout.elements.map((e) => (e.id === elementId ? { ...e, ...patchObj } : e)),
        },
      }),
      "Update element"
    );
  };

  const setProp = (key: string, value: unknown) => {
    set({ props: { ...el.props, [key]: value } });
  };

  return (
    <div className="space-y-3">
      {/* Position */}
      <div className="grid grid-cols-4 gap-2">
        <NumField label="X" value={el.x} onChange={(v) => set({ x: v })} />
        <NumField label="Y" value={el.y} onChange={(v) => set({ y: v })} />
        <NumField label="W" value={el.w} onChange={(v) => set({ w: v })} />
        <NumField label="H" value={el.h} onChange={(v) => set({ h: v })} />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm">Visible</span>
        <Switch
          checked={el.visible}
          onCheckedChange={(v) => set({ visible: v })}
        />
      </div>

      <ElementTypeProps el={el} setProp={setProp} />
    </div>
  );
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <Input
        type="number"
        className="mt-0.5 h-7 px-1.5 text-xs tabular-nums"
        value={Number(value.toFixed(1))}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (!Number.isNaN(v)) onChange(v);
        }}
      />
    </label>
  );
}

function ElementTypeProps({
  el,
  setProp,
}: {
  el: LayoutElement;
  setProp: (key: string, value: unknown) => void;
}) {
  switch (el.type) {
    case "title":
      return (
        <>
          <TextField label="Text" value={(el.props.text as string) ?? ""} onChange={(v) => setProp("text", v)} />
          <NumField label="Font size (pt)" value={Number(el.props.size ?? 24)} onChange={(v) => setProp("size", v)} />
          <AlignField value={(el.props.align as string) ?? "center"} onChange={(v) => setProp("align", v)} />
        </>
      );
    case "subtitle":
      return (
        <>
          <TextField label="Text" value={(el.props.text as string) ?? ""} onChange={(v) => setProp("text", v)} />
          <NumField label="Font size (pt)" value={Number(el.props.size ?? 12)} onChange={(v) => setProp("size", v)} />
          <AlignField value={(el.props.align as string) ?? "center"} onChange={(v) => setProp("align", v)} />
        </>
      );
    case "text":
      return (
        <>
          <TextField label="Text" value={(el.props.text as string) ?? ""} onChange={(v) => setProp("text", v)} />
          <NumField label="Font size (pt)" value={Number(el.props.size ?? 9)} onChange={(v) => setProp("size", v)} />
          <AlignField value={(el.props.align as string) ?? "left"} onChange={(v) => setProp("align", v)} />
        </>
      );
    case "legend":
      return (
        <>
          <TextField label="Title" value={(el.props.title as string) ?? "Legend"} onChange={(v) => setProp("title", v)} />
          <NumField label="Font size (pt)" value={Number(el.props.fontSize ?? 9)} onChange={(v) => setProp("fontSize", v)} />
        </>
      );
    case "north-arrow":
      return (
        <>
          <SelectField
            label="Style"
            value={(el.props.style as string) ?? "simple"}
            options={[
              { value: "simple", label: "Simple" },
              { value: "fancy", label: "Fancy" },
              { value: "solid", label: "Solid" },
            ]}
            onChange={(v) => setProp("style", v)}
          />
          <NumField label="Size (mm)" value={Number(el.props.size ?? 16)} onChange={(v) => setProp("size", v)} />
        </>
      );
    case "scale-bar":
      return (
        <NumField label="Segments" value={Number(el.props.segments ?? 3)} onChange={(v) => setProp("segments", Math.max(2, Math.round(v)))} />
      );
    case "grid":
      return (
        <>
          <NumField label="Interval (m)" value={Number(el.props.interval ?? 500)} onChange={(v) => setProp("interval", v)} />
          <RangeField2 label="Opacity" value={Number(el.props.opacity ?? 0.3)} onChange={(v) => setProp("opacity", v)} />
        </>
      );
    case "border":
      return (
        <>
          <NumField label="Width (mm)" value={Number(el.props.width ?? 1)} onChange={(v) => setProp("width", v)} />
          <div className="flex items-center justify-between">
            <span className="text-sm">Double line</span>
            <Switch
              checked={Boolean(el.props.double)}
              onCheckedChange={(v) => setProp("double", v)}
            />
          </div>
        </>
      );
    case "map-frame":
      return (
        <p className="text-xs text-muted-foreground">
          Drag the map on the canvas to pan. The frame sizes the printed map area.
        </p>
      );
    default:
      return null;
  }
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <Input className="mt-0.5 h-7 text-xs" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function AlignField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <span className="text-[11px] text-muted-foreground">Align</span>
      <div className="flex gap-1">
        {(["left", "center", "right"] as const).map((a) => (
          <Button
            key={a}
            variant={value === a ? "secondary" : "ghost"}
            size="xs"
            onClick={() => onChange(a)}
          >
            {a}
          </Button>
        ))}
      </div>
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <select
        className="h-7 w-full rounded-md border border-input bg-transparent px-2 text-xs"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function RangeField2({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="text-[11px] text-muted-foreground">{label}: {value.toFixed(2)}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent,#b53a1e)]"
      />
    </label>
  );
}
