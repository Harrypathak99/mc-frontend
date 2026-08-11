"use client";

import * as React from "react";
import { EditorProvider, useEditor } from "@/lib/editor/store";
import { EditorShell } from "@/components/editor/editor-shell";
import { saveProject } from "@/lib/editor/storage";
import type { MapDocument } from "@/lib/gis/document";

type Props = {
  initialDocument: MapDocument;
  /** Existing project id — save updates it instead of creating a new one. */
  projectId?: string;
  guest?: boolean;
};

function WorkspaceInner({ projectId, guest }: { projectId?: string; guest?: boolean }) {
  const { document } = useEditor();

  const handleSave = async (): Promise<string> => {
    const saved = await saveProject(document, projectId);
    return `/map/${saved.id}`;
  };

  return <EditorShell onSave={handleSave} guest={guest} />;
}

export function EditorWorkspace({ initialDocument, projectId, guest }: Props) {
  return (
    <EditorProvider initialDocument={initialDocument}>
      <WorkspaceInner projectId={projectId} guest={guest} />
    </EditorProvider>
  );
}
