import * as Y from "yjs";
import { collection } from "../db.ts";

// Raw rows of a collection, read in the shape a migration expects.
export function values<E>(doc: Y.Doc, name: string): E[] {
  return [...collection(doc, name).entries()].map(
    ([id, data]) => ({ id, ...data.toJSON() }) as E,
  );
}
