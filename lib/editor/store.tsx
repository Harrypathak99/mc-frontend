"use client";

import * as React from "react";
import type { MapDocument } from "@/lib/gis/document";

/**
 * Editor state: a single mutable document + undo/redo history.
 *
 * `document` is treated immutably — every mutation produces a new object
 * that is pushed onto the history stack. Undo/redo walks that stack.
 */

type Action =
  | { type: "replace"; doc: MapDocument }
  | { type: "patch"; patch: (doc: MapDocument) => MapDocument; label: string }
  | { type: "setView"; view: Partial<MapDocument["map"]> }
  | { type: "selectElement"; id: string | null }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "reset"; doc: MapDocument };

type EditorState = {
  document: MapDocument;
  /** Undo stack of documents (newest first). */
  past: MapDocument[];
  /** Redo stack. */
  future: MapDocument[];
  lastLabel: string;
  /** Currently selected layout element (shared between panel + canvas). */
  selectedElementId: string | null;
};

function reducer(state: EditorState, action: Action): EditorState {
  switch (action.type) {
    case "replace": {
      return { document: action.doc, past: [], future: [], lastLabel: "", selectedElementId: null };
    }
    case "reset": {
      return {
        document: action.doc,
        past: [state.document, ...state.past].slice(0, 50),
        future: [],
        lastLabel: "Reset",
        selectedElementId: null,
      };
    }
    case "patch": {
      const next = action.patch(state.document);
      if (next === state.document) return state;
      return {
        document: next,
        past: [state.document, ...state.past].slice(0, 50),
        future: [],
        lastLabel: action.label,
        selectedElementId: state.selectedElementId,
      };
    }
    case "setView": {
      // View changes (pan/zoom) don't create undo steps.
      return { ...state, document: { ...state.document, map: { ...state.document.map, ...action.view } } };
    }
    case "selectElement": {
      return { ...state, selectedElementId: action.id };
    }
    case "undo": {
      if (state.past.length === 0) return state;
      const [prev, ...rest] = state.past;
      return {
        document: prev,
        past: rest,
        future: [state.document, ...state.future].slice(0, 50),
        lastLabel: "Undo",
        selectedElementId: state.selectedElementId,
      };
    }
    case "redo": {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        document: next,
        past: [state.document, ...state.past].slice(0, 50),
        future: rest,
        lastLabel: "Redo",
        selectedElementId: state.selectedElementId,
      };
    }
    default:
      return state;
  }
}

type EditorContextValue = {
  document: MapDocument;
  canUndo: boolean;
  canRedo: boolean;
  lastLabel: string;
  patch: (patch: (doc: MapDocument) => MapDocument, label?: string) => void;
  replace: (doc: MapDocument) => void;
  setView: (view: Partial<MapDocument["map"]>) => void;
  selectElement: (id: string | null) => void;
  selectedElementId: string | null;
  undo: () => void;
  redo: () => void;
};

const EditorContext = React.createContext<EditorContextValue | null>(null);

export function EditorProvider({
  initialDocument,
  children,
}: {
  initialDocument: MapDocument;
  children: React.ReactNode;
}) {
  const [state, dispatch] = React.useReducer(reducer, {
    document: initialDocument,
    past: [],
    future: [],
    lastLabel: "",
    selectedElementId: null,
  });

  const value = React.useMemo<EditorContextValue>(
    () => ({
      document: state.document,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      lastLabel: state.lastLabel,
      patch: (patch, label) =>
        dispatch({ type: "patch", patch, label: label ?? "Edit" }),
      replace: (doc) => dispatch({ type: "replace", doc }),
      setView: (view) => dispatch({ type: "setView", view }),
      selectElement: (id) => dispatch({ type: "selectElement", id }),
      selectedElementId: state.selectedElementId,
      undo: () => dispatch({ type: "undo" }),
      redo: () => dispatch({ type: "redo" }),
    }),
    [state]
  );

  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  );
}

export function useEditor() {
  const ctx = React.useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used within EditorProvider");
  return ctx;
}
