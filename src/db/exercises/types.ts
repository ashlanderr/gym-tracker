export type MuscleType =
  | "abs"
  | "abductors"
  | "adductors"
  | "biceps"
  | "calves"
  | "chest"
  | "forearms"
  | "glutes"
  | "hamstrings"
  | "lats"
  | "lower_back"
  | "neck"
  | "quadriceps"
  | "shoulders"
  | "traps"
  | "triceps"
  | "upper_back";

export type EquipmentType =
  | "none"
  | "barbell"
  | "dumbbell"
  | "machine"
  | "plates";

export type ExerciseRepRange = { min: number; max: number };

export interface Exercise {
  id: string;
  name: string;
  muscles: MuscleType[];
  equipment?: EquipmentType;
  weight?: ExerciseWeight;
  reps?: ExerciseRepRange;
  /**
   * File name without extension of the frame in assets/ and assets/balanced/,
   * by the key of which the pictures are looked up. Only the built-in catalog
   * sets it; custom and imageless exercises show the body map instead.
   */
  image?: string;
}

export type ExerciseWeight =
  | { type: "full" }
  | { type: "positive"; selfWeightPercent: number }
  | { type: "negative"; selfWeightPercent: number };
