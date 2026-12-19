# Gym Tracker

Current state: the `legacy` branch is the app in real use. It gets ideas from
the rewrite in `main` and from prototypes, so they can be tried on real
workouts. `main` is the Android rewrite and is not merged here.
The MVP plan and the list of half-baked features to cut live in [ROADMAP.md](ROADMAP.md).

## Dev Server

Run the server as a background task.
To start the server use this command:

```bash
# On Linux
npm run dev -- --host 0.0.0.0 --port 5173

# On Windows use npm.cmd: PowerShell's execution policy blocks npm.ps1,
# so plain `npm run dev` fails with UnauthorizedAccess.
npm.cmd run dev -- --host 0.0.0.0 --port 5173
```

## Memory

Don't use auto-memory. Everything worth keeping goes into project files:
rules into this file, decisions and research into docs next to the code.

## Tests

Use mutation tests methodology:

1. Write test for new feature
2. It should pass
3. Break the feature, predict which test will fail and why
4. Run tests, check that your prediction is correct
5. If your prediction:
   a. is wrong - rewrite test and try again
   b. is right - fix code and continue

For visual tests use playwright MCP at a 366px wide viewport. Set it with CDP
`Emulation.setDeviceMetricsOverride` `{width: 366, height: 800,
deviceScaleFactor: 1, mobile: true}` through `browser_run_code_unsafe`, not
`browser_resize`: only the mobile emulation gives overlay scrollbars, while a
desktop scrollbar eats 15px from every scrolling container. Re-check
`window.innerWidth` before measuring; re-apply after a browser restart.

Write only reasonable tests.
Don't try to test any little thing.

## Type check

Run `npm run typecheck` (`tsc -b`), never a bare `tsc --noEmit`. The root
tsconfig is a solution file with empty `files` and only project references,
so `--noEmit` type-checks nothing and passes silently. `tsc -b` follows the
references into `tsconfig.app.json`, whose `include` covers all of `src`,
tests included, so it is the only command that catches type errors in test
files. vitest runs the tests through esbuild, which strips types without
checking them, so passing tests never mean passing types.

## Git

Commit only when user asked.
Don't branch out without explicit request.
Use English for commit messages.
Always try to prefer git message over comments.
Use commit message to describe reasons and decisions.
Keep the code clean from unnecessary comments.

## UI

- Mobile first: the app is used on a phone during a workout.
- No workarounds if possible, write clean UI code.
- Use containers to compute sizes, don't hard-code them.
- Use CSS Modules where possible.
- Follow current component folder structure.
- Check existing components before inventing new ones.
- Fix exactly the reported issue. Propose related improvements instead of shipping them.
- Build mockups and visual comparisons as pages in the repo (`src/pages/<Name>/`, a route, real components), not as published Artifacts. Open them and look before reporting.

## Legacy Branch

The point of this branch is to test new mechanics on real workouts.

- The stored data is real and synced: prefer not to change the data model.
  Change the UI freely, and take a feature from `main` or a prototype only if
  it fits the current data. A data change is fine when it is small and
  backward compatible: old data keeps working without migration. For bigger
  changes think twice and say so explicitly before shipping them.
- State that is not stored (statuses, locks, highlights) is derived from the
  existing data.
- Visual metaphor stays minimal dark. Typography, sizes, animations and
  details come from `main`.
- Don't invent recommendation or hint logic (weights, reps, when to show
  hints or questions) without explicit instructions. It's a separate design
  task.
