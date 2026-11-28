import * as Y from "yjs";
import { replaceDumbbellStepWithRanges } from "./2026-11-08-4-dumbbell-ranges.ts";

test("replaces the dumbbell step with a range and leaves other weights", () => {
  const doc = new Y.Doc();
  const performances = doc.getMap<Y.Map<unknown>>("performances");
  const weights = [
    { units: "kg", steps: 2.5, count: 2 },
    { units: "lbs", steps: 5, count: 1 },
    { units: "kg", base: 5, steps: 10 },
    { units: "kg", base: 20, steps: [5, 10], count: 2 },
    undefined,
  ];
  for (const w of weights) {
    performances.set(String(performances.size), new Y.Map([["weights", w]]));
  }

  replaceDumbbellStepWithRanges(doc);

  expect([...performances.values()].map((p) => p.get("weights"))).toEqual([
    {
      units: "kg",
      count: 2,
      ranges: [{ from: 2.5, to: 40, step: 2.5 }],
      excluded: [],
    },
    {
      units: "lbs",
      count: 1,
      ranges: [{ from: 5, to: 90, step: 5 }],
      excluded: [],
    },
    { units: "kg", base: 5, steps: 10 },
    { units: "kg", base: 20, steps: [5, 10], count: 2 },
    undefined,
  ]);
});
