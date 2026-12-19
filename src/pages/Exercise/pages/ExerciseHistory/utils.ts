import {
  DEFAULT_WEIGHT_UNITS,
  maxBy,
  type Performance,
  type Set,
  type WeightUnits,
} from "../../../../db";
import type { ChartPeriodType, HistoryPoint } from "./types.ts";
import { kgToUnits, volumeToOneRepMax } from "../../../../domain";
import { assertNever } from "../../../../utils";

// The history is read in the units of the latest performance: what the
// person lifts now is what they compare the past against.
export function historyUnits(performances: Performance[]): WeightUnits {
  const latest = maxBy(performances, (a, b) => a.startedAt - b.startedAt);
  return latest?.weights?.units ?? DEFAULT_WEIGHT_UNITS;
}

export function buildHistory(
  performances: Performance[],
  sets: Set[],
  period: ChartPeriodType,
  units: WeightUnits = DEFAULT_WEIGHT_UNITS,
): HistoryPoint[] {
  const points = new Map<string, HistoryPoint>();

  const toDate = new Date();
  const fromDate = new Date(toDate);

  switch (period) {
    case "three_months":
      fromDate.setMonth(toDate.getMonth() - 3);
      break;

    case "one_year":
      fromDate.setMonth(toDate.getMonth() - 12);
      break;

    case "all":
      fromDate.setTime(0);
      break;

    default:
      assertNever(period);
  }

  for (const set of sets) {
    if (!set.completed) continue;
    if (set.type === "warm-up") continue;

    const performance = performances.find((p) => p.id === set.performance);
    if (!performance) continue;

    if (performance.startedAt < fromDate.valueOf()) {
      continue;
    }

    let point = points.get(performance.workout);
    if (!point) {
      point = {
        date: new Date(performance.startedAt),
        maxWeight: 0,
        oneRepMax: 0,
        bestSetVolume: 0,
        workoutVolume: 0,
        averageRepMax: 0,
        sets: 0,
      };
      points.set(performance.workout, point);
    }

    const weight = kgToUnits(set.weight, units);
    const oneRepMax = volumeToOneRepMax(weight, set.reps);
    const setVolume = weight * set.reps;

    point.maxWeight = Math.max(point.maxWeight, weight);
    point.oneRepMax = Math.max(point.oneRepMax, oneRepMax);
    point.bestSetVolume = Math.max(point.bestSetVolume, setVolume);
    point.workoutVolume += setVolume;
    point.averageRepMax += oneRepMax;
    point.sets += 1;
  }

  for (const point of points.values()) {
    point.averageRepMax /= point.sets;
  }

  return [...points.values()].sort(
    (a, b) => a.date.valueOf() - b.date.valueOf(),
  );
}
