import {
  collection,
  deleteEntity,
  getEntity,
  insertEntity,
  liveOnly,
  maxBy,
  queryCollection,
  useQueryCollection,
} from "./db.ts";
import type { Store } from "./doc.ts";

export interface Performance {
  id: string;
  user: string;
  workout: string;
  exercise: string;
  order: number;
  startedAt: number;
  weights?: PerformanceWeights;
  timer?: number;
  archived?: true;
}

export type WeightUnits = "kg" | "lbs";

export const DEFAULT_WEIGHT_UNITS: WeightUnits = "kg";

export type PerformanceWeights =
  | DumbbellWeights
  | BarbellWeights
  | MachineWeights
  | PlatesWeights;

// The kind mirrors the exercise equipment: a set of weights always says for
// itself what is lifted, which fields it has and which math it feeds.

// Values in the units of the inventory, each range for one dumbbell.
export interface DumbbellWeights {
  kind: "dumbbell";
  units: WeightUnits;
  count: 1 | 2;
  ranges: DumbbellRange[];
  excluded: number[];
}

export interface DumbbellRange {
  from: number;
  to: number;
  step: number;
}

// An Olympic bar and the plate nominals available for it. Both sleeves load
// the same and the bar is one, so the count is fixed and the base is
// counted once in any total.
export interface BarbellWeights {
  kind: "barbell";
  units: WeightUnits;
  base: number;
  steps: number[];
}

// A selectorized stack: every block carries its own first plate, the plates
// within a block differ by one step, small add-ons give the additional step.
export interface MachineWeights {
  kind: "machine";
  units: WeightUnits;
  base: number;
  steps: number;
  additional?: number;
  count: 1 | 2;
}

// Plates on the holders of a machine. The frame moves together with the
// plates but is never recorded: invisible in the diary, part of the load in
// the rep math.
export interface PlatesWeights {
  kind: "plates";
  units: WeightUnits;
  steps: number[];
  frame?: number;
  count: 1 | 2;
}

export function queryPerformanceById(
  store: Store,
  id: string,
): Performance | null {
  return getEntity(collection(store.personal, "performances"), id);
}

export function queryPerformancesByWorkout(
  store: Store,
  workout: string,
): Performance[] {
  const performances = queryCollection<Performance>(
    collection(store.personal, "performances"),
    {
      workout: { eq: workout },
      ...liveOnly,
    },
  );
  return [...performances].sort((a, b) => a.order - b.order);
}

export function useQueryPerformancesByWorkout(
  store: Store,
  workout: string,
): Performance[] {
  const performances = useQueryCollection<Performance>({
    collection: collection(store.personal, "performances"),
    filter: {
      workout: { eq: workout },
      ...liveOnly,
    },
    deps: [workout],
  });
  return [...performances].sort((a, b) => a.order - b.order);
}

export function queryPreviousPerformance(
  store: Store,
  exercise: string,
  startedAt: number,
): Performance | null {
  const entities = queryCollection<Performance>(
    collection(store.personal, "performances"),
    {
      exercise: { eq: exercise },
      startedAt: { lt: startedAt },
      ...liveOnly,
    },
  );
  return maxBy(entities, (a, b) => a.startedAt - b.startedAt);
}

export function useQueryPreviousPerformance(
  store: Store,
  exercise: string,
  startedAt: number,
): Performance | null {
  const entities = useQueryCollection<Performance>({
    collection: collection(store.personal, "performances"),
    filter: {
      exercise: { eq: exercise },
      startedAt: { lt: startedAt },
      ...liveOnly,
    },
    deps: [exercise, startedAt],
  });
  return maxBy(entities, (a, b) => a.startedAt - b.startedAt);
}

export function useQueryPerformancesByExercise(
  store: Store,
  exercise: string,
): Performance[] {
  return useQueryCollection({
    collection: collection(store.personal, "performances"),
    filter: {
      exercise: { eq: exercise },
      ...liveOnly,
    },
    deps: [exercise],
  });
}

export function useQueryLivePerformances(store: Store): Performance[] {
  return useQueryCollection<Performance>({
    collection: collection(store.personal, "performances"),
    filter: liveOnly,
    deps: [],
  });
}

// Live performances started no later than the moment. Performances of one
// workout share its start, so the moment is the workout's, not one row's.
export function queryPreviousPerformances(
  store: Store,
  startedAt: number,
): Performance[] {
  return queryCollection<Performance>(
    collection(store.personal, "performances"),
    {
      startedAt: { le: startedAt },
      ...liveOnly,
    },
  );
}

export function useQueryPreviousPerformances(
  store: Store,
  startedAt: number,
): Performance[] {
  return useQueryCollection<Performance>({
    collection: collection(store.personal, "performances"),
    filter: {
      startedAt: { le: startedAt },
      ...liveOnly,
    },
    deps: [startedAt],
  });
}

export function addPerformance(store: Store, entity: Performance): Performance {
  insertEntity(collection(store.personal, "performances"), entity);
  return entity;
}

export function updatePerformance(
  store: Store,
  entity: Performance,
): Performance {
  insertEntity(collection(store.personal, "performances"), entity);
  return entity;
}

export function deletePerformance(store: Store, entity: Performance) {
  deleteEntity(collection(store.personal, "performances"), entity);
}
