"use client";

import * as React from "react";
import { loadShared } from "@/lib/editor/storage";
import { Brand } from "@/components/common/brand";
import { Button } from "@/components/ui/button";
import { pageDimensions, type MapDocument } from "@/lib/gis/document";
import { renderElement } from "@/lib/gis/layout-render";
import { MapView } from "@/components/editor/map-view";
import { Download, Pencil, Home } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function ViewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [doc, setDoc] = React.useState<MapDocument | null | "missing">(null);

  React.useEffect(() => {
    let active = true;
    params.then(({ slug }) => {
      loadShared(slug).then((project) => {
        if (!active) return;
        setDoc(project ? project.document : "missing");
      });
    });
    return () => {
      active = false;
    };
  }, [params]);

  if (doc === null) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Brand variant="mark" markClassName="size-10 animate-pulse" />
      </div>
    );
  }

  if (doc === "missing") {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4">
        <h1 className="font-heading text-2xl font-semibold">Map unavailable</h1>
        <p className="max-w-sm text-center text-sm text-muted-foreground">
          The share link is invalid or the map was removed.
        </p>
        <Button asChild>
          <Link href="/">
            <Home /> Go home
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/50">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur">
        <div className="flex items-center gap-2">
          <Brand variant="mark" markClassName="size-7" />
          <span className="font-heading font-semibold">{doc.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              import("@/lib/editor/export").then(({ exportPng }) =>
                exportPng(doc, doc.page.dpi)
                  .then((blob) => {
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = `${doc.name.replace(/[^a-z0-9-_ ]/gi, "").trim() || "map"}.png`;
                    a.click();
                    URL.revokeObjectURL(a.href);
                  })
                  .catch(() => toast.error("Export failed"))
              );
            }}
          >
            <Download /> PNG
          </Button>
          <Button asChild size="sm">
            <Link href="/new">
              <Pencil /> Make your own
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex items-start justify-center px-4 py-10">
        <MapPreview doc={doc} />
      </main>
    </div>
  );
}

/** Static, non-interactive preview of the page. */
function MapPreview({ doc }: { doc: MapDocument }) {
  const { width, height } = pageDimensions(doc.page);
  const scale = 1.4; // px per mm for the preview

  const frame = doc.layout.elements.find((e) => e.type === "map-frame");
  const mapFrame = frame
    ? { x: frame.x, y: frame.y, w: frame.w, h: frame.h }
    : { x: 15, y: 30, w: width - 30, h: height - 60 };

  return (
    <div
      className="relative shrink-0 bg-white shadow-2xl shadow-black/20"
      style={{ width: width * scale, height: height * scale }}
    >
      {frame && frame.visible && (
        <div
          className="pointer-events-none absolute overflow-hidden"
          style={{
            left: mapFrame.x * scale,
            top: mapFrame.y * scale,
            width: mapFrame.w * scale,
            height: mapFrame.h * scale,
          }}
        >
          <MapView
            layers={doc.layers}
            center={doc.map.center}
            zoom={doc.map.zoom}
            bearing={doc.map.bearing}
            onViewChange={() => {}}
          />
        </div>
      )}
      {doc.layout.elements
        .filter((e) => e.type !== "map-frame" && e.visible)
        .map((el) => (
          <svg
            key={el.id}
            className="pointer-events-none absolute"
            width={el.w * scale}
            height={el.h * scale}
            viewBox={`0 0 ${el.w} ${el.h}`}
            preserveAspectRatio="none"
            style={{ left: el.x * scale, top: el.y * scale }}
            dangerouslySetInnerHTML={{
              __html: renderElement(el, doc, { mapFrame, layers: doc.layers }),
            }}
          />
        ))}
    </div>
  );
}
