"use client";

import * as React from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { buildBasemapStyle, buildMapStyle } from "@/lib/gis/maplibre-style";
import type { MapLayer } from "@/lib/gis/document";
import { combineBBoxes, computeBBox } from "@/lib/gis/map-utils";

type Props = {
  layers: MapLayer[];
  center: [number, number];
  zoom: number;
  bearing: number;
  /** Called when the user pans/zooms/rotates the map (on interaction end). */
  onViewChange: (view: { center: [number, number]; zoom: number; bearing: number }) => void;
  /** Increment to request a fit-to-extent of the visible layers. */
  fitSignal?: number;
};

// Stable reference so style diffing against the fallback keeps working.
const FALLBACK_STYLE = buildBasemapStyle() as maplibregl.StyleSpecification;

export function MapView({ layers, center, zoom, bearing, onViewChange, fitSignal = 0 }: Props) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const lastEmit = React.useRef({ center, zoom, bearing });
  const [failed, setFailed] = React.useState(false);

  // Keep the latest callback in a ref so effects can call it without being
  // re-triggered when the parent re-creates the inline arrow function.
  const onViewChangeRef = React.useRef(onViewChange);
  React.useEffect(() => {
    onViewChangeRef.current = onViewChange;
  });

  // Current style built from the document layers. Memoized so it only changes
  // when `layers` actually change (stable reference = cheap diffing).
  const builtStyle = React.useMemo(() => {
    const built = buildMapStyle(layers);
    return built
      ? ({ ...built.style, sources: built.sources } as maplibregl.StyleSpecification)
      : null;
  }, [layers]);

  // The style that is currently on the map (constructor style or last applied).
  const lastAppliedRef = React.useRef<maplibregl.StyleSpecification | null>(
    builtStyle ?? FALLBACK_STYLE
  );

  // Create the map once. The initial style is baked in at construction so we
  // never call setStyle() before the map has finished loading its style.
  React.useEffect(() => {
    if (!containerRef.current) return;
    const cleanups: (() => void)[] = [];
    let map: maplibregl.Map | null = null;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: builtStyle ?? FALLBACK_STYLE,
        center,
        zoom,
        bearing,
        renderWorldCopies: false,
        maxPitch: 0,
        // Double-click is reserved for entering the layout drag mode on the
        // frame in the editor canvas, so the default double-click-zoom is off.
        doubleClickZoom: false,
      });
    } catch (err) {
      console.error("MapCanvas: failed to initialise MapLibre", err);
      const failTimer = setTimeout(() => setFailed(true), 0);
      cleanups.push(() => clearTimeout(failTimer));
    }

    if (map) {
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
      mapRef.current = map;

      const emit = () => {
        const c = map.getCenter();
        lastEmit.current = {
          center: [c.lng, c.lat],
          zoom: map.getZoom(),
          bearing: map.getBearing(),
        };
        onViewChange(lastEmit.current);
      };
      map.on("moveend", emit);
      map.on("zoomend", emit);
      map.on("rotateend", emit);

      const resize = () => map.resize();
      const ro = new ResizeObserver(resize);
      if (containerRef.current) ro.observe(containerRef.current);

      cleanups.push(() => {
        ro.disconnect();
        map.remove();
        mapRef.current = null;
      });
    }

    return () => {
      for (const fn of cleanups) fn();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the latest view in a ref so callbacks/effects read fresh values.
  const viewRef = React.useRef({ center, zoom, bearing });
  React.useEffect(() => {
    viewRef.current = { center, zoom, bearing };
  });

  // Push programmatic view changes (fit, zoom buttons).
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.loaded()) return;
    const v = viewRef.current;
    const c = map.getCenter();
    const moved =
      Math.abs(c.lng - v.center[0]) > 1e-9 ||
      Math.abs(c.lat - v.center[1]) > 1e-9 ||
      Math.abs(map.getZoom() - v.zoom) > 1e-4 ||
      Math.abs(map.getBearing() - v.bearing) > 1e-4;
    if (moved) {
      map.jumpTo({ center: v.center, zoom: v.zoom, bearing: v.bearing });
    }
  }, [center, zoom, bearing]);

  // Swap the style when the layers change. `setStyle` preserves the camera, so
  // the current view is left untouched. MapLibre only fires `load` once (on the
  // first style), so subsequent swaps are applied when the map goes `idle`.
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const apply = () => {
      const next = builtStyle ?? FALLBACK_STYLE;
      if (lastAppliedRef.current === next) return;
      // MapLibre may keep internal references to the style object it is handed,
      // so hand over a fresh copy to guarantee the memoized style is never
      // mutated and the shared `osm`/data sources are always present.
      map.setStyle(JSON.parse(JSON.stringify(next)));
      lastAppliedRef.current = next;
    };

    const onIdle = () => {
      if (!map.isStyleLoaded()) return;
      map.resize();
      apply();
    };

    map.on("idle", onIdle);
    if (map.isStyleLoaded()) {
      apply();
    }

    return () => {
      map.off("idle", onIdle);
    };
  }, [builtStyle]);

  // Fit the map to the visible layers' extent. Runs when the editor bumps the
  // signal (a layer was added), or on load when the saved view does not overlap
  // the data extent (so maps saved with an off-screen view still show data).
  // Waits for `idle` because `load` only fires once in MapLibre.
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const visible = layers.filter((l) => l.visible);
    const bbox = combineBBoxes(visible.map((l) => computeBBox(l.data)));
    if (!bbox) return;
    const [west, south, east, north] = bbox;

    let done = false;
    const run = () => {
      if (done) return;
      done = true;
      map.fitBounds(
        [
          [west, south],
          [east, north],
        ],
        { padding: 40, duration: 0, maxZoom: 18 }
      );
      const c = map.getCenter();
      onViewChangeRef.current({
        center: [c.lng, c.lat],
        zoom: map.getZoom(),
        bearing: map.getBearing(),
      });
    };

    // fitSignal > 0 → explicit request (layer added): always fit.
    // fitSignal === 0 → initial load: only fit if the saved view misses the data.
    const wantFit = () => {
      if (fitSignal > 0) return true;
      const c = map.getCenter();
      const spanX = Math.max(east - west, 1e-6);
      const spanY = Math.max(north - south, 1e-6);
      return (
        c.lng < west - spanX * 0.5 ||
        c.lng > east + spanX * 0.5 ||
        c.lat < south - spanY * 0.5 ||
        c.lat > north + spanY * 0.5
      );
    };

    if (map.loaded()) {
      if (wantFit()) run();
    } else {
      const onIdle = () => {
        if (!map.loaded()) return;
        map.off("idle", onIdle);
        if (wantFit()) run();
      };
      map.on("idle", onIdle);
      return () => {
        map.off("idle", onIdle);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitSignal]);

  return failed ? (
    <div className="grid h-full w-full place-items-center p-4 text-center text-xs text-muted-foreground">
      Map preview unavailable (WebGL could not start).
    </div>
  ) : (
    <div ref={containerRef} className="h-full w-full" />
  );
}
