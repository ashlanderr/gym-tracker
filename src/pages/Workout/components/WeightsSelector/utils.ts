import {
  type EquipmentType,
  isDumbbellWeights,
  type PerformanceWeights,
  type StepWeights,
} from "../../../../db";
import { availableDumbbells } from "../../../../domain";
import { assertNever } from "../../../../utils";
import {
  DEFAULT_BARBELL,
  DEFAULT_DUMBBELLS,
  DEFAULT_PLATE_RACK,
  DEFAULT_STACK,
} from "../constants.ts";

// A dumbbell inventory starts from the defaults, the barbell, the plate
// station and the machine from typical assembled sets, everything else from
// the units alone, with every field to pick.
export function initialWeights(
  equipment: EquipmentType,
  weights: PerformanceWeights | undefined,
): PerformanceWeights {
  const units = weights?.units ?? "kg";
  if (equipment === "dumbbell") {
    return isDumbbellWeights(weights) ? weights : DEFAULT_DUMBBELLS[units];
  }
  if (equipment === "barbell") {
    return isBarbellSet(weights) ? weights : DEFAULT_BARBELL[units];
  }
  if (equipment === "plates") {
    return hasPlates(weights) ? weights : DEFAULT_PLATE_RACK[units];
  }
  if (equipment === "machine") {
    return isStackSet(weights) ? weights : DEFAULT_STACK[units];
  }
  return weights && !isDumbbellWeights(weights) ? weights : { units };
}

// A rack of plates counts as picked once the plates are chosen: the frame
// weight is optional, its absence is a choice, not a half-empty state.
function hasPlates(
  weights: PerformanceWeights | undefined,
): weights is StepWeights {
  return (
    weights !== undefined &&
    !isDumbbellWeights(weights) &&
    Array.isArray(weights.steps) &&
    weights.steps.length !== 0
  );
}

// A barbell counts as picked once it has both the bar and its plates.
function isBarbellSet(
  weights: PerformanceWeights | undefined,
): weights is StepWeights {
  return hasPlates(weights) && weights.base !== undefined;
}

// A stack counts as picked once it has both the first plate and its step.
function isStackSet(
  weights: PerformanceWeights | undefined,
): weights is StepWeights {
  return (
    weights !== undefined &&
    !isDumbbellWeights(weights) &&
    weights.base !== undefined &&
    typeof weights.steps === "number"
  );
}

export function validateWeights(
  equipment: EquipmentType,
  weights: PerformanceWeights,
): boolean {
  if (isDumbbellWeights(weights)) {
    return equipment === "dumbbell" && availableDumbbells(weights).length !== 0;
  }

  switch (equipment) {
    case "none":
      return true;

    case "dumbbell":
      return false;

    case "barbell":
      return (
        weights.base !== undefined &&
        Array.isArray(weights.steps) &&
        weights.steps.length !== 0 &&
        weights.additional === undefined &&
        weights.frame === undefined &&
        weights.count === 2
      );

    case "machine":
      return (
        weights.base !== undefined &&
        typeof weights.steps === "number" &&
        weights.frame === undefined &&
        weights.count !== undefined
      );

    case "plates":
      return (
        weights.base === undefined &&
        Array.isArray(weights.steps) &&
        weights.steps.length !== 0 &&
        weights.additional === undefined &&
        weights.count !== undefined
      );

    default:
      assertNever(equipment);
  }
}
