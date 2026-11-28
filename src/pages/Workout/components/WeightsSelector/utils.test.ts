import type { StepWeights } from "../../../../db";
import {
  DEFAULT_BARBELL,
  DEFAULT_DUMBBELLS,
  DEFAULT_PLATE_RACK,
} from "../constants.ts";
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

describe("plates starting weights", () => {
  it("opens on a typical plate rack", () => {
    expect(initialWeights("plates", undefined)).toEqual(
      DEFAULT_PLATE_RACK.kg,
    );
    expect(initialWeights("plates", { units: "lbs" })).toEqual(
      DEFAULT_PLATE_RACK.lbs,
    );
  });

  it("is a valid inventory as it is", () => {
    expect(validateWeights("plates", DEFAULT_PLATE_RACK.kg)).toBe(true);
    expect(validateWeights("plates", DEFAULT_PLATE_RACK.lbs)).toBe(true);
  });

  it("keeps a picked rack, with and without the frame", () => {
    const picked: StepWeights = { units: "kg", steps: [5, 10], count: 2 };
    expect(initialWeights("plates", picked)).toEqual(picked);
    const framed = { ...picked, frame: 20 };
    expect(initialWeights("plates", framed)).toEqual(framed);
  });

  it("lets only the plate station have a frame", () => {
    expect(
      validateWeights("plates", { ...DEFAULT_PLATE_RACK.kg, frame: 20 }),
    ).toBe(true);
    expect(
      validateWeights("barbell", { ...DEFAULT_BARBELL.kg, frame: 20 }),
    ).toBe(false);
    expect(
      validateWeights("machine", {
        units: "kg",
        base: 5,
        steps: 2.5,
        count: 1,
        frame: 20,
      }),
    ).toBe(false);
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
