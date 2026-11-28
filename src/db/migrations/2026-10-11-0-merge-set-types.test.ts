import * as Y from "yjs";
import { mergeSetTypesIntoWorking } from "./2026-10-11-0-merge-set-types.ts";

test("merges light and failure sets into working ones", () => {
  const doc = new Y.Doc();
  const sets = doc.getMap<Y.Map<unknown>>("sets");
  for (const type of ["warm-up", "working", "light", "failure"]) {
    sets.set(type, new Y.Map([["type", type]]));
  }
  mergeSetTypesIntoWorking(doc);
  expect([...sets.values()].map((s) => s.get("type"))).toEqual([
    "warm-up",
    "working",
    "working",
    "working",
  ]);
});
