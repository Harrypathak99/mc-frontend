"use client";

import * as React from "react";
import Link from "next/link";
import { useEditor } from "@/lib/editor/store";
import { PageCanvas } from "@/components/editor/page-canvas";
import { LayersPanel } from "@/components/editor/layers-panel";
import { ElementsPanel } from "@/components/editor/elements-panel";
import { Toolbar } from "@/components/editor/toolbar";
import { StatusBar } from "@/components/editor/status-bar";
import { pageDimensions } from "@/lib/gis/document";
import { Brand } from "@/components/common/brand";

type Props = {
  /** Called when the user hits Save. Persists + resolves to a map URL. */
  onSave: () => Promise<string | void>;
  isSaving?: boolean;
  /** For guest mode, a banner nudging users to save. */
  guest?: boolean;
};

export function EditorShell({ onSave, isSaving, guest }: Props) {
  const { document } = useEditor();
  const { width, height } = pageDimensions(document.page);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      {/* Top toolbar */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-3">
        <Link href="/" className="flex items-center gap-2">
          <Brand variant="mark" markClassName="size-7" />
        </Link>
        <div className="h-6 w-px bg-border" />
        <Toolbar onSave={onSave} isSaving={isSaving} />
      </header>

      {guest && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b bg-amber-50 px-4 py-1.5 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <span>
            You&apos;re editing in guest mode. Save your map to keep it.
          </span>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Left: layers */}
        <aside className="hidden w-72 shrink-0 overflow-y-auto border-r bg-muted/30 md:block">
          <LayersPanel />
        </aside>

        {/* Center: the page */}
        <main className="relative flex min-w-0 flex-1 flex-col">
          <PageCanvas />
        </main>

        {/* Right: elements */}
        <aside className="hidden w-60 shrink-0 overflow-y-auto border-l bg-muted/30 lg:block">
          <ElementsPanel />
        </aside>
      </div>

      {/* Status bar */}
      <StatusBar width={width} height={height} />
    </div>
  );
}
