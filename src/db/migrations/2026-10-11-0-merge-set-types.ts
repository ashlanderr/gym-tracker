import * as Y from "yjs";
import { collection } from "../db.ts";

export function mergeSetTypesIntoWorking(doc: Y.Doc) {
  for (const set of collection(doc, "sets").values()) {
    const type = set.get("type");
    if (type === "failure" || type === "light") set.set("type", "working");
  }
}
