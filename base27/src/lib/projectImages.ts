type ResolvedProjectImage = {
  width: number;
  height: number;
  srcSet?: string;
};

export const PROJECT_HERO_IMAGE_SIZES = "(orientation: portrait) 90vw, 58vw";
export const PROJECT_GALLERY_IMAGE_SIZES =
  "(min-width: 768px) calc(100vw - 6rem), calc(100vw - 3rem)";
export const PROJECT_NEXT_IMAGE_SIZES = "(min-width: 768px) 12rem, 8rem";

// Replaced by the shared Vite catalogue with the exact imported asset URLs.
// A tuple holds the original URL, intrinsic size, and (URL,width) pairs.
type ImageRow = [string, number, number, ...(string | number)[]];
const catalog: ImageRow[] = [];
const rows = new Map(catalog.map(row => [row[0],row]));
const resolved = new Map<string, ResolvedProjectImage>();

export function getProjectImageMetadata(src: string): ResolvedProjectImage | undefined {
  const hit = resolved.get(src);
  if (hit) return hit;
  const row = rows.get(src);
  if (!row) return undefined;
  const meta: ResolvedProjectImage = { width: row[1], height: row[2] };
  if (row.length > 3) {
    const candidates = [];
    for (let i = 3; i < row.length; i += 2) candidates.push(row[i] + " " + row[i + 1] + "w");
    candidates.push(src + " " + meta.width + "w");
    meta.srcSet = candidates.join(", ");
  }
  resolved.set(src, meta);
  return meta;
}
