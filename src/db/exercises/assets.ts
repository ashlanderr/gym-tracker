// Exercise pictures, keyed by the `image` field of the catalog entries. Vite
// pulls the folders in, so a new picture needs no import line. The balanced
// copies come from scripts/balance-exercise-images.cjs: background keyed out,
// the figure's luminance centroid on the canvas center, one visual size for
// all of them.
import type { Exercise } from "./types.ts";

const originals = import.meta.glob("./assets/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const balanced = import.meta.glob("./assets/balanced/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

function byImage(files: Record<string, string>, folder: string) {
  const out: Record<string, string> = {};
  for (const [path, url] of Object.entries(files)) {
    out[path.slice(folder.length + 1).replace(/\.webp$/, "")] = url;
  }
  return out;
}

export const EXERCISE_IMAGES = byImage(originals, "./assets");

export const EXERCISE_BALANCED_IMAGES = byImage(balanced, "./assets/balanced");

// The balanced copy of the exercise's picture, the raw frame while the
// balanced build is missing; undefined for exercises without a picture.
export function exerciseImage(exercise: Exercise): string | undefined {
  if (!exercise.image) return undefined;
  return (
    EXERCISE_BALANCED_IMAGES[exercise.image] ?? EXERCISE_IMAGES[exercise.image]
  );
}
