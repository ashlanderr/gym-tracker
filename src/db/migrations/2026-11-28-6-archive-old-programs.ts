import * as Y from "yjs";
import { collection, maxBy } from "../db.ts";
import { values } from "./helpers.ts";

// Programs were eras of the history, and only the era of the last workout
// stays real: everything completed under another program hides behind the
// archived flag. A workout's whole chain goes with it by the reference: the
// stamps on its children could disagree with the parent, and sets never had
// one. An unfinished workout is the present, not history. The rule of a
// repeat lives on its latest workout, so when that one goes under the flag,
// the rule moves to the newest kept one: the copies on older workouts are
// stale snapshots, and planning from them would change the interval.
export function archiveOldPrograms(doc: Y.Doc) {
  const workouts = values<WorkoutV6>(doc, "workouts");
  const last = maxBy(
    workouts.filter((w) => w.completedAt !== null),
    (a, b) => a.startedAt - b.startedAt,
  );
  if (!last) return;

  const archived = new Set(
    workouts
      .filter((w) => w.completedAt !== null && w.program !== last.program)
      .map((w) => w.id),
  );

  for (const id of archived) {
    collection(doc, "workouts").get(id)?.set("archived", true);
  }
  for (const name of ["performances", "sets", "records"]) {
    for (const entity of collection(doc, name).values()) {
      if (archived.has(entity.get("workout"))) entity.set("archived", true);
    }
  }

  const series = new Map<string, WorkoutV6[]>();
  for (const workout of workouts) {
    if (!workout.repeat) continue;
    const members = series.get(workout.repeat.id) ?? [];
    members.push(workout);
    series.set(workout.repeat.id, members);
  }

  for (const members of series.values()) {
    const byDate = members.sort((a, b) => a.startedAt - b.startedAt);
    const newest = byDate.at(-1)!;
    if (!archived.has(newest.id)) continue;
    const kept = [...byDate].reverse().find((w) => !archived.has(w.id));
    if (kept) {
      const rule = collection(doc, "workouts")
        .get(newest.id)
        ?.get("repeat");
      collection(doc, "workouts").get(kept.id)?.set("repeat", rule);
    }
  }
}

interface WorkoutV6 {
  id: string;
  program: string | undefined;
  startedAt: number;
  completedAt: number | null;
  repeat?: { id: string };
}
