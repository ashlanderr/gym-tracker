import {
  collection,
  deleteEntity,
  insertEntity,
  liveOnly,
  queryCollection,
  useQueryCollection,
} from "./db.ts";
import type { Store } from "./doc.ts";

export type SetType = "warm-up" | "working";

export type Set = DraftSet | CompletedSet;

export interface DraftSet {
  id: string;
  user: string;
  workout: string;
  exercise: string;
  performance: string;
  order: number;
  type: SetType;
  weight: number | undefined;
  reps: number | undefined;
  completed: false;
  archived?: true;
}

export interface CompletedSet {
  id: string;
  user: string;
  workout: string;
  exercise: string;
  performance: string;
  order: number;
  type: SetType;
  weight: number;
  reps: number;
  completed: true;
  hint?: SetHint;
  archived?: true;
}

// What the empty set suggested when it was done, to compare the plan with
// what was done even after the rules change.
export interface SetHint {
  weight?: number;
  reps?: { min: number; max: number };
}

export function querySetsByWorkout(store: Store, workout: string): Set[] {
  return queryCollection(collection(store.personal, "sets"), {
    workout: { eq: workout },
    ...liveOnly,
  });
}

export function useQuerySetsByWorkout(store: Store, workout: string): Set[] {
  return useQueryCollection({
    collection: collection(store.personal, "sets"),
    filter: {
      workout: { eq: workout },
      ...liveOnly,
    },
    deps: [workout],
  });
}

export function querySetsByPerformance(
  store: Store,
  performance: string,
): Set[] {
  const sets = queryCollection<Set>(collection(store.personal, "sets"), {
    performance: { eq: performance },
    ...liveOnly,
  });
  return [...sets].sort((a, b) => a.order - b.order);
}

export function useQuerySetsByPerformance(
  store: Store,
  performance: string,
): Set[] {
  const sets = useQueryCollection<Set>({
    collection: collection(store.personal, "sets"),
    filter: {
      performance: { eq: performance },
      ...liveOnly,
    },
    deps: [performance],
  });
  return [...sets].sort((a, b) => a.order - b.order);
}

export function useQuerySetsByExercise(store: Store, exercise: string): Set[] {
  return useQueryCollection({
    collection: collection(store.personal, "sets"),
    filter: {
      exercise: { eq: exercise },
      ...liveOnly,
    },
    deps: [exercise],
  });
}

export function addSet(store: Store, entity: Set): Set {
  insertEntity(collection(store.personal, "sets"), entity);
  return entity;
}

export function updateSet(store: Store, entity: Set) {
  insertEntity(collection(store.personal, "sets"), entity);
}

export function deleteSet(store: Store, entity: Set) {
  deleteEntity(collection(store.personal, "sets"), entity);
}
