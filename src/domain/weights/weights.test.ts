import {
  computeWeights,
  formatRecordValue,
  formatWeightUnits,
  minimumWeightKg,
  oneRepMaxToReps,
  oneRepMaxToWeight,
  snapWeightKg,
  stepWeightKg,
  unitsToKg,
  volumeToOneRepMax,
} from "./weights.ts";
import type { PerformanceWeights } from "../../db";
import type { WeightsConstructor } from "./types.ts";

test("round plate weights", () => {
  const plateWeights: PerformanceWeights = {
    kind: "plates",
    units: "kg",
    steps: [5, 10, 20],
    count: 1,
  };

  const data = [
    {
      weight: 10,
      plates: [
        //
        { weight: 10, count: 1 },
      ],
    },
    {
      weight: 12,
      plates: [
        //
        { weight: 10, count: 1 },
      ],
    },
    {
      weight: 13,
      plates: [
        //
        { weight: 10, count: 1 },
        { weight: 5, count: 1 },
      ],
    },
    {
      weight: 15,
      plates: [
        //
        { weight: 10, count: 1 },
        { weight: 5, count: 1 },
      ],
    },
    {
      weight: 17,
      plates: [
        //
        { weight: 10, count: 1 },
        { weight: 5, count: 1 },
      ],
    },
    {
      weight: 19,
      plates: [
        //
        { weight: 20, count: 1 },
      ],
    },
  ];

  for (const { weight, plates } of data) {
    const result = computeWeights(plateWeights, weight);
    expect(result.steps).toEqual(plates);
  }
});

test("round machine weights", () => {
  const machineWeights: PerformanceWeights = {
    kind: "machine",
    units: "kg",
    base: 0,
    steps: 5,
    count: 1,
  };

  expect(snapWeightKg(machineWeights, 10)).toEqual(10);
  expect(snapWeightKg(machineWeights, 12)).toEqual(10);
  expect(snapWeightKg(machineWeights, 14)).toEqual(15);
  expect(snapWeightKg(machineWeights, 17)).toEqual(15);
  expect(snapWeightKg(machineWeights, 19)).toEqual(20);
});

test("every block of a dual stack carries its own first plate", () => {
  const dual: PerformanceWeights = {
    kind: "machine",
    units: "kg",
    base: 5,
    steps: 5,
    additional: 2.5,
    count: 2,
  };

  expect(minimumWeightKg(dual)).toEqual(10);
  expect(snapWeightKg(dual, 5)).toEqual(10);
  expect(snapWeightKg(dual, 15)).toEqual(15);
  expect(snapWeightKg(dual, 12.5)).toEqual(15);

  expect(stepWeightKg(dual, 15, 1, 5)).toEqual(20);
  expect(stepWeightKg(dual, 15, -1, 5)).toEqual(10);
  expect(stepWeightKg(dual, 10, -1, 5)).toEqual(10);
});

test("minimum weight is the empty bar or the lightest weight put together", () => {
  expect(
    minimumWeightKg({
      kind: "barbell",
      units: "kg",
      base: 20,
      steps: [1.25, 2.5],
    }),
  ).toEqual(20);
  expect(
    minimumWeightKg({
      kind: "machine",
      units: "kg",
      base: 0,
      steps: 2,
      count: 2,
    }),
  ).toEqual(4);
  expect(
    minimumWeightKg({
      kind: "machine",
      units: "kg",
      base: 0,
      steps: 5,
      count: 1,
    }),
  ).toEqual(5);
});

test("round machine weights with additional weight 1", () => {
  const machineWeights: PerformanceWeights = {
    kind: "machine",
    units: "lbs",
    base: 10,
    steps: 15,
    additional: 5,
    count: 1,
  };

  const weightKg = unitsToKg(110, "lbs");
  const actual = computeWeights(machineWeights, weightKg);

  const expected: WeightsConstructor = {
    units: "lbs",
    base: 10,
    steps: [
      { weight: 15, count: 6 },
      { weight: 5, count: 2 },
    ],
    count: 1,
    totalUnits: 110,
    totalKg: weightKg,
  };

  expect(actual).toEqual(expected);
});

