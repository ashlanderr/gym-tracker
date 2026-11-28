import type { Exercise, Performance } from "../../../../db";

export interface InventorySetupProps {
  exercise: Exercise;
  performance: Performance;
  onCancel: () => void;
  onSubmit: (weights: NonNullable<Performance["weights"]>) => void;
}
