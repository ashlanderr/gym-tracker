import type { PerformanceWeights, PlatesWeights } from "../../db";
import { buildRecommendations } from "./recommendations.ts";
import {
  computeRepRange,
  computeWorkingWeight,
  defaultReps,
} from "./working.ts";
import type { CompletedSetData, DraftSetData } from "./types.ts";

const range = { min: 6, max: 8 };

const barbell: PerformanceWeights = {
  kind: "barbell",
  units: "kg",
  base: 20,
  steps: [1.25, 2.5, 5, 10, 20],
};

function working(weight: number, reps: number): CompletedSetData {
  return { type: "working", weight, reps };
}

function draft(weight?: number): DraftSetData {
  return { type: "working", weight, reps: undefined };
}

describe("working weight", () => {
  const ten = { min: 10, max: 12 };
  const weight = (...sets: CompletedSetData[]) =>
    computeWorkingWeight(sets, ten, {});

  test.each([
    [[working(40, 12), working(40, 10), working(40, 10)], 40],
    [[working(50, 10), working(40, 12), working(40, 10)], 40],
    [[working(40, 12), working(40, 12), working(50, 12)], 50],
    [[working(50, 15), working(40, 15), working(40, 15)], 40],
  ])("is the weight of the last set: %j", (sets, expected) => {
    expect(weight(...sets)).toBe(expected);
  });

  test("leaves out warm-ups", () => {
    const warmUp: CompletedSetData = { type: "warm-up", weight: 60, reps: 12 };
    expect(weight(working(40, 10), warmUp)).toBe(40);
  });

  test("is unknown without working sets", () => {
    expect(weight()).toBeUndefined();
  });
});

describe("back to the range", () => {
  const ten = { min: 10, max: 12 };

  test.each([
    [[working(40, 12), working(40, 10), working(40, 8)], 37.5],
    [[working(40, 8), working(40, 7)], 35],
    [[working(40, 12), working(40, 12), working(50, 6)], 45],
  ])("gives the bottom of the range by 1RM: %j", (sets, expected) => {
    expect(computeWorkingWeight(sets, ten, {})).toBe(expected);
  });

  test("ignores short sets before the last one", () => {
    expect(
      computeWorkingWeight([working(40, 6), working(40, 10)], ten, {}),
    ).toBe(40);
  });

  test("stops at the lightest weight of the inventory", () => {
    expect(
      computeWorkingWeight([working(20, 12), working(20, 5)], ten, {
        performanceWeights: barbell,
      }),
    ).toBe(20);
  });

  test("takes the plates off a weighted exercise", () => {
    expect(
      computeWorkingWeight([working(0, 12), working(0, 5)], ten, {
        exerciseWeights: { type: "positive", selfWeightPercent: 100 },
        selfWeight: 80,
        performanceWeights: {
          kind: "plates",
          units: "kg",
          steps: [1.25, 2.5, 5, 10, 20],
          count: 1,
        },
      }),
    ).toBe(0);
  });

  test("adds help on an assisting machine", () => {
    expect(
      computeWorkingWeight([working(25, 8)], ten, {
        exerciseWeights: { type: "negative", selfWeightPercent: 100 },
        selfWeight: 80,
      }),
    ).toBe(30);
  });

  test("is unknown without the weight of the body", () => {
    expect(
      computeWorkingWeight([working(25, 8)], ten, {
        exerciseWeights: { type: "negative", selfWeightPercent: 100 },
      }),
    ).toBeUndefined();
  });
});

describe("weight increase", () => {
  test("steps up the inventory when every set reached the top", () => {
    const sets = [working(80, 8), working(80, 8), working(80, 8)];
    expect(
      computeWorkingWeight(sets, range, { performanceWeights: barbell }),
    ).toBe(82.5);
  });

  test("waits while a set is below the top", () => {
    const sets = [working(80, 8), working(80, 7), working(80, 8)];
    expect(computeWorkingWeight(sets, range, {})).toBe(80);
  });

  test("waits while a set was done with another weight", () => {
    const sets = [working(70, 8), working(80, 8), working(80, 8)];
    expect(computeWorkingWeight(sets, range, {})).toBe(80);
  });

  test("takes help away on an assisting machine", () => {
    const sets = [working(25, 8), working(25, 8)];
    expect(
      computeWorkingWeight(sets, range, {
        exerciseWeights: { type: "negative", selfWeightPercent: 100 },
        selfWeight: 80,
      }),
    ).toBe(22.5);
  });

  test("has nowhere to go without help left", () => {
    const sets = [working(0, 8), working(0, 8)];
    expect(
      computeWorkingWeight(sets, range, {
        exerciseWeights: { type: "negative", selfWeightPercent: 100 },
        selfWeight: 80,
      }),
    ).toBe(0);
  });

  test("waits for the top of the widened range", () => {
    const sets = [working(20, 8), working(20, 8)];
    expect(computeWorkingWeight(sets, range, {})).toBe(20);
  });

  test("raises once the widened top is reached", () => {
    const sets = [working(20, 12), working(20, 12)];
    expect(computeWorkingWeight(sets, range, {})).toBe(22.5);
  });
});

