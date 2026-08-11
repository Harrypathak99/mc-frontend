"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/common/brand";
import { parseFile, isSupportedFile, type ParsedData } from "@/lib/gis/parse";
import { buildDocument } from "@/lib/gis/document-factory";
import { TEMPLATES, templateCategories } from "@/config/templates";
import { toast } from "sonner";
import {
  UploadCloud,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  FileJson,
  FileArchive,
  FileType,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

const DRAFT_KEY = "mapcanvas:draft";

type Step = "upload" | "template" | "creating";

const VALIDATION_OK = "All files look good.";

export default function NewMapPage() {
  const router = useRouter();
  const [files, setFiles] = React.useState<File[]>([]);
  const [parsed, setParsed] = React.useState<ParsedData[]>([]);
  const [errors, setErrors] = React.useState<string[]>([]);
  const [step, setStep] = React.useState<Step>("upload");
  const [templateId, setTemplateId] = React.useState<string>("basic");
  const [mapName, setMapName] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);

  const pickFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const selected = Array.from(list);
    setFiles(selected);
    setErrors([]);
    setParsed([]);

    const ok: ParsedData[] = [];
    const errs: string[] = [];
    for (const file of selected) {
      if (!isSupportedFile(file.name)) {
        errs.push(
          `"${file.name}" is not a supported format. Use GeoJSON, KML or Shapefile (.zip).`
        );
        continue;
      }
      try {
        ok.push(await parseFile(file, "unknown"));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Could not read this file.";
        errs.push(msg);
      }
    }
    setParsed(ok);
    setErrors(errs);

    if (ok.length === 0) {
      toast.error("No usable data found in the selected files");
      return;
    }
    setMapName((prev) =>
      prev || ok[0].fileName.replace(/\.(geojson|json|kml|zip)$/i, "").replace(/[_-]+/g, " ").trim()
    );
    if (errs.length === 0) {
      toast.success(VALIDATION_OK);
    } else {
      toast.warning(`${ok.length} file${ok.length > 1 ? "s" : ""} ready, ${errs.length} skipped`);
    }
  };

  const create = async () => {
    setStep("creating");
    try {
      const doc = buildDocument(parsed, { templateId, name: mapName });
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(doc));
      router.push("/editor");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create the map");
      setStep("template");
    }
  };

  const totalFeatures = parsed.reduce((n, p) => n + p.featureCount, 0);

  return (
    <div className="flex min-h-dvh flex-col bg-muted/40">
      <header className="flex h-14 items-center justify-between border-b bg-background px-4">
        <Link href="/" className="flex items-center gap-2">
          <Brand variant="mark" markClassName="size-7" />
          <span className="font-heading font-semibold">New map</span>
        </Link>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <StepDot active={step === "upload"} done={files.length > 0} label="Upload" />
          <StepDot active={step === "template" || step === "creating"} done={parsed.length > 0} label="Template" />
          <StepDot active={step === "creating"} done={false} label="Create" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        {step === "upload" && (
          <div className="space-y-6">
            <div className="text-center">
              <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                Upload your data
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                We&apos;ll check the files, then create a map automatically.
              </p>
            </div>

            <div
              className={cn(
                "relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed bg-background px-6 py-14 text-center transition-colors",
                dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
              )}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                pickFiles(e.dataTransfer.files);
              }}
            >
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".geojson,.json,.kml,.zip"
                className="hidden"
                onChange={(e) => pickFiles(e.target.files)}
              />
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <UploadCloud className="size-7" />
              </span>
              <div>
                <p className="font-medium">Drop files here or click to browse</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  GeoJSON · KML · Shapefile (.zip) — up to 100 MB
                </p>
              </div>
            </div>

            {files.length > 0 && (
              <FileList
                files={files}
                parsed={parsed}
                errors={errors}
                onClear={() => {
                  setFiles([]);
                  setParsed([]);
                  setErrors([]);
                }}
              />
            )}

            <div className="flex justify-end">
              <Button
                size="lg"
                disabled={parsed.length === 0}
                onClick={() => setStep("template")}
              >
                Continue <ArrowRight />
              </Button>
            </div>
          </div>
        )}

        {step === "template" && (
          <div className="space-y-6">
            <div className="text-center">
              <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                Choose a template
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {parsed.length} file{parsed.length > 1 ? "s" : ""} ·{" "}
                {totalFeatures.toLocaleString()} features. You can change everything later.
              </p>
            </div>

            <div className="rounded-2xl border bg-background p-4">
              <label className="text-xs font-medium text-muted-foreground">
                Map name
              </label>
              <input
                value={mapName}
                onChange={(e) => setMapName(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
                placeholder="Untitled map"
              />
            </div>

            {templateCategories().map((cat) => (
              <div key={cat} className="space-y-2">
                <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {cat}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {TEMPLATES.filter((t) => t.category === cat).map((t) => {
                    const selected = templateId === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setTemplateId(t.id)}
                        className={cn(
                          "group rounded-xl border bg-background p-4 text-left transition-all",
                          selected
                            ? "border-primary ring-2 ring-primary/20"
                            : "hover:border-primary/40"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <TemplatePreview templateId={t.id} selected={selected} />
                        </div>
                        <p className="mt-3 font-medium">{t.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {t.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between">
              <Button variant="ghost" size="lg" onClick={() => setStep("upload")}>
                <ArrowLeft /> Back
              </Button>
              <Button size="lg" disabled={!templateId} onClick={create}>
                <Sparkles /> Create map
              </Button>
            </div>
          </div>
        )}

        {step === "creating" && (
          <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
            <Loader2 className="size-10 animate-spin text-primary" />
            <p className="font-medium">Building your map…</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              Fitting your data to the page, choosing a zoom, and generating the layout.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

function StepDot({ active, done, label }: { active: boolean; done: boolean; label: string }) {
  return (
    <span className={cn("flex items-center gap-1.5", active ? "text-foreground" : done ? "text-primary" : "")}>
      <span
        className={cn(
          "grid size-4 place-items-center rounded-full border",
          active ? "border-primary bg-primary text-primary-foreground" : done ? "border-primary bg-primary/15" : "border-border"
        )}
      >
        {done ? <CheckCircle2 className="size-3" /> : null}
      </span>
      {label}
    </span>
  );
}

function TemplatePreview({ templateId, selected }: { templateId: string; selected: boolean }) {
  const t = TEMPLATES.find((x) => x.id === templateId)!;
  const landscape = t.page.orientation === "landscape";
  return (
    <span
      className={cn(
        "block aspect-[2/1.35] w-full rounded-lg border bg-white",
        landscape && "rotate-90 aspect-[1.35/2]"
      )}
      style={{
        background: t.palette.paper,
        boxShadow: selected ? "inset 0 0 0 2px #b53a1e" : "inset 0 0 0 1px rgba(0,0,0,0.08)",
      }}
    />
  );
}

function FileList({
  files,
  parsed,
  errors,
  onClear,
}: {
  files: File[];
  parsed: ParsedData[];
  errors: string[];
  onClear: () => void;
}) {
  const okByIndex: Record<number, ParsedData> = {};
  let pIdx = 0;
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const isSupported = isSupportedFile(file.name);
    if (isSupported) {
      okByIndex[i] = parsed[pIdx];
      pIdx++;
    }
  }

  return (
    <div className="rounded-2xl border bg-background">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-sm font-medium">Selected files</span>
        <button className="text-xs text-muted-foreground hover:text-foreground" onClick={onClear}>
          Clear all
        </button>
      </div>
      <ul className="divide-y">
        {files.map((file, i) => {
          const data = okByIndex[i];
          const failed = !isSupportedFile(file.name);
          return (
            <li key={`${file.name}-${i}`} className="flex items-center gap-3 px-4 py-2.5">
              <FileIcon name={file.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(0)} KB
                </p>
              </div>
              <div className="text-right">
                {failed ? (
                  <span className="flex items-center gap-1 text-xs text-destructive">
                    <AlertCircle className="size-3.5" /> Unsupported
                  </span>
                ) : data ? (
                  <span className="flex items-center gap-1 text-xs text-emerald-600">
                    <CheckCircle2 className="size-3.5" />
                    {data.featureCount.toLocaleString()} features
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs text-destructive">
                    <AlertCircle className="size-3.5" /> Failed
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {errors.length > 0 && (
        <div className="space-y-1 border-t bg-destructive/5 px-4 py-3">
          {errors.map((e, i) => (
            <p key={i} className="flex gap-1.5 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" /> {e}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function FileIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "zip") return <FileArchive className="size-5 text-primary" />;
  if (ext === "kml") return <FileType className="size-5 text-primary" />;
  return <FileJson className="size-5 text-primary" />;
}
