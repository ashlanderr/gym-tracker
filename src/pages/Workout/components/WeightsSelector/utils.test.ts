import type {
  BarbellWeights,
  MachineWeights,
  PlatesWeights,
} from "../../../../db";
import {
  DEFAULT_BARBELL,
  DEFAULT_DUMBBELLS,
  DEFAULT_MACHINE,
  DEFAULT_PLATE_RACK,
} from "../constants.ts";
import { defaultWeights, initialWeights, validateWeights } from "./utils.ts";

describe("starting weights", () => {
  it("seeds every equipment from its typical set", () => {
    expect(initialWeights("barbell", undefined)).toEqual(DEFAULT_BARBELL.kg);
    expect(initialWeights("machine", undefined)).toEqual(DEFAULT_MACHINE.kg);
    expect(initialWeights("dumbbell", undefined)).toEqual(
      DEFAULT_DUMBBELLS.kg,
    );
    expect(initialWeights("none", DEFAULT_BARBELL.kg)).toBeUndefined();
  });

  it("reseeds a set of another kind, keeping its units", () => {
    expect(initialWeights("barbell", DEFAULT_MACHINE.lbs)).toEqual(
      DEFAULT_BARBELL.lbs,
    );
    expect(initialWeights("plates", DEFAULT_BARBELL.kg)).toEqual(
      DEFAULT_PLATE_RACK.kg,
    );
  });

  it("keeps the set that already matches the equipment", () => {
    const picked: BarbellWeights = {
      kind: "barbell",
      units: "kg",
      base: 15,
      steps: [5, 10],
    };
    expect(initialWeights("barbell", picked)).toEqual(picked);

    const framed: PlatesWeights = {
      kind: "plates",
      units: "kg",
      steps: [5, 10],
      count: 2,
      frame: 20,
    };
    expect(initialWeights("plates", framed)).toEqual(framed);

    const withoutAddOn: MachineWeights = {
      kind: "machine",
      units: "kg",
      base: 10,
      steps: 5,
      count: 1,
    };
    expect(initialWeights("machine", withoutAddOn)).toEqual(withoutAddOn);
  });

  it("switches to the typical set of the new units", () => {
    expect(defaultWeights("barbell", "lbs")).toEqual(DEFAULT_BARBELL.lbs);
    expect(defaultWeights("machine", "kg")).toEqual(DEFAULT_MACHINE.kg);
    expect(defaultWeights("none", "kg")).toBeUndefined();
  });
});

describe("inventory validation", () => {
  it("treats the defaults as complete inventories", () => {
    expect(validateWeights("barbell", DEFAULT_BARBELL.kg)).toBe(true);
    expect(validateWeights("barbell", DEFAULT_BARBELL.lbs)).toBe(true);
    expect(validateWeights("plates", DEFAULT_PLATE_RACK.kg)).toBe(true);
    expect(validateWeights("machine", DEFAULT_MACHINE.kg)).toBe(true);
    expect(validateWeights("dumbbell", DEFAULT_DUMBBELLS.kg)).toBe(true);
  });

  it("only accepts the kind of the equipment", () => {
    expect(validateWeights("barbell", DEFAULT_PLATE_RACK.kg)).toBe(false);
    expect(validateWeights("machine", DEFAULT_BARBELL.kg)).toBe(false);
    expect(validateWeights("plates", DEFAULT_MACHINE.kg)).toBe(false);
    expect(validateWeights("barbell", undefined)).toBe(false);
  });

  it("needs something to assemble from", () => {
    expect(
      validateWeights("barbell", { ...DEFAULT_BARBELL.kg, steps: [] }),
    ).toBe(false);
    expect(
      validateWeights("plates", { ...DEFAULT_PLATE_RACK.kg, steps: [] }),
    ).toBe(false);
    expect(
      validateWeights("dumbbell", { ...DEFAULT_DUMBBELLS.kg, ranges: [] }),
    ).toBe(false);
  });
});
