import {
  DEFAULT_WEIGHT_UNITS,
  type PerformanceWeights,
  type WeightUnits,
  DEFAULT_EXERCISE_WEIGHT,
  type ExerciseWeight,
  type DumbbellRange,
  type DumbbellWeights,
} from "../../db";
import { formatNumber } from "../../utils";
import { UNITS_SHORT } from "./constants.ts";
import type { RoundingMode, WeightsConstructor } from "./types.ts";

export function addSelfWeight(
  exerciseWeight: ExerciseWeight | undefined,
  selfWeight: number | undefined,
  performanceWeight: number,
): number {
  exerciseWeight = exerciseWeight ?? DEFAULT_EXERCISE_WEIGHT;
  selfWeight = selfWeight ?? 0;

  switch (exerciseWeight.type) {
    case "full":
      return performanceWeight;

    case "positive":
      return (
        (selfWeight * exerciseWeight.selfWeightPercent) / 100 +
        performanceWeight
      );

    case "negative":
      return (
        (selfWeight * exerciseWeight.selfWeightPercent) / 100 -
        performanceWeight
      );
  }
}

export function subtractSelfWeight(
  exerciseWeight: ExerciseWeight | undefined,
  selfWeight: number | undefined,
  fullWeight: number,
): number {
  exerciseWeight = exerciseWeight ?? DEFAULT_EXERCISE_WEIGHT;
  selfWeight = selfWeight ?? 0;

  switch (exerciseWeight.type) {
    case "full":
      return fullWeight;

    case "positive":
      return fullWeight - (selfWeight * exerciseWeight.selfWeightPercent) / 100;

    case "negative":
      return (selfWeight * exerciseWeight.selfWeightPercent) / 100 - fullWeight;
  }
}

// The frame of a plate-loaded machine moves together with the plates, so it
// joins the performance weight before the body weight is mixed in. Recorded
// and suggested weights never see it: only the rep math does.
export function frameWeightKg(
  weights: PerformanceWeights | undefined,
): number {
  return weights?.kind === "plates" && weights.frame
    ? unitsToKg(weights.frame, weights.units)
    : 0;
}

// The way back from a physical performance weight to the plates to record.
export function removeFrame(
  weights: PerformanceWeights | undefined,
  physicalKg: number,
): number {
  return Math.max(0, physicalKg - frameWeightKg(weights));
}

// Epley for any number of reps: the app works with ranges of hypertrophy, not
// with singles, where it overestimates.
export function volumeToOneRepMax(weight: number, reps: number): number {
  return weight * (1 + reps / 30);
}

export function oneRepMaxToWeight(oneRepMax: number, reps: number): number {
  return oneRepMax / (1 + reps / 30);
}

export function oneRepMaxToReps(oneRepMax: number, weight: number): number {
  return (oneRepMax / weight - 1) * 30;
}

export function formatWeightUnits(
  weightKg: number | undefined,
  units: WeightUnits | undefined,
): string {
  if (weightKg === undefined) return "–";
  return formatNumber(kgToUnits(weightKg, units), { maximumFractionDigits: 2 });
}

export function formatRecordValue(
  value: number,
  units: WeightUnits = DEFAULT_WEIGHT_UNITS,
) {
  return (
    formatNumber(kgToUnits(value, units), { maximumFractionDigits: 2 }) +
    " " +
    UNITS_SHORT[units]
  );
}

export function snapWeightKg(
  weights: PerformanceWeights | undefined,
  valueKg: number,
  rounding: RoundingMode = "round",
): number {
  return computeWeights(weights, valueKg, rounding).totalKg;
}

const STEP_PROBE_KG = 0.25;
const STEP_PROBE_LIMIT = 400;

// The next weight that can be put together from the inventory, up or down.
// Without an inventory it moves along a grid of a fixed step, so an odd
// suggested weight lands on a round one.
export function stepWeightKg(
  weights: PerformanceWeights | undefined,
  valueKg: number,
  direction: 1 | -1,
  fallbackKg: number,
): number {
  if (!weights) {
    const steps =
      direction > 0
        ? Math.floor(valueKg / fallbackKg + 1e-6) + 1
        : Math.ceil(valueKg / fallbackKg - 1e-6) - 1;
    return Math.max(0, steps * fallbackKg);
  }

  const current = snapWeightKg(weights, valueKg);
  const rounding = direction > 0 ? "floor" : "ceil";

  for (let i = 1; i <= STEP_PROBE_LIMIT; ++i) {
    const probe = valueKg + direction * i * STEP_PROBE_KG;
    const snapped = snapWeightKg(weights, probe, rounding);
    if (direction * (snapped - current) > 1e-6) return snapped;
  }

  return current;
}

// The lightest weight the inventory puts together: the empty bar, the lightest
// dumbbells, the top plate of a stack.
export function minimumWeightKg(weights: PerformanceWeights): number {
  const empty = snapWeightKg(weights, 0, "ceil");
  return empty > 0 ? empty : stepWeightKg(weights, 0, 1, 0);
}

