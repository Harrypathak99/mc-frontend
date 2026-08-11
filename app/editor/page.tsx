"use client";

import * as React from "react";
import { EditorWorkspace } from "@/components/editor/editor-workspace";
import { createEmptyDocument } from "@/lib/gis/document-factory";
import { Brand } from "@/components/common/brand";
import type { MapDocument } from "@/lib/gis/document";

const DRAFT_KEY = "mapcanvas:draft";

export default function EditorPage() {
  const [doc] = React.useState<MapDocument | null>(() => {
    if (typeof window === "undefined") return null;
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as MapDocument;
      } catch {
        // fall through to empty doc
      }
    }
    return createEmptyDocument();
  });

  // Consume the draft after the initial render. Doing this inside the
  // useState initializer would remove the draft on React StrictMode's
  // first invocation and hand the editor an empty document.
  React.useEffect(() => {
    sessionStorage.removeItem(DRAFT_KEY);
  }, []);

  if (!doc) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Brand variant="mark" markClassName="size-10 animate-pulse" />
      </div>
    );
  }

  return <EditorWorkspace initialDocument={doc} guest />;
}
