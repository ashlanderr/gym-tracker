import type { WeightUnits } from "../../db";

// The step of the weight buttons when the inventory is not set up, in the
// units of the performance.
export const MANUAL_WEIGHT_STEP = 2.5;

export const UNITS_SHORT: Record<WeightUnits, string> = {
  kg: "кг",
  lbs: "lb",
};