export function computeWeights(
  weights: PerformanceWeights | undefined,
  valueKg: number,
  rounding: RoundingMode = "round",
): WeightsConstructor {
  if (!weights) {
    return {
      units: "kg",
      totalUnits: valueKg,
      totalKg: valueKg,
      count: 1,
    };
  }

  switch (weights.kind) {
    case "dumbbell":
      return computeDumbbells(weights, valueKg, rounding);

    // The bar is one, however many sleeves carry the plates.
    case "barbell":
      return assembleRack(
        weights.units,
        weights.base,
        weights.steps,
        2,
        weights.base,
        valueKg,
        rounding,
      );

    // Plates on the holders, no bar.
    case "plates":
      return assembleRack(
        weights.units,
        0,
        weights.steps,
        weights.count,
        0,
        valueKg,
        rounding,
      );

    // Every block of a selectorized stack carries its own first plate.
    case "machine": {
      const ladder = [weights.steps];
      if (weights.additional) ladder.push(weights.additional);
      return assembleRack(
        weights.units,
        weights.base,
        ladder,
        weights.count,
        weights.base * weights.count,
        valueKg,
        rounding,
      );
    }
  }
}

function assembleRack(
  units: WeightUnits,
  base: number,
  nominals: number[],
  count: number,
  baseTotal: number,
  valueKg: number,
  rounding: RoundingMode,
): WeightsConstructor {
  const steps = [...nominals].sort((a, b) => b - a);
  const smallestStep = steps[steps.length - 1] ?? 1;
  const resultSteps: number[] = [];

  const valueUnits = kgToUnits(valueKg, units);
  const separate =
    round((valueUnits - baseTotal) / count / smallestStep, rounding) *
    smallestStep;

  let stepped = 0;
  let remaining = separate;

  while (stepped < separate) {
    const stepIndex = steps.findIndex((s) => s <= remaining);
    if (stepIndex < 0) break;
    const stepValue = steps[stepIndex];
    remaining -= stepValue;
    stepped += stepValue;
    resultSteps.push(stepValue);
  }

  const totalUnits = stepped * count + baseTotal;
  const combinedSteps = resultSteps.reduce(combineSteps, []);

  return {
    units,
    totalKg: unitsToKg(totalUnits, units),
    base: base !== 0 ? base : undefined,
    steps: combinedSteps.length !== 0 ? combinedSteps : undefined,
    count,
    totalUnits,
  };
}

export function rangeWeights({ from, to, step }: DumbbellRange): number[] {
  if (!(from > 0 && step > 0 && from <= to)) return [];
  const count = Math.floor((to - from) / step + 1e-9) + 1;
  return Array.from(
    { length: count },
    (_, i) => Math.round((from + i * step) * 1000) / 1000,
  );
}

export function availableDumbbells(weights: DumbbellWeights): number[] {
  const all = new Set(weights.ranges.flatMap(rangeWeights));
  return [...all]
    .filter((weight) => !weights.excluded.includes(weight))
    .sort((a, b) => a - b);
}

// The pair takes two dumbbells of one weight. Past either end of the rack the
// lightest or the heaviest is taken.
function computeDumbbells(
  weights: DumbbellWeights,
  valueKg: number,
  rounding: RoundingMode,
): WeightsConstructor {
  const available = availableDumbbells(weights);
  const target = kgToUnits(valueKg, weights.units) / weights.count;
  const eps = 1e-6;

  const below = available.filter((w) => w <= target + eps).at(-1);
  const above = available.find((w) => w >= target - eps);
  const nearest =
    below === undefined
      ? above
      : above === undefined || target - below <= above - target
        ? below
        : above;
  const rounded = { floor: below, ceil: above, round: nearest }[rounding];
  const edge = target < available[0] ? available[0] : available.at(-1);
  const dumbbell = rounded ?? edge ?? 0;
  const totalUnits = dumbbell * weights.count;

  return {
    units: weights.units,
    totalKg: unitsToKg(totalUnits, weights.units),
    steps: dumbbell !== 0 ? [{ weight: dumbbell, count: 1 }] : undefined,
    count: weights.count,
    totalUnits,
  };
}

function combineSteps(
  steps: Array<{ weight: number; count: number }>,
  weight: number,
): Array<{ weight: number; count: number }> {
  const lastStep = steps.length > 0 ? steps[steps.length - 1] : null;

  if (lastStep?.weight === weight) {
    return [
      ...steps.slice(0, steps.length - 1),
      {
        weight,
        count: lastStep.count + 1,
      },
    ];
  } else {
    return [...steps, { weight, count: 1 }];
  }
}

export function kgToUnits(
  weightKg: number,
  units: WeightUnits | undefined,
): number {
  switch (units ?? DEFAULT_WEIGHT_UNITS) {
    case "kg":
      return weightKg;
    case "lbs":
      return weightKg / 0.454;
  }
}

export function unitsToKg(
  weightUnits: number,
  units: WeightUnits | undefined,
): number {
  switch (units ?? DEFAULT_WEIGHT_UNITS) {
    case "kg":
      return weightUnits;
    case "lbs":
      return weightUnits * 0.454;
  }
}

function round(value: number, mode: RoundingMode): number {
  switch (mode) {
    case "floor":
      return Math.floor(value);
    case "ceil":
      return Math.ceil(value);
    case "round":
      return Math.round(value);
  }
}
