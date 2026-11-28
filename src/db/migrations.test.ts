import * as Y from "yjs";
import { migrate, readSchemaVersion, SCHEMA_VERSION } from "./migrations.ts";
import type { Store } from "./doc.ts";
import { addPerformance } from "./performances.ts";
import { addRecord, type Record, type RecordType } from "./records.ts";
import { addSet } from "./sets.ts";
import { addWorkout } from "./workouts.ts";

function log(doc: Y.Doc, entry: string) {
  doc.getArray<string>("log").push([entry]);
}

const migrations = [
  (doc: Y.Doc) => log(doc, "0→1"),
  (doc: Y.Doc) => log(doc, "1→2"),
];

test("migrates a document without a version from the start", () => {
  const doc = new Y.Doc();
  migrate(doc, migrations);
  expect(doc.getArray("log").toArray()).toEqual(["0→1", "1→2"]);
  expect(readSchemaVersion(doc)).toBe(2);
});

test("runs only the migrations after the stored version", () => {
  const doc = new Y.Doc();
  migrate(doc, migrations.slice(0, 1));
  migrate(doc, migrations);
  expect(doc.getArray("log").toArray()).toEqual(["0→1", "1→2"]);
});

test("leaves a document from a newer version alone", () => {
  const doc = new Y.Doc();
  doc.getMap("meta").set("version", 5);
  migrate(doc, migrations);
  expect(doc.getArray("log").length).toBe(0);
  expect(readSchemaVersion(doc)).toBe(5);
});

test("merges light and failure sets into working ones", () => {
  const doc = new Y.Doc();
  const sets = doc.getMap<Y.Map<unknown>>("sets");
  for (const type of ["warm-up", "working", "light", "failure"]) {
    sets.set(type, new Y.Map([["type", type]]));
  }
  migrate(doc);
  expect([...sets.values()].map((s) => s.get("type"))).toEqual([
    "warm-up",
    "working",
    "working",
    "working",
  ]);
});

test("replaces rep presets of changed exercises with ranges", () => {
  const doc = new Y.Doc();
  const exercises = doc.getMap<Y.Map<unknown>>("exercises");
  const custom = { min: 5, max: 10 };
  for (const reps of ["low", "medium", "high", custom, undefined]) {
    exercises.set(String(exercises.size), new Y.Map([["reps", reps]]));
  }
  migrate(doc);
  expect([...exercises.values()].map((e) => e.get("reps"))).toEqual([
    { min: 6, max: 8 },
    { min: 8, max: 12 },
    { min: 12, max: 15 },
    custom,
    undefined,
  ]);
});

const exercise = "OvlOX8JCqg0lEuaPBU3G";

function workout(
  store: Store,
  id: string,
  startedAt: number,
  sets: number[][],
) {
  addWorkout(store, {
    id,
    user: "user",
    name: id,
    startedAt,
    completedAt: startedAt,
  });
  addPerformance(store, {
    id,
    user: "user",
    workout: id,
    exercise,
    order: 0,
    startedAt,
  });
  sets.forEach(([weight, reps], order) =>
    addSet(store, {
      id: `${id}-${order}`,
      user: "user",
      workout: id,
      exercise,
      performance: id,
      order,
      type: "working",
      weight,
      reps,
      completed: true,
    }),
  );
}

function record(store: Store, id: string, type: RecordType, current: number) {
  addRecord(store, {
    id: `${type}-${id}`,
    user: "user",
    workout: id,
    exercise,
    performance: id,
    set: `${id}-0`,
    createdAt: 0,
    type,
    previous: undefined,
    current,
    full: current,
  });
}

function records(store: Store, type: RecordType) {
  return [...store.personal.getMap<Y.Map<unknown>>("records").values()]
    .map((r) => r.toJSON() as Record)
    .filter((r) => r.type === type)
    .map((r) => [r.performance, round(r.current), round(r.previous)])
    .sort();
}

function round(value: number | undefined) {
  return value !== undefined ? Math.round(value * 100) / 100 : undefined;
}

