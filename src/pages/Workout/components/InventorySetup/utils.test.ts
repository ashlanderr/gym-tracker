import { describe, expect, test } from "vitest";
import type { Performance, PerformanceWeights } from "../../../../db";
import {
  findCopySource,
  summarizeWeights,
  toCopyWeights,
} from "./utils.ts";

const DUMBBELLS: PerformanceWeights = {
  kind: "dumbbell",
  units: "kg",
  count: 2,
  ranges: [{ from: 10, to: 40, step: 2 }],
  excluded: [14],
};

const BARBELL: PerformanceWeights = {
  kind: "barbell",
  units: "kg",
  base: 20,
  steps: [20, 1.25, 2.5, 5, 10],
};

const MACHINE: PerformanceWeights = {
  kind: "machine",
  units: "kg",
  base: 5,
  steps: 5,
  additional: 2.5,
  count: 1,
};

const PLATES: PerformanceWeights = {
  kind: "plates",
  units: "kg",
  steps: [1.25, 2.5, 5, 10, 20],
  count: 2,
};

describe("summarizeWeights", () => {
  test("dumbbell pair", () => {
    expect(summarizeWeights(DUMBBELLS)).toBe("Гантели 10,12...40 кг");
  });

  test("single dumbbell", () => {
    expect(
      summarizeWeights({
        ...DUMBBELLS,
        count: 1,
        ranges: [{ from: 5, to: 100, step: 5 }],
      }),
    ).toBe("Гантель 5,10...100 кг");
  });

  test("dumbbell ranges are listed", () => {
    expect(
      summarizeWeights({
        ...DUMBBELLS,
        ranges: [
          { from: 10, to: 40, step: 2 },
          { from: 45, to: 60, step: 5 },
        ],
      }),
    ).toBe("Гантели 10,12...40 кг; 45,50...60 кг");
  });

  test("barbell", () => {
    expect(summarizeWeights(BARBELL)).toBe("Гриф 20 кг + блины 1.25–20 кг");
  });

  test("barbell in pounds", () => {
    expect(
      summarizeWeights({
        kind: "barbell",
        units: "lbs",
        base: 45,
        steps: [45, 2.5],
      }),
    ).toBe("Гриф 45 lb + блины 2.5–45 lb");
  });

  test("machine with add-ons", () => {
    expect(summarizeWeights(MACHINE)).toBe(
      "Стек от 5 кг, шаг 5, доводка 2.5 кг",
    );
  });

  test("machine without add-ons and two stacks", () => {
    expect(
      summarizeWeights({
        kind: "machine",
        units: "lbs",
        base: 10,
        steps: 10,
        count: 2,
      }),
    ).toBe("Два стека от 10 lb, шаг 10 lb");
  });

  test("plates", () => {
    expect(summarizeWeights(PLATES)).toBe("Блины 1.25–20 кг, 2 держателя");
  });

  test("plates with frame", () => {
    expect(summarizeWeights({ ...PLATES, frame: 30 })).toBe(
      "Блины 1.25–20 кг, 2 держателя + рама 30 кг",
    );
  });
});

describe("findCopySource", () => {
  const performance = (
    id: string,
    startedAt: number,
    weights: PerformanceWeights | undefined,
  ): Performance => ({
    id,
    user: "u",
    workout: "w",
    exercise: "e",
    order: 0,
    startedAt,
    weights,
    program: "p",
  });

  test("picks the latest with the matching kind", () => {
    const old = performance("old", 10, BARBELL);
    const recent = performance("recent", 20, BARBELL);
    expect(findCopySource([old, recent], "barbell")?.id).toBe("recent");
  });

  test("ignores other kinds and inventories without weights", () => {
    const otherKind = performance("other", 30, DUMBBELLS);
    const noWeights = performance("none", 40, undefined);
    const match = performance("match", 20, BARBELL);
    expect(
      findCopySource([otherKind, noWeights, match], "barbell")?.id,
    ).toBe("match");
  });

  test("no source is undefined", () => {
    expect(findCopySource([], "barbell")).toBeUndefined();
    expect(
      findCopySource(
        [performance("d", 10, DUMBBELLS)],
        "barbell",
      ),
    ).toBeUndefined();
  });
});

describe("toCopyWeights", () => {
  test("plates lose the frame: it belongs to the machine", () => {
    expect(toCopyWeights({ ...PLATES, frame: 30 })).toEqual({
      ...PLATES,
      frame: undefined,
    });
  });

  test("other kinds are copied as they are", () => {
    expect(toCopyWeights(MACHINE)).toBe(MACHINE);
    expect(toCopyWeights(BARBELL)).toBe(BARBELL);
    expect(toCopyWeights(DUMBBELLS)).toBe(DUMBBELLS);
  });
});
