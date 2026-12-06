import { expect, test } from "vitest";
import type { Exercise } from "./types.ts";
import { EXERCISES } from "./constants.ts";
import { EXERCISE_BALANCED_IMAGES, EXERCISE_IMAGES } from "./assets.ts";

const exercises = Object.values(EXERCISES);

test("every exercise with a picture has its frame and its balanced copy", () => {
  const withImage = exercises.filter(
    (e): e is Exercise & { image: string } => e.image !== undefined,
  );
  // entries without a frame stand in with the body map
  expect(withImage.length).toBeGreaterThanOrEqual(192);

  for (const exercise of withImage) {
    expect(EXERCISE_IMAGES[exercise.image], exercise.image).toBeTruthy();
    expect(
      EXERCISE_BALANCED_IMAGES[exercise.image],
      `balanced ${exercise.image}`,
    ).toBeTruthy();
  }
});

test("keys, ids, names and frames are unique and well-formed", () => {
  expect(exercises.length).toBe(Object.keys(EXERCISES).length);

  for (const field of ["id", "name", "image"] as const) {
    const values = exercises.map((e) => e[field]).filter((v) => v !== undefined);
    expect(new Set(values).size, field).toBe(values.length);
  }

  for (const exercise of exercises) {
    expect(EXERCISES[exercise.id], exercise.name).toBe(exercise);
    expect(exercise.id).toMatch(/^[A-Za-z0-9]{20}$/);
    expect(exercise.name).toBeTruthy();
    expect(exercise.muscles.length).toBeGreaterThan(0);
    expect(new Set(exercise.muscles).size, exercise.name).toBe(
      exercise.muscles.length,
    );
  }
});

// The catalog leans on the app defaults: weight missing means "full", reps
// are left to the default range everywhere, so no entry overrides them.
test("no catalog entry overrides the reps default", () => {
  for (const exercise of exercises) {
    expect(exercise.reps, exercise.name).toBeUndefined();
  }
});
