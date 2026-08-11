"use client";

import * as React from "react";
import { EditorWorkspace } from "@/components/editor/editor-workspace";
import { loadProject } from "@/lib/editor/storage";
import { Brand } from "@/components/common/brand";
import { Button } from "@/components/ui/button";
import type { MapDocument } from "@/lib/gis/document";
import Link from "next/link";

export default function MapPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [doc, setDoc] = React.useState<MapDocument | null | "missing">(null);
  const [projectId, setProjectId] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    let active = true;
    params.then(({ id }) => {
      loadProject(id).then((project) => {
        if (!active) return;
        setProjectId(id);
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
        <h1 className="font-heading text-2xl font-semibold">Map not found</h1>
        <p className="max-w-sm text-center text-sm text-muted-foreground">
          This map doesn&apos;t exist, or it lives on another device. Saved maps are
          stored locally in this browser.
        </p>
        <Button asChild>
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    );
  }

  return <EditorWorkspace initialDocument={doc} projectId={projectId} />;
}
