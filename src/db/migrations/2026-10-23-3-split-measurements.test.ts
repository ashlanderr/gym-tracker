import * as Y from "yjs";
import { splitMeasurementsByType } from "./2026-10-23-3-split-measurements.ts";

test("splits weight and height into a record each", () => {
  const doc = new Y.Doc();
  const measurements = doc.getMap<Y.Map<unknown>>("measurements");
  const combined: [string, number, number, number][] = [
    ["c", 3, 81, 180],
    ["a", 1, 0, 180],
    ["b", 2, 80, 180],
    ["d", 4, 82, 181],
  ];
  for (const [id, createdAt, weight, height] of combined) {
    measurements.set(
      id,
      new Y.Map<unknown>([
        ["user", "user"],
        ["createdAt", createdAt],
        ["weight", weight],
        ["height", height],
      ]),
    );
  }

  splitMeasurementsByType(doc);

  expect(
    [...measurements.values()]
      .map((m) => [m.get("type"), m.get("createdAt"), m.get("value")])
      .sort(),
  ).toEqual([
    ["height", 1, 180],
    ["height", 4, 181],
    ["weight", 2, 80],
    ["weight", 3, 81],
    ["weight", 4, 82],
  ]);
});
