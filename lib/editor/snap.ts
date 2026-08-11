/**
 * Snap + alignment guides for layout elements.
 *
 * Positions are in millimetres relative to the page top-left. Snapping
 * targets: page edges, page center line, map-frame edges, and the edges
 * of other visible elements. All values are mm.
 */

export type Rect = { x: number; y: number; w: number; h: number };

export const SNAP_THRESHOLD = 2; // mm

/** The interesting snap lines for a rect (4 edges + center axes). */
export function rectLines(r: Rect): number[] {
  return [
    r.x,
    r.x + r.w,
    r.y,
    r.y + r.h,
    r.x + r.w / 2,
    r.y + r.h / 2,
  ];
}

export function horizontalLines(r: Rect): number[] {
  return [r.x, r.x + r.w, r.x + r.w / 2];
}

export function verticalLines(r: Rect): number[] {
  return [r.y, r.y + r.h, r.y + r.h / 2];
}

export type SnapResult = {
  rect: Rect;
  /** Vertical guide positions to draw (page-relative mm). */
  guidesX: number[];
  /** Horizontal guide positions to draw. */
  guidesY: number[];
};

/**
 * Snaps a dragged/resized rect against a set of reference rects.
 * `horizontal` lines come from x-edges, `vertical` from y-edges.
 */
export function snapRect(
  draft: Rect,
  references: Rect[],
  pageW: number,
  pageH: number
): SnapResult {
  const guidesX: number[] = [];
  const guidesY: number[] = [];
  const targetsX: number[] = [0, pageW];
  const targetsY: number[] = [0, pageH];

  for (const r of references) {
    targetsX.push(r.x, r.x + r.w);
    targetsY.push(r.y, r.y + r.h);
  }
  // Also snap center-to-center and center-to-edge.
  for (const r of references) {
    targetsX.push(r.x + r.w / 2);
    targetsY.push(r.y + r.h / 2);
  }

  let bestX: number | null = null;
  let bestY: number | null = null;
  let bestDx = Infinity;
  let bestDy = Infinity;

  for (const tx of targetsX) {
    for (const dx of [draft.x, draft.x + draft.w, draft.x + draft.w / 2]) {
      const d = Math.abs(dx - tx);
      if (d < SNAP_THRESHOLD && d < bestDx) {
        bestDx = d;
        bestX = tx;
      }
    }
  }
  for (const ty of targetsY) {
    for (const dy of [draft.y, draft.y + draft.h, draft.y + draft.h / 2]) {
      const d = Math.abs(dy - ty);
      if (d < SNAP_THRESHOLD && d < bestDy) {
        bestDy = d;
        bestY = ty;
      }
    }
  }

  let { x, y } = draft;
  if (bestX !== null) {
    // Keep the element's size: align whichever edge is closest.
    const edges = [draft.x, draft.x + draft.w, draft.x + draft.w / 2];
    const idx = edges.indexOf(
      edges.reduce((a, b) =>
        Math.abs(b - bestX!) < Math.abs(a - bestX!) ? b : a
      )
    );
    if (idx === 0) x = bestX;
    else if (idx === 1) x = bestX - draft.w;
    else x = bestX - draft.w / 2;
    guidesX.push(bestX);
  }
  if (bestY !== null) {
    const edges = [draft.y, draft.y + draft.h, draft.y + draft.h / 2];
    const idx = edges.indexOf(
      edges.reduce((a, b) =>
        Math.abs(b - bestY!) < Math.abs(a - bestY!) ? b : a
      )
    );
    if (idx === 0) y = bestY;
    else if (idx === 1) y = bestY - draft.h;
    else y = bestY - draft.h / 2;
    guidesY.push(bestY);
  }

  return { rect: { ...draft, x, y }, guidesX, guidesY };
}
