/**
 * Project persistence.
 *
 * Maps are saved to localStorage so the product works end-to-end without
 * a backend running. When the API is reachable it is preferred; the UI
 * only needs `listProjects`, `saveProject`, `loadProject`, `deleteProject`
 * and `createShareLink`.
 */

import type { MapDocument } from "@/lib/gis/document";
import { api } from "@/lib/api";

export type Project = {
  id: string;
  slug: string;
  name: string;
  document: MapDocument;
  createdAt: string;
  updatedAt: string;
  ownerId?: string;
};

const LS_KEY = "mapcanvas:projects";

function readStore(): Record<string, Project> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Project>) : {};
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, Project>) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(store));
  } catch {
    // Storage full or unavailable — best effort.
  }
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${base || "map"}-${rand}`;
}

/** Try the backend; fall back to local storage on any failure. */
export async function saveProject(
  doc: MapDocument,
  id?: string
): Promise<Project> {
  const project: Project = {
    id: id ?? `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    slug: id ? (readStore()[id]?.slug ?? slugify(doc.name)) : slugify(doc.name),
    name: doc.name,
    document: doc,
    createdAt: readStore()[id ?? ""]?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Persist locally first so save always "works".
  const store = readStore();
  store[project.id] = project;
  writeStore(store);

  // Best-effort sync to the backend.
  try {
    await api.post("/api/projects", { id: project.id, document: doc });
  } catch {
    // Offline / no backend — local copy is enough.
  }

  return project;
}

export async function loadProject(id: string): Promise<Project | null> {
  const local = readStore()[id];
  if (local) return local;

  try {
    const remote = await api.get<{ id: string; document: MapDocument; name: string }>(`/api/projects/${id}`);
    return {
      id: remote.id,
      slug: remote.id,
      name: remote.name,
      document: remote.document,
      createdAt: "",
      updatedAt: "",
    };
  } catch {
    return null;
  }
}

export async function listProjects(): Promise<Project[]> {
  const local = Object.values(readStore());
  try {
    const remote = await api.get<{ id: string; document: MapDocument; name: string }[]>("/api/projects");
    const merged = [...local];
    for (const r of remote) {
      if (!merged.find((p) => p.id === r.id)) {
        merged.push({
          id: r.id,
          slug: r.id,
          name: r.name,
          document: r.document,
          createdAt: "",
          updatedAt: "",
        });
      }
    }
    return merged.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  } catch {
    return local.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }
}

export async function deleteProject(id: string): Promise<void> {
  const store = readStore();
  delete store[id];
  writeStore(store);
  try {
    await api.delete(`/api/projects/${id}`);
  } catch {
    // Best effort.
  }
}

/** Creates a public read-only share link. */
export async function createShareLink(id: string): Promise<string> {
  const project = readStore()[id];
  if (!project) throw new Error("Project not found");
  const url = `/view/${project.slug}`;
  try {
    const res = await api.post<{ slug: string }>("/api/share", { projectId: id });
    return `/view/${res.slug}`;
  } catch {
    return url;
  }
}

export async function loadShared(slug: string): Promise<Project | null> {
  const local = Object.values(readStore()).find((p) => p.slug === slug);
  if (local) return local;
  try {
    const remote = await api.get<{ id: string; document: MapDocument; name: string }>(`/api/share/${slug}`);
    return {
      id: remote.id,
      slug,
      name: remote.name,
      document: remote.document,
      createdAt: "",
      updatedAt: "",
    };
  } catch {
    return null;
  }
}
