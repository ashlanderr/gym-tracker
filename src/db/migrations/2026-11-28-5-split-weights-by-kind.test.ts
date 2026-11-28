import * as Y from "yjs";
import { splitWeightsByKind } from "./2026-11-28-5-split-weights-by-kind.ts";

test("splits the weights bag into the kinds of the equipment", () => {
  const doc = new Y.Doc();
  const performances = doc.getMap<Y.Map<unknown>>("performances");
  const weights = [
    {
      units: "kg",
      count: 2,
      ranges: [{ from: 2, to: 10, step: 2 }],
      excluded: [4],
    },
    { units: "kg", base: 5, steps: 5, additional: 2.5, count: 2 },
    { units: "lbs", base: 20, steps: [5, 10, 20], count: 2 },
    { units: "kg", steps: [2.5, 5], count: 1, frame: 20 },
    { units: "kg" },
  ];
  for (const w of weights) {
    performances.set(String(performances.size), new Y.Map([["weights", w]]));
  }

  splitWeightsByKind(doc);

  expect([...performances.values()].map((p) => p.get("weights"))).toEqual([
    {
      kind: "dumbbell",
      units: "kg",
      count: 2,
      ranges: [{ from: 2, to: 10, step: 2 }],
      excluded: [4],
    },
    {
      kind: "machine",
      units: "kg",
      base: 5,
      steps: 5,
      additional: 2.5,
      count: 2,
    },
    { kind: "barbell", units: "lbs", base: 20, steps: [5, 10, 20] },
    { kind: "plates", units: "kg", steps: [2.5, 5], frame: 20, count: 1 },
    undefined,
  ]);
});
