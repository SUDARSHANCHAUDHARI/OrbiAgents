import type { SpriteData } from "../types";

// One cache per zoom, dropped when zoom changes: the web camera zoom is continuous,
// so keeping every zoom would retain a full canvas set per resize forever.
let cacheZoom = NaN;
let cache = new WeakMap<SpriteData, HTMLCanvasElement>();
const outlines = new WeakMap<SpriteData, SpriteData>();

export function getCachedSprite(sprite: SpriteData, zoom: number): HTMLCanvasElement {
  if (zoom !== cacheZoom) { cache = new WeakMap(); cacheZoom = zoom; }
  const hit = cache.get(sprite);
  if (hit) return hit;

  const rows = sprite.length;
  const cols = rows > 0 ? sprite[0].length : 0;
  const cv = document.createElement("canvas");
  cv.width  = Math.max(1, cols * zoom);
  cv.height = Math.max(1, rows * zoom);
  const cx = cv.getContext("2d")!;
  cx.imageSmoothingEnabled = false;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const color = sprite[r][c];
      if (!color) continue;
      cx.fillStyle = color;
      cx.fillRect(c * zoom, r * zoom, zoom, zoom);
    }
  }
  cache.set(sprite, cv);
  return cv;
}

// Memoised so the selected-agent outline is rasterised once, not every frame.
export function getOutlineSprite(sprite: SpriteData): SpriteData {
  const hit = outlines.get(sprite);
  if (hit) return hit;
  const rows = sprite.length;
  const cols = rows > 0 ? sprite[0].length : 0;
  const out: string[][] = Array.from({ length: rows + 2 }, () =>
    new Array<string>(cols + 2).fill("")
  );
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!sprite[r][c]) continue;
      const er = r + 1, ec = c + 1;
      if (!out[er - 1][ec]) out[er - 1][ec] = "#FFFFFF";
      if (!out[er + 1][ec]) out[er + 1][ec] = "#FFFFFF";
      if (!out[er][ec - 1]) out[er][ec - 1] = "#FFFFFF";
      if (!out[er][ec + 1]) out[er][ec + 1] = "#FFFFFF";
    }
  }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (sprite[r][c]) out[r + 1][c + 1] = "";
  outlines.set(sprite, out);
  return out;
}

export function flipHorizontal(sprite: SpriteData): SpriteData {
  return sprite.map(row => [...row].reverse());
}
