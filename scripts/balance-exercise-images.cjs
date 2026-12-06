// Builds the "balanced" duplicates of the exercise frames used by the list
// rows: transparency key (bakes the black studio background out),
// the luminance centroid ("center of mass") of the subject moved to the
// center of a square canvas, and the subject scaled so its spread around
// that centroid takes a constant share of the canvas. Re-runnable: it always
// reads the originals and overwrites the copies.
//
//   node scripts/balance-exercise-images.cjs [images-dir]
//
// The copies go to <images-dir>/balanced. Without an argument it balances
// the app catalog:
//   node scripts/balance-exercise-images.cjs
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const SRC = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.resolve(__dirname, "../src/db/exercises/assets");
const OUT = path.join(SRC, "balanced");

const CANVAS = 320;
// Half of the canvas the 97%-mass circle of the subject takes. Bigger
// numbers zoom the figure up inside its tile.
const SUBJECT_FILL = 0.45;
// Pixels of lightness above the background before a pixel is subject.
const ALPHA_CUTOFF = 16;
// Alpha below which a pixel is dropped completely, and the soft window that
// keeps the edge of the render anti-aliased instead of stair-stepped. Kept
// steep: a slow ramp leaves translucent shadow haze over the card color.
const ALPHA_KEEP = 0.85;
const ALPHA_SOFT = 0.15;
// Below this mass fraction the centroid is noise, fall back to the box center.
const MIN_MASS = 200;

function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith(".webp"))) {
    const { data, info } = await sharp(path.join(SRC, file))
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width: w, height: h, channels: c } = info;

    // Background estimate: the studio backdrop is the darkest big region, so
    // the low percentile of the luminance distribution stands in for it.
    const lums = new Float64Array(w * h);
    for (let i = 0, p = 0; i < w * h; i++, p += c) {
      lums[i] = luminance(data[p], data[p + 1], data[p + 2]);
    }
    const sorted = Float64Array.from(lums).sort();
    const bg = sorted[Math.floor(sorted.length * 0.12)];

    // Key the whole frame to premultiplied RGBA and collect the subject
    // statistics: mass, first moments (centroid) and bounding box.
    const keyed = Buffer.alloc(w * h * 4);
    const massOf = new Float64Array(w * h);
    let mass = 0;
    let sx = 0;
    let sy = 0;
    let minx = w;
    let miny = h;
    let maxx = -1;
    let maxy = -1;
    for (let i = 0, p = 0; i < w * h; i++, p += c) {
      const over = lums[i] - bg;
      let a = (over * 255) / ALPHA_CUTOFF;
      a = a < ALPHA_KEEP ? 0 : Math.min(1, (a - ALPHA_KEEP) / ALPHA_SOFT + ALPHA_KEEP);
      const m = a * lums[i];
      massOf[i] = m;
      if (m > 0) {
        mass += m;
        sx += m * (i % w);
        sy += m * Math.floor(i / w);
        if (i % w < minx) minx = i % w;
        if (i % w > maxx) maxx = i % w;
        if (Math.floor(i / w) < miny) miny = Math.floor(i / w);
        if (Math.floor(i / w) > maxy) maxy = Math.floor(i / w);
      }
      const d = i * 4;
      const alpha8 = Math.round(a * 255);
      keyed[d] = Math.round(data[p] * (alpha8 / 255));
      keyed[d + 1] = Math.round(data[p + 1] * (alpha8 / 255));
      keyed[d + 2] = Math.round(data[p + 2] * (alpha8 / 255));
      keyed[d + 3] = alpha8;
    }

    const centroidX = mass > MIN_MASS ? sx / mass : (minx + maxx) / 2;
    const centroidY = mass > MIN_MASS ? sy / mass : (miny + maxy) / 2;

    // Visual radius: the distance from the centroid inside which sits
    // MASS_RADIUS of the subject mass. This is what "the figure" means to
    // the eye: the bar, plates and body, not the shadow haze that the
    // bounding box of the keyed pixels would still include.
    const MASS_RADIUS = 0.97;
    const hist = new Float64Array(Math.max(w, h));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const m = massOf[y * w + x];
        if (m > 0) hist[Math.ceil(Math.hypot(x - centroidX, y - centroidY))] += m;
      }
    }
    let acc = 0;
    let radius = 1;
    for (let r = 1; r < hist.length; r++) {
      acc += hist[r];
      if (acc >= mass * MASS_RADIUS) {
        radius = r;
        break;
      }
    }
    const side = Math.ceil((radius * 2) / SUBJECT_FILL) + 2;
    const left = Math.round(centroidX - side / 2);
    const top = Math.round(centroidY - side / 2);
    const padL = Math.max(0, -left);
    const padT = Math.max(0, -top);
    const padR = Math.max(0, left + side - w);
    const padB = Math.max(0, top + side - h);

    // Build the padded frame by hand: a transparent margin of the required
    // size, then the grab window is an integer rectangle of that buffer.
    const width = w + padL + padR;
    const height = h + padT + padB;
    const padded = Buffer.alloc(width * height * 4);
    for (let y = 0; y < h; y++) {
      keyed.copy(padded, ((y + padT) * width + padL) * 4, y * w * 4, (y + 1) * w * 4);
    }

    const grab = sharp(padded, {
      raw: { width, height, channels: 4 },
    })
      .extract({ left: left + padL, top: top + padT, width: side, height: side })
      .resize(CANVAS, CANVAS, { filter: "lanczos3" })
      .webp({ quality: 92 });
    const buffer = await grab.toBuffer();

    const name = file.replace(/\.webp$/, "");
    fs.writeFileSync(path.join(OUT, `${name}.webp`), buffer);
    console.log(
      JSON.stringify({
        name,
        boxSize: [maxx - minx + 1, maxy - miny + 1],
        com: [centroidX.toFixed(1), centroidY.toFixed(1)],
        mass: mass.toFixed(0),
        side,
        bytes: buffer.length,
      }),
    );
  }
})();