test("builds the records of 1RM again by Epley", () => {
  const store: Store = { personal: new Y.Doc(), hasServer: false };
  store.personal.getMap("meta").set("version", 2);

  // 90 × 10 and 103 × 5 are 120 and 115.9 by Brzycki, 120 and 120.17 by Epley
  workout(store, "b", 2, [[103, 5]]);
  workout(store, "a", 1, [[90, 10]]);
  record(store, "a", "one_rep_max", 120);
  record(store, "gone", "one_rep_max", 999);
  record(store, "a", "weight", 90);

  migrate(store.personal);

  expect(records(store, "one_rep_max")).toEqual([
    ["a", 120, undefined],
    ["b", 120.17, 120],
  ]);
  expect(records(store, "weight")).toEqual([["a", 90, undefined]]);
  expect(readSchemaVersion(store.personal)).toBe(SCHEMA_VERSION);
});

test("splits weight and height into a record each", () => {
  const doc = new Y.Doc();
  doc.getMap("meta").set("version", 3);
  const measurements = doc.getMap<Y.Map<unknown>>("measurements");
  const combined: [string, number, number, number][] = [
    ["c", 3, 81, 180],
    ["a", 1, 0, 180],
    ["b", 2, 80, 180],
    ["d", 4, 82, 181],
  ];
  for (const [id, createdAt, weight, height] of combined) {
    measurements.set(
      id,
      new Y.Map<unknown>([
        ["user", "user"],
        ["createdAt", createdAt],
        ["weight", weight],
        ["height", height],
      ]),
    );
  }

  migrate(doc);

  expect(
    [...measurements.values()]
      .map((m) => [m.get("type"), m.get("createdAt"), m.get("value")])
      .sort(),
  ).toEqual([
    ["height", 1, 180],
    ["height", 4, 181],
    ["weight", 2, 80],
    ["weight", 3, 81],
    ["weight", 4, 82],
  ]);
});

test("replaces the dumbbell step with a range and leaves other weights", () => {
  const doc = new Y.Doc();
  const performances = doc.getMap<Y.Map<unknown>>("performances");
  const weights = [
    { units: "kg", steps: 2.5, count: 2 },
    { units: "lbs", steps: 5, count: 1 },
    { units: "kg", base: 5, steps: 10 },
    { units: "kg", base: 20, steps: [5, 10], count: 2 },
    undefined,
  ];
  for (const w of weights) {
    performances.set(String(performances.size), new Y.Map([["weights", w]]));
  }
  doc.getMap("meta").set("version", 4);
  migrate(doc);
  expect([...performances.values()].map((p) => p.get("weights"))).toEqual([
    {
      kind: "dumbbell",
      units: "kg",
      count: 2,
      ranges: [{ from: 2.5, to: 40, step: 2.5 }],
      excluded: [],
    },
    {
      kind: "dumbbell",
      units: "lbs",
      count: 1,
      ranges: [{ from: 5, to: 90, step: 5 }],
      excluded: [],
    },
    { kind: "machine", units: "kg", base: 5, steps: 10, count: 1 },
    { kind: "barbell", units: "kg", base: 20, steps: [5, 10] },
    undefined,
  ]);
});

test("splits the weights bag into the kinds of the equipment", () => {
  const doc = new Y.Doc();
  doc.getMap("meta").set("version", 5);
  const performances = doc.getMap<Y.Map<unknown>>("performances");
  const weights = [
    {
      units: "kg",
      count: 2,
      ranges: [{ from: 2, to: 10, step: 2 }],
      excluded: [4],
    },
    { units: "kg", base: 5, steps: 5, additional: 2.5, count: 2 },
    { units: "lbs", base: 20, steps: [5, 10, 20], count: 2 },
    { units: "kg", steps: [2.5, 5], count: 1, frame: 20 },
    { units: "kg" },
  ];
  for (const w of weights) {
    performances.set(String(performances.size), new Y.Map([["weights", w]]));
  }

  migrate(doc);

  expect([...performances.values()].map((p) => p.get("weights"))).toEqual([
    {
      kind: "dumbbell",
      units: "kg",
      count: 2,
      ranges: [{ from: 2, to: 10, step: 2 }],
      excluded: [4],
    },
    { kind: "machine", units: "kg", base: 5, steps: 5, additional: 2.5, count: 2 },
    { kind: "barbell", units: "lbs", base: 20, steps: [5, 10, 20] },
    { kind: "plates", units: "kg", steps: [2.5, 5], frame: 20, count: 1 },
    undefined,
  ]);
  expect(readSchemaVersion(doc)).toBe(SCHEMA_VERSION);
});

