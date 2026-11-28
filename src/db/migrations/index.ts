import * as Y from "yjs";
import { useEffect, useState } from "react";
import type { Store } from "../doc.ts";
import { mergeSetTypesIntoWorking } from "./2026-10-11-0-merge-set-types.ts";
import { replaceRepPresetsWithRanges } from "./2026-10-11-1-rep-presets.ts";
import { rebuildOneRepMaxRecordsByEpley } from "./2026-10-11-2-epley-records.ts";
import { splitMeasurementsByType } from "./2026-10-23-3-split-measurements.ts";
import { replaceDumbbellStepWithRanges } from "./2026-11-08-4-dumbbell-ranges.ts";
import { splitWeightsByKind } from "./2026-11-28-5-split-weights-by-kind.ts";
import { archiveOldPrograms } from "./2026-11-28-6-archive-old-programs.ts";

type Migration = (doc: Y.Doc) => void;

// The migration at index i moves the data from version i to i + 1. File
// names carry the creation date and this index, so the folder sorts in
// order: the array is the one that runs it.
const MIGRATIONS: Migration[] = [
  mergeSetTypesIntoWorking,
  replaceRepPresetsWithRanges,
  rebuildOneRepMaxRecordsByEpley,
  splitMeasurementsByType,
  replaceDumbbellStepWithRanges,
  splitWeightsByKind,
  archiveOldPrograms,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

const VERSION_KEY = "version";

function meta(doc: Y.Doc): Y.Map<unknown> {
  return doc.getMap("meta");
}

export function readSchemaVersion(doc: Y.Doc): number {
  const version = meta(doc).get(VERSION_KEY);
  return typeof version === "number" ? version : 0;
}

export function useSchemaVersion(store: Store): number {
  const [version, setVersion] = useState(() =>
    readSchemaVersion(store.personal),
  );

  useEffect(() => {
    const map = meta(store.personal);
    const observer = () => setVersion(readSchemaVersion(store.personal));
    observer();
    map.observe(observer);
    return () => map.unobserve(observer);
  }, [store]);

  return version;
}

export function migrate(doc: Y.Doc, migrations: Migration[] = MIGRATIONS) {
  const from = readSchemaVersion(doc);
  if (from >= migrations.length) return;

  doc.transact(() => {
    for (let v = from; v < migrations.length; ++v) {
      migrations[v](doc);
    }
    meta(doc).set(VERSION_KEY, migrations.length);
  });
}
