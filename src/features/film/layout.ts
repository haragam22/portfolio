/** Where the film frame and the brief card go on screen. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const RATIO = 2.39;
/** Frame scale at the peak of a hold's push-in (the card takes the freed quarter). */
export const PUSHED = 0.75;
const GAP = 24;
const MARGIN = 16;

/** The 2.39:1 frame, pushed in by k (0..1) against the band's left edge, centred vertically. */
export function frameRect(vw: number, vh: number, k: number): Rect {
  const width = Math.min(vw, vh * RATIO);
  const height = width / RATIO;
  const left = (vw - width) / 2;
  const top = (vh - height) / 2;
  const s = 1 - (1 - PUSHED) * k;
  return { left, top: top + (height * (1 - s)) / 2, width: width * s, height: height * s };
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

/** Right of the screen if it fits, else left, else below it; always inside the band and the margins. */
export function placeCard(
  screen: Box,
  card: { w: number; h: number },
  view: { w: number; bandTop: number; bandBot: number },
): { left: number; top: number } {
  const clampY = (y: number) => Math.max(view.bandTop + MARGIN, Math.min(view.bandBot - card.h - MARGIN, y));
  const clampX = (x: number) => Math.max(MARGIN, Math.min(view.w - card.w - MARGIN, x));
  const midY = clampY((screen.y0 + screen.y1) / 2 - card.h / 2);
  if (screen.x1 + GAP + card.w <= view.w - MARGIN) return { left: screen.x1 + GAP, top: midY };
  if (screen.x0 - GAP - card.w >= MARGIN) return { left: screen.x0 - GAP - card.w, top: midY };
  return { left: clampX((screen.x0 + screen.x1) / 2 - card.w / 2), top: clampY(screen.y1 + GAP) };
}