function row(map: Y.Map<Y.Map<unknown>>, entry: Record<string, unknown>) {
  map.set(String(map.size), new Y.Map(Object.entries(entry)));
}

const archivedIds = (map: Y.Map<Y.Map<unknown>>) =>
  [...map.entries()]
    .filter(([, entity]) => entity.get("archived") === true)
    .map(([id]) => id)
    .sort();

test("hides the completed history of other programs behind the flag", () => {
  const doc = new Y.Doc();
  doc.getMap("meta").set("version", 6);

  const workouts = doc.getMap<Y.Map<unknown>>("workouts");
  row(workouts, {
    user: "user",
    program: undefined,
    startedAt: 1,
    completedAt: 1,
  });
  row(workouts, { user: "user", program: "old", startedAt: 2, completedAt: 2 });
  row(workouts, { user: "user", program: "new", startedAt: 3, completedAt: 3 });
  row(workouts, { user: "user", program: "old", startedAt: 4, completedAt: null });
  // The stamps on the children never decide, only the parent does: this one
  // carries the new program yet belongs to the unfinished old workout.
  const performances = doc.getMap<Y.Map<unknown>>("performances");
  row(performances, { workout: "0", program: undefined });
  row(performances, { workout: "1", program: "old" });
  row(performances, { workout: "3", program: "new" });
  const sets = doc.getMap<Y.Map<unknown>>("sets");
  row(sets, { workout: "0" });
  row(sets, { workout: "1" });
  row(sets, { workout: "3" });
  const records = doc.getMap<Y.Map<unknown>>("records");
  row(records, { workout: "1", program: "old" });
  row(records, { workout: "2", program: "new" });

  migrate(doc);

  expect(archivedIds(workouts)).toEqual(["0", "1"]);
  expect(archivedIds(performances)).toEqual(["0", "1"]);
  expect(archivedIds(sets)).toEqual(["0", "1"]);
  expect(archivedIds(records)).toEqual(["0"]);
  expect(readSchemaVersion(doc)).toBe(SCHEMA_VERSION);
});

test("moves the repeat rule to the newest kept workout", () => {
  const doc = new Y.Doc();
  doc.getMap("meta").set("version", 6);

  const workouts = doc.getMap<Y.Map<unknown>>("workouts");
  row(workouts, {
    user: "user",
    program: "new",
    startedAt: 1,
    completedAt: 1,
    repeat: { id: "legs", from: "2026-01-05", days: 7 },
  });
  row(workouts, {
    user: "user",
    program: "old",
    startedAt: 3,
    completedAt: 3,
    repeat: { id: "legs", from: "2026-01-05", days: 8 },
  });
  row(workouts, { user: "user", program: "new", startedAt: 5, completedAt: 5 });

  migrate(doc);

  expect(workouts.get("1")?.get("archived")).toBe(true);
  expect(workouts.get("0")?.get("repeat")).toEqual({
    id: "legs",
    from: "2026-01-05",
    days: 8,
  });
});

test("leaves the repeat series that stays whole alone", () => {
  const doc = new Y.Doc();
  doc.getMap("meta").set("version", 6);

  const workouts = doc.getMap<Y.Map<unknown>>("workouts");
  row(workouts, {
    user: "user",
    program: "old",
    startedAt: 1,
    completedAt: 1,
    repeat: { id: "legs", from: "2026-01-05", days: 7 },
  });
  row(workouts, {
    user: "user",
    program: "new",
    startedAt: 3,
    completedAt: 3,
    repeat: { id: "arms", from: "2026-02-02", days: 5 },
  });

  migrate(doc);

  expect(workouts.get("0")?.get("repeat")).toEqual({
    id: "legs",
    from: "2026-01-05",
    days: 7,
  });
});
