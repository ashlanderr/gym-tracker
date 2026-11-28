import type { StepWeights } from "../../../../db";
import { DEFAULT_BARBELL, DEFAULT_DUMBBELLS } from "../constants.ts";
import { initialWeights, validateWeights } from "./utils.ts";

describe("barbell starting weights", () => {
  it("opens on a typical assembled set", () => {
    expect(initialWeights("barbell", undefined)).toEqual(DEFAULT_BARBELL.kg);
    expect(initialWeights("barbell", { units: "lbs" })).toEqual(
      DEFAULT_BARBELL.lbs,
    );
  });

  it("is a valid inventory as it is", () => {
    expect(validateWeights("barbell", DEFAULT_BARBELL.kg)).toBe(true);
    expect(validateWeights("barbell", DEFAULT_BARBELL.lbs)).toBe(true);
  });

  it("keeps the set the person picked", () => {
    const picked: StepWeights = {
      units: "kg",
      base: 15,
      steps: [5, 10],
      count: 2,
    };
    expect(initialWeights("barbell", picked)).toEqual(picked);
  });
});

describe("starting weights of the other equipment", () => {
  it("still seeds dumbbells from their defaults", () => {
    expect(initialWeights("dumbbell", undefined)).toEqual(
      DEFAULT_DUMBBELLS.kg,
    );
  });

  it("starts the machine on the units alone", () => {
    expect(initialWeights("machine", undefined)).toEqual({ units: "kg" });
  });
});
