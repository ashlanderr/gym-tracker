import type {
  Performance,
  PerformanceWeights,
  Set,
} from "../../../../db";
import { unitsToKg } from "../../../../domain";
import { buildHistory, historyUnits } from "./utils.ts";

const LBS: PerformanceWeights = {
  kind: "machine",
  units: "lbs",
  base: 10,
  steps: 15,
  count: 1,
};

const KG: PerformanceWeights = {
  kind: "machine",
  units: "kg",
  base: 5,
  steps: 5,
  count: 1,
};

function performance(
  id: string,
  startedAt: number,
  weights?: PerformanceWeights,
): Performance {
  return {
    id,
    user: "user",
    workout: "workout",
    exercise: "exercise",
    order: 0,
    startedAt,
    weights,
  };
}

function set(performance: string, weightKg: number, reps: number): Set {
  return {
    id: `${performance}-${weightKg}-${reps}`,
    user: "user",
    workout: "workout",
    exercise: "exercise",
    performance,
    order: 0,
    type: "working",
    weight: weightKg,
    reps,
    completed: true,
  };
}

describe("history units", () => {
  it("takes the units of the latest performance, whatever the array order", () => {
    const older = performance("older", 1000, KG);
    const newer = performance("newer", 2000, LBS);
    expect(historyUnits([older, newer])).toBe("lbs");
    expect(historyUnits([newer, older])).toBe("lbs");
  });

  it("falls back to kilograms without an inventory or performances", () => {
    expect(historyUnits([performance("p", 1000)])).toBe("kg");
    expect(historyUnits([])).toBe("kg");
  });
});

describe("history chart", () => {
  it("converts the stored kilograms into the units of the history", () => {
    const perf = performance("p", 1000, LBS);
    const sets = [set("p", unitsToKg(100, "lbs"), 8)];

    const [point] = buildHistory([perf], sets, "all", "lbs");

    expect(point.maxWeight).closeTo(100, 1e-6);
    expect(point.oneRepMax).closeTo(126.67, 0.01);
    expect(point.bestSetVolume).closeTo(800, 1e-6);
    expect(point.workoutVolume).closeTo(800, 1e-6);
  });

  it("keeps kilograms by default", () => {
    const perf = performance("p", 1000, LBS);
    const sets = [set("p", unitsToKg(100, "lbs"), 8)];

    const [point] = buildHistory([perf], sets, "all");

    expect(point.maxWeight).closeTo(45.4, 1e-6);
    expect(point.workoutVolume).closeTo(363.2, 1e-6);
  });
});