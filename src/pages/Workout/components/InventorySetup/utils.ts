import {
  type EquipmentType,
  type Performance,
  type PerformanceWeights,
} from "../../../../db";
import { UNITS_SHORT } from "../../../constants.ts";
import { formatNumber, pluralize } from "../../../../utils";

const number = (value: number) =>
  formatNumber(value, { maximumFractionDigits: 2 });

function span(steps: number[]): string {
  const sorted = [...steps].sort((a, b) => a - b);
  return `${number(sorted[0])}–${number(sorted[sorted.length - 1])}`;
}

// One line about an inventory: what can be assembled from it. Read from the
// data, so a changed default re-summarizes itself.
export function summarizeWeights(weights: PerformanceWeights): string {
  const units = UNITS_SHORT[weights.units];

  switch (weights.kind) {
    case "dumbbell": {
      const ranges = weights.ranges
        .map(
          (r) =>
            `${number(r.from)},${number(r.from + r.step)}...${number(r.to)} ${units}`,
        )
        .join("; ");
      return `${weights.count === 1 ? "Гантель" : "Гантели"} ${ranges}`;
    }

    case "barbell":
      return `Гриф ${number(weights.base)} ${units} + блины ${span(weights.steps)} ${units}`;

    case "machine": {
      const segments = [
        `от ${number(weights.base)} ${units}`,
        `шаг ${number(weights.steps)}`,
      ];
      if (weights.additional)
        segments.push(`доводка ${number(weights.additional)}`);
      const last = segments.length - 1;
      segments[last] = `${segments[last]} ${units}`;
      const head = weights.count === 2 ? "Два стека" : "Стек";
      return `${head} ${segments.join(", ")}`;
    }

    case "plates": {
      const holders = pluralize(weights.count, [
        "держатель",
        "держателя",
        "держателей",
      ]);
      const frame = weights.frame
        ? ` + рама ${number(weights.frame)} ${units}`
        : "";
      return `Блины ${span(weights.steps)} ${units}, ${holders}${frame}`;
    }
  }
}

// The newest stored inventory of the same kind: everything the query kept
// already belongs to the program and started no later than the performance.
export function findCopySource(
  performances: Performance[],
  equipment: EquipmentType,
): Performance | undefined {
  let best: Performance | undefined;

  for (const performance of performances) {
    if (performance.weights?.kind !== equipment) continue;
    if (!best || performance.startedAt > best.startedAt) best = performance;
  }

  return best;
}

// The frame weight belongs to the specific machine, not to the person, so a
// copy starts without it. Everything else travels as it is.
export function toCopyWeights(weights: PerformanceWeights): PerformanceWeights {
  if (weights.kind !== "plates") return weights;
  return { ...weights, frame: undefined };
}
