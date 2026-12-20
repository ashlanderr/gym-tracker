import type { Exercise } from "../../../../db";

export interface ChooseExerciseProps {
  /** The exercise being replaced, so the list ranks its alternatives
   * first; null when the exercise is just added to a workout. */
  exerciseId: string | null;
  onCancel: () => void;
  onSubmit: (exercise: Exercise) => void;
}
