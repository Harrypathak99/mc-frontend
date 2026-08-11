"use client";

import * as React from "react";
import { useEditor } from "@/lib/editor/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { createId, cn } from "@/lib/utils";
import {
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Trash2,
  Plus,
  Circle,
  Minus,
  Square,
  Layers,
} from "lucide-react";
import { parseFile, type ParsedData } from "@/lib/gis/parse";
import { toast } from "sonner";
import type { MapDocument, MapLayer } from "@/lib/gis/document";

function KindIcon({ kind }: { kind: string }) {
  if (kind === "point") return <Circle className="size-3.5 fill-current" />;
  if (kind === "line") return <Minus className="size-3.5" />;
  return <Square className="size-3.5 fill-current" />;
}

export function LayersPanel() {
  const { document, patch } = useEditor();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const selected = document.layers.find((l) => l.id === selectedId);

  const addLayers = async (files: FileList) => {
    try {
      const parsed: ParsedData[] = [];
      for (const file of Array.from(files)) {
        parsed.push(await parseFile(file, "unknown"));
      }
      const startIndex = document.layers.length;
      patch(
        (doc) => ({
          ...doc,
          layers: [
            ...doc.layers,
            ...parsed.map((p) => ({
              id: createId("layer"),
              name: p.fileName
                .replace(/\.(geojson|json|kml|zip)$/i, "")
                .replace(/[_-]+/g, " ")
                .trim()
                .slice(0, 40),
              visible: true,
              geometryKind: p.geometryKind,
              data: p.geojson,
              style:
                p.geometryKind === "line"
                  ? { fillColor: "#3d6ea5", fillOpacity: 1, strokeColor: "#3d6ea5", strokeWidth: 1.4 }
                  : p.geometryKind === "point"
                    ? { fillColor: "#b53a1e", fillOpacity: 1, strokeColor: "#ffffff", strokeWidth: 0.6 }
                    : { fillColor: "#3d6ea5", fillOpacity: 0.55, strokeColor: "#3d6ea5", strokeWidth: 0.8 },
              labels: { enabled: false, field: null, size: 10, halo: 2, placement: p.geometryKind === "line" ? "line" : "point" } as MapLayer["labels"],
              categorized: null,
            })),
          ],
        }),
        "Add layer"
      );
      setSelectedId(document.layers[startIndex]?.id ?? null);
      toast.success(`Added ${parsed.length} layer${parsed.length > 1 ? "s" : ""}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read file");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-3 py-2.5">
        <h2 className="text-sm font-semibold">Layers</h2>
        <input
          ref={fileRef}
          type="file"
          accept=".geojson,.json,.kml,.zip"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && addLayers(e.target.files)}
        />
        <Button
          variant="ghost"
          size="xs"
          onClick={() => fileRef.current?.click()}
        >
          <Plus />
          Add
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {document.layers.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <Layers className="size-8 text-muted-foreground/40" />
            <p className="px-4 text-xs text-muted-foreground">
              No layers yet. Add a GeoJSON, KML or SHP file.
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {document.layers.map((layer, index) => {
              const isSel = selectedId === layer.id;
              return (
                <li
                  key={layer.id}
                  className={cn(
                    "group flex items-center gap-2 rounded-md border border-transparent px-2 py-1.5 transition-colors",
                    isSel && "border-border bg-background shadow-sm"
                  )}
                >
                  <button
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      patch(
                        (doc) => ({
                          ...doc,
                          layers: doc.layers.map((l) =>
                            l.id === layer.id ? { ...l, visible: !l.visible } : l
                          ),
                        }),
                        layer.visible ? "Hide layer" : "Show layer"
                      )
                    }
                    title={layer.visible ? "Hide layer" : "Show layer"}
                  >
                    {layer.visible ? <Eye className="size-4" /> : <EyeOff className="size-4 text-muted-foreground/50" />}
                  </button>

                  <button
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    onClick={() => setSelectedId(isSel ? null : layer.id)}
                  >
                    <span className={cn("text-muted-foreground", !layer.visible && "opacity-40")}>
                      <KindIcon kind={layer.geometryKind} />
                    </span>
                    <span
                      className={cn(
                        "truncate text-sm",
                        !layer.visible && "text-muted-foreground line-through"
                      )}
                    >
                      {layer.name}
                    </span>
                  </button>

                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === 0}
                      onClick={() =>
                        patch((doc) => moveLayer(doc, layer.id, "up"), "Reorder layer")
                      }
                      title="Bring to front"
                    >
                      <ChevronUp className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === document.layers.length - 1}
                      onClick={() =>
                        patch((doc) => moveLayer(doc, layer.id, "down"), "Reorder layer")
                      }
                      title="Send to back"
                    >
                      <ChevronDown className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="text-destructive"
                      onClick={() => {
                        patch((doc) => ({
                          ...doc,
                          layers: doc.layers.filter((l) => l.id !== layer.id),
                        }), "Delete layer");
                        if (selectedId === layer.id) setSelectedId(null);
                      }}
                      title="Delete layer"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {selected && (
        <LayerProperties
          key={selected.id}
          layerId={selected.id}
        />
      )}
    </div>
  );
}

function moveLayer(
  doc: MapDocument,
  id: string,
  dir: "up" | "down"
): MapDocument {
  const layers = [...doc.layers];
  const idx = layers.findIndex((l) => l.id === id);
  if (idx < 0) return doc;
  const target = dir === "up" ? idx - 1 : idx + 1;
  if (target < 0 || target >= layers.length) return doc;
  const [l] = layers.splice(idx, 1);
  layers.splice(target, 0, l);
  return { ...doc, layers };
}

function LayerProperties({ layerId }: { layerId: string }) {
  const { document, patch } = useEditor();
  const layer = document.layers.find((l) => l.id === layerId);
  if (!layer) return null;

  const set = (patchDoc: Partial<typeof layer>) => {
    patch(
      (doc) => ({
        ...doc,
        layers: doc.layers.map((l) => (l.id === layerId ? { ...l, ...patchDoc } : l)),
      }),
      "Update layer"
    );
  };

  const fields = layer.data.features[0]?.properties
    ? Object.keys(layer.data.features[0].properties).filter(
        (k) => typeof layer.data.features[0].properties![k] !== "object"
      )
    : [];

  return (
    <div className="border-t bg-background">
      <div className="px-3 py-2.5">
        <Label className="text-xs text-muted-foreground">Layer name</Label>
        <Input
          value={layer.name}
          className="mt-1 h-7"
          onChange={(e) => set({ name: e.target.value })}
        />
      </div>

      <div className="space-y-3 px-3 pb-3">
        {/* Style */}
        <Section label="Style">
          <div className="grid grid-cols-2 gap-2">
            <ColorField
              label="Fill / line"
              value={layer.style.fillColor}
              onChange={(c) => set({ style: { ...layer.style, fillColor: c } })}
            />
            <ColorField
              label="Outline"
              value={layer.style.strokeColor}
              onChange={(c) => set({ style: { ...layer.style, strokeColor: c } })}
            />
          </div>
          <RangeField
            label={`Opacity ${Math.round(layer.style.fillOpacity * 100)}%`}
            min={0}
            max={1}
            step={0.05}
            value={layer.style.fillOpacity}
            onChange={(v) => set({ style: { ...layer.style, fillOpacity: v } })}
          />
          <RangeField
            label={`Outline width ${layer.style.strokeWidth}px`}
            min={0}
            max={6}
            step={0.1}
            value={layer.style.strokeWidth}
            onChange={(v) => set({ style: { ...layer.style, strokeWidth: v } })}
          />
        </Section>

        {/* Labels */}
        <Section label="Labels">
          <div className="flex items-center justify-between">
            <span className="text-sm">Show labels</span>
            <Switch
              checked={layer.labels.enabled}
              onCheckedChange={(v) => set({ labels: { ...layer.labels, enabled: v } })}
            />
          </div>
          {layer.labels.enabled && (
            <div className="space-y-2">
              <Select
                value={layer.labels.field ?? "none"}
                onValueChange={(v) => set({ labels: { ...layer.labels, field: v === "none" ? null : v } })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Label field" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {fields.map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <RangeField
                label={`Size ${layer.labels.size}px`}
                min={6}
                max={30}
                step={1}
                value={layer.labels.size}
                onChange={(v) => set({ labels: { ...layer.labels, size: v } })}
              />
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-medium text-muted-foreground uppercase">{label}</h4>
      {children}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (c: string) => void }) {
  return (
    <label className="flex items-center gap-1.5">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="size-6 cursor-pointer rounded border border-border bg-transparent p-0.5"
      />
      <span className="text-xs text-muted-foreground">{label}</span>
    </label>
  );
}

function RangeField({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent,#b53a1e)]"
      />
    </label>
  );
}
