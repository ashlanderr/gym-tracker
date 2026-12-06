// One-time importer for the exercise catalog: copies the render
// frames next to the catalog and names every file after the `image` key of the
// entry it belongs to. The key is derived from the source file name, so a
// catalog that drifted away from the frames is an error instead of a silently
// missing picture.
//
//   node scripts/import-exercise-catalog-images.cjs <frames-dir> [--dry-run] [--fix-keys]
//
// --fix-keys rewrites the `image` keys of the catalog to the derived names
// where a key only carries extra noise behind the frame it means.
// After copying, run scripts/balance-exercise-images.cjs on the new folder to
// get the centered versions the list rows use.
const fs = require("fs");
const path = require("path");

const CATALOG = path.resolve(__dirname, "../src/db/exercises/constants.ts");
const OUT = path.resolve(__dirname, "../src/db/exercises/assets");

// Trailing words of the source names that say nothing about the exercise: the
// body-part tag the renders carry, the gender of the model, version counters.
const BODY =
  /^(chest|chest\+|back|waist|hips?|thighs|shoulders?|upper[- ]?arms?|lower[- ]?arms?|forearms?|arms?|calves|calf|cardio|plyometrics|legs|neck)$/i;
const NOISE =
  /^(male|female|m|f|fix|version|v|ii|iii|iv|1|2|3|4|5|upper|lower|upeer)$/i;
// The tag is dropped only when it does not strand one of these: "Push up on
// Forearms" keeps "Forearms", "Cable Curl Upper Arms" does not keep "Upper".
const STOP = /^(on|of|and|in|at|to|the|for|with|under)$/i;

function slugOf(file) {
  const tokens = file
    .replace(/\.webp$/i, "")
    .replace(/^\d+/, "")
    .replace(/^-+|-+$/g, "")
    .replace(/-/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/\s+/)
    .filter(Boolean)
    // "Shoulders1" is a body tag, the "3" of "3 4 Sit up" is the exercise
    .map((t) => (/^[a-zA-Z].*\d*$/.test(t) ? t.replace(/\d+$/, "") : t));

  while (tokens.length > 1) {
    const last = tokens[tokens.length - 1];
    const before = tokens[tokens.length - 2];
    if (!(NOISE.test(last) || BODY.test(last))) break;
    if (STOP.test(before)) break;
    tokens.pop();
  }

  return tokens
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Frames of one exercise shot twice differ only in the camera: the first keeps
// the plain name, the duplicate gets -2.
function sourcesOf(dir) {
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith(".webp"))
    .sort((a, b) =>
      a.slice(0, 4).localeCompare(b.slice(0, 4), "en", { numeric: true }),
    );

  const bySlug = new Map();
  for (const file of files) {
    const slug = slugOf(file);
    const key = bySlug.has(slug) ? `${slug}-2` : slug;
    if (bySlug.has(key)) throw new Error(`name ${key} taken twice: ${file}`);
    bySlug.set(key, file);
  }
  return bySlug;
}

function catalogImages() {
  const text = fs.readFileSync(CATALOG, "utf8");
  return [...text.matchAll(/image:\s*"([^"]+)"/g)].map((m) => m[1]);
}

function fixKeys(sources, images) {
  const claimed = new Set(images.filter((image) => sources.has(image)));
  const renames = new Map();

  for (const image of images.filter((image) => !sources.has(image))) {
    const hits = [...sources.keys()].filter(
      (slug) => !claimed.has(slug) && image.startsWith(slug),
    );
    if (hits.length !== 1) continue;
    claimed.add(hits[0]);
    renames.set(image, hits[0]);
  }
  if (!renames.size) return false;

  fs.writeFileSync(
    CATALOG,
    fs
      .readFileSync(CATALOG, "utf8")
      .replace(/image:\s*"([^"]+)"/g, (all, image) =>
        renames.has(image) ? `image: "${renames.get(image)}"` : all,
      ),
  );
  console.log(
    `renamed ${renames.size} image keys:`,
    [...renames].map(([from, to]) => `${from} -> ${to}`),
  );
  return true;
}

function report(sources, images) {
  const duplicates = images.filter((image, i) => images.indexOf(image) !== i);
  const missing = images.filter((image) => !sources.has(image));
  const unused = [...sources.keys()].filter((slug) => !images.includes(slug));

  console.log(`catalog: ${images.length} entries, frames: ${sources.size}`);
  if (duplicates.length) console.log("DUPLICATE image keys:", duplicates);
  if (missing.length) console.log("NO SOURCE FRAME for:", missing);
  if (unused.length)
    console.log(
      `frames left out of the catalog (${unused.length}):`,
      unused.slice(0, 12),
    );

  return !duplicates.length && !missing.length;
}

function importAll(dir, sources, images) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const image of images) {
    fs.copyFileSync(
      path.join(dir, sources.get(image)),
      path.join(OUT, `${image}.webp`),
    );
  }
  console.log(`copied ${images.length} frames to ${OUT}`);
}

const [dir, ...flags] = process.argv.slice(2);
if (!dir) {
  console.log(
    "usage: node scripts/import-exercise-catalog-images.cjs <frames-dir> [--dry-run] [--fix-keys]",
  );
  process.exitCode = 1;
} else {
  const sources = sourcesOf(dir);
  let images = catalogImages();

  if (flags.includes("--fix-keys") && fixKeys(sources, images)) {
    images = catalogImages();
  }

  const ok = report(sources, images);
  if (!ok) {
    console.log("not copying: the catalog and the frames do not match");
    process.exitCode = 1;
  } else if (flags.includes("--dry-run")) {
    console.log("dry run, nothing copied");
  } else {
    importAll(dir, sources, images);
  }
}
