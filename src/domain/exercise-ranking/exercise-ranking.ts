import type { Exercise } from "../../db";

export interface ExerciseUsage {
  lastAt: number;
  count: number;
}

// Position weights of muscles: the first is the working one and dominates
// the match, helpers add up while they run out.
const MUSCLE_WEIGHTS = [3, 2, 1, 0.5];

// Above this cosine the muscle profiles are the same move, only possibly
// another equipment: the alternative group.
const ALTERNATIVE_SIM = 0.9;

// Above this, or sharing the working muscle, the move works the same area:
// the similar group. Below it an exercise only touches some helper muscle.
const RELATED_SIM = 0.5;

function vectors(muscles: string[]): [Map<string, number>, number] {
  const vector = new Map<string, number>();
  muscles.forEach((muscle, index) => {
    vector.set(
      muscle,
      (vector.get(muscle) ?? 0) +
        (MUSCLE_WEIGHTS[index] ?? MUSCLE_WEIGHTS[MUSCLE_WEIGHTS.length - 1]),
    );
  });
  return [vector, Math.sqrt([...vector.values()].reduce((s, w) => s + w * w, 0))];
}

export function similarity(a: Exercise, b: Exercise): number {
  const [va, na] = vectors(a.muscles);
  const [vb, nb] = vectors(b.muscles);
  let dot = 0;
  for (const [muscle, weight] of va) {
    const other = vb.get(muscle);
    if (other) dot += weight * other;
  }
  return dot / (na * nb);
}

// The three groups the picker shows when replacing an exercise.
export type ExerciseGroup = "alternative" | "similar" | "other";

export function exerciseGroup(target: Exercise, exercise: Exercise): ExerciseGroup {
  const sim = similarity(target, exercise);
  if (sim >= ALTERNATIVE_SIM) return "alternative";
  if (sim >= RELATED_SIM || target.muscles[0] === exercise.muscles[0])
    return "similar";
  return "other";
}

function recency(a: ExerciseUsage | undefined, b: ExerciseUsage | undefined): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return b.lastAt - a.lastAt || b.count - a.count;
}

export function rankExercises(
  exercises: Exercise[],
  usage: Map<string, ExerciseUsage>,
  target?: Exercise | null,
): Exercise[] {
  const pool = target
    ? exercises.filter((e) => e.id !== target.id)
    : exercises;

  return [...pool].sort((a, b) => {
    if (target) {
      const groups: Record<ExerciseGroup, number> = {
        alternative: 0,
        similar: 1,
        other: 2,
      };
      const byGroup =
        groups[exerciseGroup(target, a)] - groups[exerciseGroup(target, b)];
      if (byGroup) return byGroup;
    }
    const byUse = recency(usage.get(a.id), usage.get(b.id));
    if (byUse) return byUse;
    if (target) {
      // An alternative is worth most when it needs other equipment than
      // the one being replaced: the typical reason to replace is missing
      // or busy gear.
      const aDiff = a.equipment !== target.equipment ? 0 : 1;
      const bDiff = b.equipment !== target.equipment ? 0 : 1;
      if (aDiff !== bDiff) return aDiff - bDiff;
    }
    return a.name.localeCompare(b.name);
  });
}
