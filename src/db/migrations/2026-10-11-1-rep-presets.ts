import * as Y from "yjs";
import { collection } from "../db.ts";

const REP_PRESETS: Record<string, { min: number; max: number }> = {
  low: { min: 6, max: 8 },
  medium: { min: 8, max: 12 },
  high: { min: 12, max: 15 },
};

export function replaceRepPresetsWithRanges(doc: Y.Doc) {
  for (const exercise of collection(doc, "exercises").values()) {
    const reps = exercise.get("reps");
    if (typeof reps === "string" && reps in REP_PRESETS) {
      exercise.set("reps", REP_PRESETS[reps]);
    }
  }
}
