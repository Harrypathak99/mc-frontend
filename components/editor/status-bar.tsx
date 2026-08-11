"use client";

import { useEditor } from "@/lib/editor/store";

export function StatusBar({ width, height }: { width: number; height: number }) {
  const { document } = useEditor();
  const layers = document.layers.length;
  const visible = document.layers.filter((l) => l.visible).length;

  return (
    <footer className="flex h-7 shrink-0 items-center gap-4 border-t px-3 text-[11px] text-muted-foreground">
      <span>
        {width} × {height} mm
      </span>
      <span className="uppercase">{document.page.orientation}</span>
      <span>{document.page.dpi} DPI</span>
      <span className="hidden sm:inline">
        {visible}/{layers} layers
      </span>
      <span className="ml-auto hidden tabular-nums md:inline">
        {document.map.center[1].toFixed(4)}, {document.map.center[0].toFixed(4)} · z{document.map.zoom.toFixed(1)}
      </span>
    </footer>
  );
}
