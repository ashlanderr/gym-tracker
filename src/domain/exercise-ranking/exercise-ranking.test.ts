import { describe, expect, test } from "vitest";
import { EXERCISES } from "../../db/exercises/constants.ts";
import type { Exercise } from "../../db";
import {
  exerciseGroup,
  rankExercises,
  similarity,
  type ExerciseUsage,
} from "./exercise-ranking.ts";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

const catalog = Object.values(EXERCISES) as Exercise[];
const byId = Object.fromEntries(catalog.map((e) => [e.id, e]));

const bench = byId["OvlOX8JCqg0lEuaPBU3G"]; // Жим штанги лёжа
const dbBench = byId["uTAoik0jk8O6L43JTxWm"]; // Жим гантелей лёжа
const smithBench = byId["dtIXYD39WtA4aAFikfS6"]; // Жим штанги лёжа в Смите
const inclineBench = byId["sC31YlCwvicBjH6dbTTY"]; // Наклонный жим со штангой
const fly = byId["tX9HxwCkIckqNaEaf2Dq"]; // Бабочка в тренажёре
const curl = byId["TIei5nUKqsyTyJ6H64Il"]; // Сгибание рук с гантелями на бицепс
const deadlift = byId["CrFwcUXnZwW86TyzXato"]; // Становая тяга со штангой

function usageOf(entries: [Exercise, number, number?][]): Map<string, ExerciseUsage> {
  return new Map(
    entries.map(([exercise, daysAgo, count = 1]) => [
      exercise.id,
      { lastAt: now - daysAgo * DAY, count },
    ]),
  );
}

describe("similarity", () => {
  test("the same muscle profile is one, whatever the name", () => {
    expect(similarity(bench, dbBench)).toBeCloseTo(1);
    expect(similarity(bench, smithBench)).toBeCloseTo(1);
  });

  test("an angle variant stays close, a fly drops, an unrelated move falls", () => {
    expect(similarity(bench, inclineBench)).toBeGreaterThan(0.9);
    expect(similarity(bench, fly)).toBeLessThan(similarity(bench, inclineBench));
    expect(similarity(bench, curl)).toBeLessThan(similarity(bench, fly));
  });
});

describe("exerciseGroup", () => {
  test("presses replace presses, a fly is similar, curls and pulls are other", () => {
    expect(exerciseGroup(bench, smithBench)).toBe("alternative");
    // an angle variant is still the same move by muscles, so it is an
    // alternative too: the catalog cannot tell an incline from a flat press
    expect(exerciseGroup(bench, inclineBench)).toBe("alternative");
    expect(exerciseGroup(bench, fly)).toBe("similar");
    expect(exerciseGroup(bench, curl)).toBe("other");
    expect(exerciseGroup(bench, deadlift)).toBe("other");
  });
});

describe("rankExercises when replacing", () => {
  test("the replaced exercise itself never shows", () => {
    const ranked = rankExercises(catalog, new Map(), bench);
    expect(ranked.some((e) => e.id === bench.id)).toBe(false);
  });

  test("without any history alternatives come first and prefer other equipment", () => {
    const ranked = rankExercises(catalog, new Map(), bench);
    // the same-equipment Smith press waits until every other-gear press,
    // even one that sorts after it alphabetically, like plate push-ups
    expect(ranked[0].id).toBe(dbBench.id);
    const pushUps = byId["vnfq6g1RjYvyp6WsM0pk"]; // Отжимания с блином на спине
    expect(ranked.indexOf(pushUps)).toBeLessThan(ranked.indexOf(smithBench));
    expect(ranked.indexOf(smithBench)).toBeLessThan(ranked.indexOf(fly));
    expect(ranked.indexOf(fly)).toBeLessThan(ranked.indexOf(curl));
  });

  test("groups are hard: a fresh similar exercise stays under untried alternatives", () => {
    const usage = usageOf([[fly, 1]]);
    const ranked = rankExercises(catalog, usage, bench);
    expect(ranked.indexOf(fly)).toBeGreaterThan(ranked.indexOf(smithBench));
  });

  test("inside alternatives the recent one wins", () => {
    const usage = usageOf([[smithBench, 1], [dbBench, 20]]);
    const ranked = rankExercises(catalog, usage, bench);
    expect(ranked.indexOf(smithBench)).toBeLessThan(ranked.indexOf(dbBench));
  });

  test("inside similar the recent one wins over the closer muscles", () => {
    // Бабочка further by muscles than the incline press, but done last week
    const usage = usageOf([[fly, 7]]);
    const ranked = rankExercises(catalog, usage, bench);
    const similar = ranked.filter((e) => exerciseGroup(bench, e) === "similar");
    expect(similar.indexOf(fly)).toBe(0);
  });
});

describe("rankExercises when adding", () => {
  test("recent exercises float to the top of a cold list", () => {
    const usage = usageOf([
      [curl, 1],
      [dbBench, 3, 4],
      [deadlift, 10, 6],
    ]);
    const ranked = rankExercises(catalog, usage, null);
    expect(ranked.slice(0, 3).map((e) => e.id)).toEqual([
      curl.id,
      dbBench.id,
      deadlift.id,
    ]);
  });

  test("the never used stay alphabetical", () => {
    const usage = usageOf([[curl, 1]]);
    const ranked = rankExercises(catalog, usage, null);
    expect(ranked[0].id).toBe(curl.id);
    const rest = ranked.slice(1).map((e) => e.name);
    expect(rest).toEqual(rest.slice().sort((a, b) => a.localeCompare(b)));
  });
});