describe("rep range", () => {
  test("reaches the bottom of the next weight by 1RM", () => {
    expect(computeRepRange(20, range, {})).toEqual({ min: 6, max: 12 });
  });

  test("never narrows the range of the exercise", () => {
    const wide = { min: 8, max: 12 };
    expect(computeRepRange(100, wide, { performanceWeights: barbell })).toEqual(
      wide,
    );
  });

  test("stops at 20 reps", () => {
    expect(computeRepRange(1, range, {})).toEqual({ min: 6, max: 20 });
  });

  test("keeps the range without the weight of the body", () => {
    const assisting = { type: "negative", selfWeightPercent: 100 } as const;
    expect(computeRepRange(25, range, { exerciseWeights: assisting })).toEqual(
      range,
    );
  });
});

describe("default reps", () => {
  const ten = { min: 10, max: 12 };

  test("repeats the reps of the previous set at the same weight", () => {
    expect(defaultReps(40, working(40, 11), ten)).toBe(11);
  });

  test("starts at the bottom of the range at a different weight", () => {
    expect(defaultReps(42.5, working(40, 11), ten)).toBe(10);
  });

  test("starts at the bottom of the range without a previous set", () => {
    expect(defaultReps(40, undefined, ten)).toBe(10);
  });

  test("does not repeat the reps at an unknown weight", () => {
    expect(defaultReps(undefined, working(40, 11), ten)).toBe(10);
  });

  test("repeats the reps without a range when the weight matches", () => {
    expect(defaultReps(20, working(20, 5), undefined)).toBe(5);
  });

  test("is unknown without a weight match and a range", () => {
    expect(defaultReps(22.5, working(20, 5), undefined)).toBeUndefined();
  });
});

describe("placeholders", () => {
  const recommend = (currentSets: DraftSetData[]) =>
    buildRecommendations({
      currentSets,
      previousSets: [working(80, 8), working(80, 8)],
      exerciseReps: range,
    }).map((r) => r.weight);

  test("start with the working weight", () => {
    expect(recommend([draft(), draft()])).toEqual([82.5, 82.5]);
  });

  test("give each working set the range of its weight", () => {
    const sets = buildRecommendations({
      currentSets: [draft(), draft(20)],
      previousSets: [working(20, 12)],
      exerciseReps: range,
    });
    expect(sets.map((r) => r.reps)).toEqual([
      { min: 6, max: 10 },
      { min: 6, max: 12 },
    ]);
  });

  test("repeat the weight of the set above", () => {
    expect(
      recommend([draft(82.5), draft(), draft(), draft(77.5), draft()]),
    ).toEqual([82.5, 82.5, 82.5, 82.5, 77.5]);
  });

  test("repeat the weight above after a short set", () => {
    const short: DraftSetData = { type: "working", weight: 75, reps: 3 };
    expect(recommend([short, draft()])).toEqual([82.5, 75]);
  });
});

describe("machine frame weight", () => {
  const rack: PlatesWeights = {
    kind: "plates",
    units: "kg",
    steps: [1.25, 2.5, 5, 10, 20],
    count: 2,
  };
  const framed: PerformanceWeights = { ...rack, frame: 20 };
  const eight = { min: 8, max: 10 };

  test("the frame keeps the plates step small enough for the range", () => {
    expect(computeRepRange(30, eight, { performanceWeights: rack })).toEqual({
      min: 8,
      max: 12,
    });
    expect(computeRepRange(30, eight, { performanceWeights: framed })).toEqual(
      eight,
    );
  });

  test("a rollback reads its plates back off the frame", () => {
    const ten = { min: 10, max: 12 };
    expect(
      computeWorkingWeight([working(30, 5)], ten, {
        performanceWeights: rack,
      }),
    ).toBe(25);
    expect(
      computeWorkingWeight([working(30, 5)], ten, {
        performanceWeights: framed,
      }),
    ).toBe(22.5);
  });

  test("assisting plates stay on their side of the body", () => {
    const assisting: PerformanceWeights = {
      kind: "plates",
      units: "kg",
      steps: [2.5, 5, 10, 20],
      count: 1,
      frame: 20,
    };
    const context = {
      exerciseWeights: { type: "negative", selfWeightPercent: 100 } as const,
      selfWeight: 80,
      performanceWeights: assisting,
    };
    expect(computeRepRange(25, range, context)).toEqual({ min: 6, max: 10 });
    expect(computeRepRange(60, range, context)).toEqual(range);
  });

  test("a warm-up is planned in plates, not with the frame", () => {
    const warmUp: DraftSetData = {
      type: "warm-up",
      weight: undefined,
      reps: undefined,
    };
    const first = (weights: PerformanceWeights) =>
      buildRecommendations({
        currentSets: [warmUp, draft()],
        previousSets: [working(30, 8)],
        exerciseReps: range,
        performanceWeights: weights,
      })[0].weight;
    expect(first(rack)).toBe(17.5);
    expect(first(framed)).toBe(10);
  });
});

describe("dumbbells", () => {
  const dumbbells: PerformanceWeights = {
    kind: "dumbbell",
    units: "kg",
    count: 2,
    ranges: [{ from: 10, to: 20, step: 2 }],
    excluded: [14],
  };
  const context = { performanceWeights: dumbbells };

  test("a wider gap to the next pair widens the range", () => {
    const even = computeRepRange(20, range, context);
    const gap = computeRepRange(24, range, context);
    expect(gap.max).toBeGreaterThan(even.max);
  });

  test("a short set drops to a pair that is in the gym", () => {
    expect(computeWorkingWeight([working(32, 3)], range, context)).toBe(24);
  });

  test("a passed pair rises over the excluded one", () => {
    const top = computeRepRange(24, range, context).max;
    expect(computeWorkingWeight([working(24, top)], range, context)).toBe(32);
  });
});
