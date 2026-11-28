import * as Y from "yjs";
import { archiveOldPrograms } from "./2026-11-28-6-archive-old-programs.ts";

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

  const workouts = doc.getMap<Y.Map<unknown>>("workouts");
  row(workouts, {
    user: "user",
    program: undefined,
    startedAt: 1,
    completedAt: 1,
  });
  row(workouts, { user: "user", program: "old", startedAt: 2, completedAt: 2 });
  row(workouts, { user: "user", program: "new", startedAt: 3, completedAt: 3 });
  row(workouts, {
    user: "user",
    program: "old",
    startedAt: 4,
    completedAt: null,
  });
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

  archiveOldPrograms(doc);

  expect(archivedIds(workouts)).toEqual(["0", "1"]);
  expect(archivedIds(performances)).toEqual(["0", "1"]);
  expect(archivedIds(sets)).toEqual(["0", "1"]);
  expect(archivedIds(records)).toEqual(["0"]);
});

test("moves the repeat rule to the newest kept workout", () => {
  const doc = new Y.Doc();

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

  archiveOldPrograms(doc);

  expect(workouts.get("1")?.get("archived")).toBe(true);
  expect(workouts.get("0")?.get("repeat")).toEqual({
    id: "legs",
    from: "2026-01-05",
    days: 8,
  });
});

test("leaves the repeat series that stays whole alone", () => {
  const doc = new Y.Doc();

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

  archiveOldPrograms(doc);

  expect(workouts.get("0")?.get("repeat")).toEqual({
    id: "legs",
    from: "2026-01-05",
    days: 7,
  });
});