test("barbell weights round onto both sleeves", () => {
  const barbell: PerformanceWeights = {
    kind: "barbell",
    units: "lbs",
    base: 10,
    steps: [5, 15],
  };

  const weightKg = unitsToKg(114, "lbs");
  const roundedKg = unitsToKg(110, "lbs");
  const actual = computeWeights(barbell, weightKg);

  const expected: WeightsConstructor = {
    units: "lbs",
    base: 10,
    steps: [
      { weight: 15, count: 3 },
      { weight: 5, count: 1 },
    ],
    count: 2,
    totalUnits: 110,
    totalKg: roundedKg,
  };

  expect(actual).toEqual(expected);
});

test("one rep max by Epley", () => {
  expect(volumeToOneRepMax(20, 8)).closeTo(25.33, 0.01);
  expect(oneRepMaxToReps(25.33, 22.5)).closeTo(3.77, 0.01);
});

test("one rep max equivalents", () => {
  expect(oneRepMaxToWeight(volumeToOneRepMax(60, 6), 6)).closeTo(60, 0.1);
  expect(oneRepMaxToWeight(volumeToOneRepMax(60, 3), 3)).closeTo(60, 0.1);
  expect(oneRepMaxToWeight(volumeToOneRepMax(60, 12), 12)).closeTo(60, 0.1);
  expect(oneRepMaxToWeight(volumeToOneRepMax(60, 30), 30)).closeTo(60, 0.1);

  expect(oneRepMaxToReps(volumeToOneRepMax(60, 6), 60)).closeTo(6, 0.1);
  expect(oneRepMaxToReps(volumeToOneRepMax(60, 3), 60)).closeTo(3, 0.1);
  expect(oneRepMaxToReps(volumeToOneRepMax(60, 12), 60)).closeTo(12, 0.1);
  expect(oneRepMaxToReps(volumeToOneRepMax(60, 30), 60)).closeTo(30, 0.1);
});

test("weight in pounds is shown as it was picked, not as stored kilograms", () => {
  expect(formatWeightUnits(unitsToKg(45, "lbs"), "lbs")).toBe("45");
  expect(formatWeightUnits(unitsToKg(2.5, "lbs"), "lbs")).toBe("2.5");
});

test("record values are shown in the units of the inventory", () => {
  expect(formatRecordValue(60)).toBe("60 кг");
  expect(formatRecordValue(62.5, "kg")).toBe("62.5 кг");
  expect(formatRecordValue(unitsToKg(135, "lbs"), "lbs")).toBe("135 lb");
  expect(formatRecordValue(unitsToKg(2.5, "lbs"), "lbs")).toBe("2.5 lb");
});

const dumbbells: PerformanceWeights = {
  kind: "dumbbell",
  units: "kg",
  count: 2,
  ranges: [
    { from: 10, to: 20, step: 2 },
    { from: 1, to: 4, step: 1 },
  ],
  excluded: [14],
};

test("a pair snaps to the nearest dumbbell that is in the gym", () => {
  expect(snapWeightKg(dumbbells, 25)).toEqual(24);
  expect(snapWeightKg(dumbbells, 29)).toEqual(32);
  expect(snapWeightKg(dumbbells, 15)).toEqual(20);
  expect(snapWeightKg(dumbbells, 100)).toEqual(40);
  expect(minimumWeightKg(dumbbells)).toEqual(2);
});

test("stepping skips an excluded dumbbell and the gap between ranges", () => {
  expect(stepWeightKg(dumbbells, 24, 1, 0)).toEqual(32);
  expect(stepWeightKg(dumbbells, 20, -1, 0)).toEqual(8);
});
