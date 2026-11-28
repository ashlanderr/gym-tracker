import * as Y from "yjs";
import { collection } from "../db.ts";

// One shape with optional fields meant every equipment could pretend to be
// any other, so the bag splits into the four kinds the equipment already
// uses. The old data tells them apart by itself: ranges are dumbbells, a
// numeric step is a stack, plates go with a bar into barbells and stand
// alone on plate stations, everything else was never a valid inventory and
// goes.
export function splitWeightsByKind(doc: Y.Doc) {
  for (const performance of collection(doc, "performances").values()) {
    const weights = performance.get("weights") as
      | {
          units: string;
          base?: number;
          frame?: number;
          steps?: number | number[];
          additional?: number;
          count?: number;
        }
      | undefined;
    if (!weights) continue;

    if ("ranges" in weights) {
      performance.set("weights", { kind: "dumbbell", ...weights });
    } else if (typeof weights.steps === "number") {
      performance.set("weights", {
        kind: "machine",
        units: weights.units,
        base: weights.base ?? 0,
        steps: weights.steps,
        additional: weights.additional,
        count: weights.count ?? 1,
      });
    } else if (Array.isArray(weights.steps)) {
      if (weights.base === undefined) {
        performance.set("weights", {
          kind: "plates",
          units: weights.units,
          steps: weights.steps,
          frame: weights.frame,
          count: weights.count ?? 1,
        });
      } else {
        performance.set("weights", {
          kind: "barbell",
          units: weights.units,
          base: weights.base,
          steps: weights.steps,
        });
      }
    } else {
      performance.delete("weights");
    }
  }
}
