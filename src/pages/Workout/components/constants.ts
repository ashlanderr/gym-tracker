import type {
  BarbellWeights,
  DumbbellWeights,
  MachineWeights,
  PlatesWeights,
  WeightUnits,
} from "../../../db";

export const DEFAULT_DUMBBELLS: Record<WeightUnits, DumbbellWeights> = {
  kg: {
    kind: "dumbbell",
    units: "kg",
    count: 2,
    ranges: [{ from: 10, to: 40, step: 2 }],
    excluded: [],
  },
  lbs: {
    kind: "dumbbell",
    units: "lbs",
    count: 2,
    ranges: [{ from: 5, to: 100, step: 5 }],
    excluded: [],
  },
};

export const DEFAULT_PLATES: Record<WeightUnits, number[]> = {
  kg: [1.25, 2.5, 5, 10, 15, 20, 25],
  lbs: [2.5, 5, 10, 25, 35, 45],
};

export const REPS_PICKER_MAX = 30;

export const BARBELL_DEFAULT_BASE: Record<WeightUnits, number> = {
  kg: 20,
  lbs: 45,
};

export const BARBELL_BASES: Record<WeightUnits, number[]> = {
  kg: [7.5, 10, 15, BARBELL_DEFAULT_BASE.kg],
  lbs: [15, 25, 35, BARBELL_DEFAULT_BASE.lbs],
};

// A typical plate station: the common plates on both handles, the frame
// weight left to the person because nobody knows it.
export const DEFAULT_PLATE_RACK: Record<WeightUnits, PlatesWeights> = {
  kg: {
    kind: "plates",
    units: "kg",
    steps: [1.25, 2.5, 5, 10, 20],
    count: 2,
  },
  lbs: {
    kind: "plates",
    units: "lbs",
    steps: [2.5, 5, 10, 25, 35, 45],
    count: 2,
  },
};

// A typical barbell station: an Olympic bar and the plates usually kept
// with it, the 15 and 25 kg plates offered as options but not in the rack.
export const DEFAULT_BARBELL: Record<WeightUnits, BarbellWeights> = {
  kg: {
    kind: "barbell",
    units: "kg",
    base: BARBELL_DEFAULT_BASE.kg,
    steps: [1.25, 2.5, 5, 10, 20],
  },
  lbs: {
    kind: "barbell",
    units: "lbs",
    base: BARBELL_DEFAULT_BASE.lbs,
    steps: [2.5, 5, 10, 25, 35, 45],
  },
};

// A typical selectorized stack: the plates change by a fixed step from the
// first one, with the small add-on pins usually kept nearby. Real machines
// vary a lot, so this is a starting point to fix later, not a claim.
export const DEFAULT_MACHINE: Record<WeightUnits, MachineWeights> = {
  kg: {
    kind: "machine",
    units: "kg",
    base: 5,
    steps: 5,
    additional: 2.5,
    count: 1,
  },
  lbs: {
    kind: "machine",
    units: "lbs",
    base: 10,
    steps: 10,
    additional: 5,
    count: 1,
  },
};
