import * as Y from "yjs";
import {
  addPerformance,
  queryPreviousPerformances,
  type Performance,
  type PerformanceWeights,
} from "./performances.ts";
import type { Store } from "./doc.ts";

const MACHINE: PerformanceWeights = {
  kind: "machine",
  units: "kg",
  base: 5,
  steps: 5,
  count: 1,
};

function store(): Store {
  return { personal: new Y.Doc(), hasServer: false };
}

function performance(id: string, props: Partial<Performance>): Performance {
  return {
    id,
    user: "u",
    workout: "w",
    exercise: "e",
    order: 0,
    startedAt: 0,
    ...props,
  };
}

test("keeps performances of any exercise started no later than the moment", () => {
  const s = store();
  addPerformance(
    s,
    performance("pull", { exercise: "pulldown", startedAt: 10, weights: MACHINE }),
  );
  addPerformance(
    s,
    performance("raise", { exercise: "side-raise", startedAt: 20, weights: MACHINE }),
  );
  addPerformance(s, performance("future", { startedAt: 30 }));
  addPerformance(
    s,
    performance("archived", { startedAt: 20, archived: true }),
  );

  expect(
    queryPreviousPerformances(s, 20)
      .map((p) => p.id)
      .sort(),
  ).toEqual(["pull", "raise"]);
});
