import {
  type EquipmentType,
  type PerformanceWeights,
  type WeightUnits,
} from "../../../../db";
import { availableDumbbells } from "../../../../domain";
import {
  DEFAULT_BARBELL,
  DEFAULT_DUMBBELLS,
  DEFAULT_MACHINE,
  DEFAULT_PLATE_RACK,
} from "../constants.ts";

// Stored weights that already carry the equipment's kind are kept as they
// are, everything else starts from the typical assembled set for that
// equipment.
export function initialWeights(
  equipment: EquipmentType,
  weights: PerformanceWeights | undefined,
): PerformanceWeights | undefined {
  if (weights?.kind === equipment) return weights;
  return defaultWeights(equipment, weights?.units ?? "kg");
}

export function defaultWeights(
  equipment: EquipmentType,
  units: WeightUnits,
): PerformanceWeights | undefined {
  switch (equipment) {
    case "none":
      return undefined;

    case "dumbbell":
      return DEFAULT_DUMBBELLS[units];

    case "barbell":
      return DEFAULT_BARBELL[units];

    case "machine":
      return DEFAULT_MACHINE[units];

    case "plates":
      return DEFAULT_PLATE_RACK[units];
  }
}

// The kinds carry their fields, so only real incompleteness is left to
// check: an inventory that assembles no weight is no inventory.
export function validateWeights(
  equipment: EquipmentType,
  weights: PerformanceWeights | undefined,
): boolean {
  if (equipment === "none") return true;
  if (weights === undefined || weights.kind !== equipment) return false;

  switch (weights.kind) {
    case "dumbbell":
      return availableDumbbells(weights).length !== 0;

    case "barbell":
    case "plates":
      return weights.steps.length !== 0;

    case "machine":
      return true;
  }
}
