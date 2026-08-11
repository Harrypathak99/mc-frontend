"use client";

import * as React from "react";
import { useEditor } from "@/lib/editor/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Undo2,
  Redo2,
  Save,
  Share2,
  Download,
  Settings2,
  Eye,
  Loader2,
  Copy,
  Check,
} from "lucide-react";
import {
  PAGE_SIZES,
  pageDimensions,
  type PageSettings,
  type PageSizeId,
} from "@/lib/gis/document";

export function Toolbar({
  onSave,
  isSaving,
}: {
  onSave: () => Promise<string | void>;
  isSaving?: boolean;
}) {
  const { document, patch, undo, redo, canUndo, canRedo } = useEditor();
  const [saving, setSaving] = React.useState(false);
  const [shareOpen, setShareOpen] = React.useState(false);
  const [pageOpen, setPageOpen] = React.useState(false);
  const [shareUrl, setShareUrl] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const nameRef = React.useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    setSaving(true);
    try {
      const url = await onSave();
      if (url) {
        toast.success("Map saved");
        if (typeof window !== "undefined" && url.startsWith("/")) {
          // Guest save → move to the owned editor.
          window.location.href = url;
        }
      } else {
        toast.success("Map saved");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    try {
      // Save first, then share the persisted id.
      const url = await onSave();
      setShareUrl(url && url.startsWith("/") ? url : null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not share");
    }
  };

  const copyShare = async () => {
    if (!shareUrl) return;
    const full = `${window.location.origin}${shareUrl}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copy failed — select the URL manually");
    }
  };

  const applyPageSettings = (next: PageSettings) => {
    patch((doc) => {
      const { width, height } = pageDimensions(next);
      return {
        ...doc,
        page: { ...next, width, height },
      };
    }, "Change page settings");
    setPageOpen(false);
  };

  const dpi = document.page.dpi;

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      {/* Name */}
      <div className="flex min-w-0 items-center gap-1.5">
        <Input
          ref={nameRef}
          value={document.name}
          onChange={(e) => patch((doc) => ({ ...doc, name: e.target.value }), "Rename map")}
          className="h-8 w-44 min-w-0 font-medium sm:w-56"
        />
      </div>

      <div className="h-6 w-px bg-border" />

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          title="Undo"
          disabled={!canUndo}
          onClick={undo}
        >
          <Undo2 />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          title="Redo"
          disabled={!canRedo}
          onClick={redo}
        >
          <Redo2 />
        </Button>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        {/* Page settings */}
        <Dialog open={pageOpen} onOpenChange={setPageOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm">
              <Settings2 />
              <span className="hidden xl:inline">Page</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Page settings</DialogTitle>
              <DialogDescription>
                Choose paper size, orientation and export resolution.
              </DialogDescription>
            </DialogHeader>
            <PageSettingsForm
              page={document.page}
              onApply={applyPageSettings}
            />
          </DialogContent>
        </Dialog>

        {/* Export */}
        <ExportButton doc={document} dpi={dpi} />

        {/* Share */}
        <Dialog open={shareOpen} onOpenChange={setShareOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 />
              Share
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Share this map</DialogTitle>
              <DialogDescription>
                Anyone with the link can view a read-only copy of your map.
              </DialogDescription>
            </DialogHeader>
            {shareUrl ? (
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={`${typeof window !== "undefined" ? window.location.origin : ""}${shareUrl}`}
                  className="font-mono text-xs"
                />
                <Button variant="outline" size="sm" onClick={copyShare}>
                  {copied ? <Check /> : <Copy />}
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Save the map first to generate a share link.
              </p>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Close</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Save */}
        <Button size="sm" onClick={handleSave} disabled={saving || isSaving}>
          {saving || isSaving ? <Loader2 className="animate-spin" /> : <Save />}
          {saving || isSaving ? "Saving…" : "Save"}
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          title="Preview mode (read-only)"
          onClick={() => toast.info("Preview mode coming soon")}
        >
          <Eye />
        </Button>
      </div>
    </div>
  );
}

function PageSettingsForm({
  page,
  onApply,
}: {
  page: PageSettings;
  onApply: (next: PageSettings) => void;
}) {
  const [size, setSize] = React.useState<PageSizeId>(
    page.size === "custom" ? "custom" : page.size
  );
  const [orientation, setOrientation] = React.useState(page.orientation);
  const [dpi, setDpi] = React.useState(page.dpi);

  const build = (): PageSettings => {
    const base = PAGE_SIZES[size as keyof typeof PAGE_SIZES];
    const { width, height } = pageDimensions({
      size: size as PageSizeId,
      orientation,
      width: base ? base.width : 297,
      height: base ? base.height : 210,
      unit: "mm",
      dpi,
    });
    return {
      size: size as PageSizeId,
      orientation,
      width,
      height,
      unit: "mm",
      dpi,
    };
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Paper size</Label>
          <Select value={size} onValueChange={(v) => setSize(v as PageSizeId)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PAGE_SIZES).map(([key, v]) => (
                <SelectItem key={key} value={key}>
                  {v.label} ({v.width}×{v.height} mm)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Orientation</Label>
          <Select value={orientation} onValueChange={(v) => setOrientation(v as PageSettings["orientation"])}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="portrait">Portrait</SelectItem>
              <SelectItem value="landscape">Landscape</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Resolution (DPI)</Label>
        <Select value={String(dpi)} onValueChange={(v) => setDpi(Number(v))}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="150">150 DPI (web)</SelectItem>
            <SelectItem value="300">300 DPI (print)</SelectItem>
            <SelectItem value="600">600 DPI (high)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <DialogFooter>
        <Button onClick={() => onApply(build())}>Apply</Button>
      </DialogFooter>
    </div>
  );
}

function ExportButton({ doc, dpi }: { doc: ReturnType<typeof useEditor>["document"]; dpi: number }) {
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState<null | "png" | "pdf">(null);

  const doExport = async (kind: "png" | "pdf") => {
    setBusy(kind);
    try {
      const { exportPng, exportPdf } = await import("@/lib/editor/export");
      const blob =
        kind === "png"
          ? await exportPng(doc, dpi)
          : await exportPdf(doc, dpi);
      const a = document.createElement("a");
      const safe = doc.name.replace(/[^a-z0-9-_ ]/gi, "").trim() || "map";
      a.href = URL.createObjectURL(blob);
      a.download = `${safe}.${kind === "png" ? "png" : "pdf"}`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success(`${kind.toUpperCase()} exported`);
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Export failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Download />
          <span className="hidden xl:inline">Export</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Export map</DialogTitle>
          <DialogDescription>
            {pageDimensions(doc.page).width} × {pageDimensions(doc.page).height} mm at {dpi} DPI
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            className="flex h-24 flex-col gap-2"
            disabled={busy !== null}
            onClick={() => doExport("png")}
          >
            {busy === "png" ? <Loader2 className="animate-spin" /> : <Download />}
            PNG image
          </Button>
          <Button
            variant="outline"
            className="flex h-24 flex-col gap-2"
            disabled={busy !== null}
            onClick={() => doExport("pdf")}
          >
            {busy === "pdf" ? <Loader2 className="animate-spin" /> : <Download />}
            PDF (vector)
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          PDF keeps title, border, north arrow and scale bar as vectors.
        </p>
      </DialogContent>
    </Dialog>
  );
}
