"use client";

import * as React from "react";
import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { listProjects, deleteProject, type Project } from "@/lib/editor/storage";
import { pageDimensions } from "@/lib/gis/document";
import { renderElement } from "@/lib/gis/layout-render";
import { Map as MapIcon, Plus, Trash2, Clock, Pencil, Share2 } from "lucide-react";
import { toast } from "sonner";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = React.useState<Project[] | null>(null);

  React.useEffect(() => {
    listProjects().then(setProjects);
  }, []);

  if (!user) return null;

  const firstName = user.firstName;
  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const handleDelete = async (id: string) => {
    await deleteProject(id);
    setProjects((p) => (p ? p.filter((x) => x.id !== id) : p));
    toast.success("Map deleted");
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={`${firstName}'s maps`}
        description={today}
        actions={
          <Button asChild>
            <Link href="/new">
              <Plus />
              New map
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* New map card */}
        <Link
          href="/new"
          className="group flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-muted transition-colors group-hover:bg-primary/10">
            <Plus className="size-6" />
          </span>
          <span className="text-sm font-medium">Create a new map</span>
        </Link>

        {projects === null
          ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
            ))
          : projects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onDelete={() => handleDelete(p.id)}
              />
            ))}
      </div>

      {projects !== null && projects.length === 0 && (
        <div className="rounded-2xl border bg-card p-10 text-center">
          <MapIcon className="mx-auto size-10 text-muted-foreground/40" />
          <h2 className="mt-4 font-heading text-lg font-semibold">No maps yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Upload a GeoJSON, KML or Shapefile and MapCanvas will build a
            publication-ready map for you automatically.
          </p>
          <Button asChild className="mt-5">
            <Link href="/new">
              <Plus /> Create your first map
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function ProjectCard({
  project,
  onDelete,
}: {
  project: Project;
  onDelete: () => void;
}) {
  const { width, height } = pageDimensions(project.document.page);
  const updated = new Date(project.updatedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  return (
    <div className="group relative overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-md">
      <div className="aspect-[4/3] bg-muted/60">
        <MapThumbnail project={project} />
      </div>
      <div className="flex items-center justify-between gap-2 p-4">
        <div className="min-w-0">
          <p className="truncate font-medium">{project.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" />
            {updated} · {width}×{height} mm
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon-sm"
            asChild
            title="Open editor"
          >
            <Link href={`/map/${project.id}`}>
              <Pencil />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            asChild
            title="Share"
          >
            <Link href={`/view/${project.slug}`}>
              <Share2 />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive"
            onClick={onDelete}
            title="Delete"
          >
            <Trash2 />
          </Button>
        </div>
      </div>
    </div>
  );
}

function MapThumbnail({ project }: { project: Project }) {
  const doc = project.document;
  const { width, height } = pageDimensions(doc.page);
  const frame = doc.layout.elements.find((e) => e.type === "map-frame");
  const mapFrame = frame
    ? { x: frame.x, y: frame.y, w: frame.w, h: frame.h }
    : { x: 15, y: 30, w: width - 30, h: height - 60 };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      <rect width={width} height={height} fill="#ffffff" />
      <rect
        x={mapFrame.x}
        y={mapFrame.y}
        width={mapFrame.w}
        height={mapFrame.h}
        fill="#eef1f4"
        stroke="#c9c4ba"
        strokeWidth="0.3"
      />
      {doc.layout.elements
        .filter((e) => e.type !== "map-frame" && e.visible)
        .map((el) => {
          const svg = renderElement(el, doc, { mapFrame, layers: doc.layers });
          // Grid is drawn in absolute page coordinates by the renderer.
          const wrapped =
            el.type === "grid"
              ? svg
              : `<g transform="translate(${el.x}, ${el.y})">${svg}</g>`;
          return (
            <g
              key={el.id}
              dangerouslySetInnerHTML={{ __html: wrapped }}
            />
          );
        })}
    </svg>
  );
}
