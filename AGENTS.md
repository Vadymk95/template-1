# react-enterprise-foundation — agent guide

Production-ready React 19 SPA template. Stack and versions: the table in `.cursor/brain/PROJECT_CONTEXT.md`.

## Start here

1. Read `.cursor/brain/PROJECT_CONTEXT.md`, then `READING_INDEX.md` beside it: it maps a situation to the two or three files that answer it. Also there: `MAP.md` (architecture), `SKELETONS.md` (danger zones), `VERIFICATION.md` (what to run per change), `TEMPLATE_SEEDS.md` (seeds, NOT dead code), `EXTENSIONS.md` (backend, auth, monitoring, analytics, flags, languages, hosting).
2. `.cursor/rules/*.mdc` are **binding for the files they cover**: read the ones for the area you touch before the first edit (`global.mdc` § 0.1 lists which).
3. Before sweeping the source, confirm the work is still needed (`git log --oneline -15` plus one grep) and LOOK instead of inferring (`npm run probe`). Name the files when you dispatch work to another agent.

## Source of truth

- **This file is canonical for every tool** (Claude Code loads it through the import in `CLAUDE.md`). Edit THIS file; never grow the shim.
- **Code is ground truth; this file is a verifiable pointer.** A line that conflicts with the code is stale: follow the code, fix or flag the line in the same session. A pointer names a path and the symbol in it, never a line number: `docs:check` fails `path:12`.
- **One canonical place per fact:** versions → `package.json`, commands → the table below, gate stages → `scripts/gate-tiers.json`, holds → `scripts/version-holds.json`, size budgets → `.size-limit.json`, why → `.cursor/brain/DECISIONS.md`. Everything else points.

## Critical rules

- **Tailwind v4**: no `tailwind.config.ts`; theme in `src/index.css` (`@theme inline {}`), dark mode via `.dark`.
- **Components**: logic in `useComponentName.ts` beside the component; explicit in/out (`const X: FunctionComponent<Props> = () => …` or an explicit return type); interface callbacks in property style. ESLint enforces both. **Pages** are lazy (`PageName.tsx` + `index.ts` with `lazy()`) under `WithSuspense`. **Stores**: Zustand with `createSelectors` in `src/store/<domain>/`, tests alongside.
- **i18n**: every user-visible string goes through `t()`. **Imports**: `@/` alias only, never `../../`. **Reuse first**: search for an existing function, util, component or constant before creating one; match the surrounding file.
- **Content variance**: UI that renders authored copy is proven against content it has NOT seen (`minimal` / `typical` / `long` / `unbroken` text, `none` / `one` / `many` collections) on `/dev/ui/content-stress` (`e2e/dev/content-stress.spec.ts`; widths in `DECISIONS.md`); assembled pages by `e2e/layout-geometry.spec.ts`. Add a case with every content-bearing component, as a `test.step` or an extra assertion in the existing test, never a new `test(` (the suite ceiling in `gate-tiers.json` counts those calls). A wrap class with no red-to-green proof is deleted. Rendering differences are measured, not predicted: `CROSS_BROWSER=1` adds Firefox and WebKit to the geometry specs.

## Commands / the gate

Five agent commands in `.claude/commands/` (`/onboard` `/feat` `/test` `/review` `/docs`), each mirrored by a thin shim in `.cursor/commands/`: edit the `.claude/` file, never the shim. The tier law is the shared block below; this table is the repo's command list, and a `# [<role>]` at the start of a comment says which role of the law the command plays; the stages each gate script runs: `scripts/gate-tiers.json` (`checks.<name>.chain`).

```bash
npm run dev                # Vite dev server
npm run fix                # [fix command] the one remedy: repo-wide autofix, then format
npm test                   # vitest run (the gate runs test:coverage)
npm run verify:iter        # [iterate command] the seconds-long check, run per change
npm run verify:measure     # [measure command] build + look; `-- e2e/<f>.spec.ts` for one preview-mode spec
npm run e2e:one -- <spec>  # [single-spec command] one Playwright spec, free port, through the tracer
npm run test:one -- <file> # [single-test command] one unit test file, through the tracer
npm run red-first          # do the changed tests fail by assertion on the base source; `-- --base <ref>`; a drill-down, not a gate step
npx --no-install eslint <path> # lint one path from the repo root; npm exec --prefix keeps the caller's cwd
npm run probe -- <route> [widths] [--signed-in] [--theme=dark] # [probe command] render, screenshot per width, print measured quantities
npm run verify:push        # [push command] what pre-push runs; phase-aware (gate-tiers.json)
npm run verify             # [gate command] THE gate: every offline check; the push/CI chain, not a desk tool
npm run verify:ci          # [CI gate command] what a Dependabot pull request runs in CI; the push runs it inside the whole gate (alias: ci:local)
npm run verify:full        # the whole gate: the CI gate command plus the dev smoke; the push runs it from phase 1 with every engine on (`GATE_PHASE=full git push` at phase 0), not a desk command
npm run smoke:dev          # the content-stress fixture alone, against `vite dev`
npm run test:e2e:prod      # Playwright against `vite preview` (same mode as the gate)
npm run bench:verify       # [bench command] the gate step by step with timings; `-- --run <script>` runs a script's steps as the push does
npm run trace:report       # [trace report command] findings from .gate-trace.log, then the last 20 pushes
npm run docs:check         # [docs-drift command] docs drift (paths against the files git lists, line pointers, scripts, versions, command table, dead docs, the DECISIONS shape, the gate chain view, its strict flags and any retelling or composition of it); inside verify, weekly CI adds --weekly
npm run test:mutation      # StrykerJS strength gate: weekly mutation.yml, NOT in verify
npm run test:mutation:changed # survivors on the lines this change touches; a local drill-down, no CI job; `-- --pick` lists them
# What the law leaves to this table (one line each, no role tag):
# worker cap: vitest `--maxWorkers=2`; Playwright `--workers=2`
# re-run after a red push: name the failed spec files; Playwright's `--last-failed` also re-runs the tests a capped run never reached, so use it only on a red that finished under the cap; vitest has no such record
# directory option for a lane that does not `cd`: `npm run --prefix <dir> <script>`; the gate trace log: `.gate-trace.log` (gitignored)
```

<!-- shared-harness:begin -->
<!-- Synced from the gatelaw kit; the same in every repository. It names command roles, never commands: stack facts live in `scripts/gate-tiers.json`. -->

### The tier law - the one place it lives

Every other file points here and restates nothing; `scripts/docs-check.mjs` flags a restatement.
`scripts/gate-tiers.json` is the machine-readable form (scripts expected and forbidden per moment, budgets,
phase, the stages of each gate script); where this text and that file disagree, the file wins and the
text is fixed in the same commit.

**Command roles.** The law names what a command is for, never the command. The repo's command table (the
fenced list in `AGENTS.md` outside this block) tags each line `# [<role>]` and holds each runner's flags.
A role marked optional may have no row. The roles:

- **iterate command** - the seconds-long check, per change.
- **measure command** (optional) - builds and looks at a rendered result.
- **probe command** (optional) - renders a route and prints measured quantities.
- **single-spec command** (optional) - one browser spec on a free port, through the tracer.
- **single-test command** - one unit test file, through the tracer.
- **fix command** - the remedy: autofix, then format.
- **push command** (optional) - what the pre-push hook runs, where that is a script of its own.
- **gate command** - every offline check; not a desk tool.
- **CI gate command** - what a Dependabot pull request runs in CI; the push runs it as a part of the whole gate from phase 1.
- **docs-drift command** - mechanical doc drift: paths, scripts, versions, the chain view.
- **bench command** (optional) - the gate step by step, with timings.
- **trace report command** - findings from the gate trace log.

**Four moments, and one that is not a gate.**

- **Iterate** - per change, seconds: the iterate command, then the single-test command on each test file
  the change touched or added, never the suite; where it touches a surface with its own browser spec, that
  one spec through the single-spec command. A command that takes a file list runs
  nothing, and says so, when the list is empty.
- **Measure** - when only a rendered result can answer: the measure or the probe command. Legal at any time, in any lane. Measuring is not verifying: it runs no
  lint, no types, no tests.
- **Commit** - the pre-commit hook owns it: staged autofix, the TDD sibling gate, then the docs-drift check on
  staged docs. Nothing to run by hand. A commit body or footer line over 100 characters is rejected (the header
  cap is 96): wrap the body.
- **Push** - the pre-push hook runs the gate once, never shortened by what the diff touched. Where the repo
  has heavy stages (those that need a build), phase 0 (before the first deploy) runs the offline checks
  and skips them; phase 1 (from the first deploy) runs the whole gate: the CI gate command plus every stage
  the repo marks push-only (the dev-server smoke, every browser engine, an explicit worker cap on each
  browser stage). A skipped stage is printed, never silent; flip the phase in one commit at the first
  deploy. A repo whose gate has no heavy stage runs the CI gate command at push, and
  `gate-tiers.json` records that a phase switch would gate nothing. With no remote, the lead hand-runs the push
  chain once per slice on the main checkout; an implementer never does.
- **CI** - solo CI. The push is the full gate, so a pull request into the
  default branch runs one job, `build`: install from the lock file, the production build, the bundle budget
  where the repo has one, and the secret scan over the whole history. A Dependabot
  pull request never passes a push: it runs the CI gate command instead of `build`. Nothing runs on a push to the
  default branch, there is no release automation, the weekly scans (security, docs, mutation) stay
  scheduled, and the checks on a pull request's own files run when it changes them: the workflow audit, and
  gate integrity for a gate file. At phase 0 `build` is the only production build check. A heavier CI needs a
  measured reason in `DECISIONS.md`.

**Prohibitions.** An implementer or a reviewer never runs the gate command, a fuller variant of it, a
production build or a browser suite by hand: the full chain belongs to the push hook (and, for a Dependabot
pull request, CI). Parallel lanes never run
heavy stages: heavy work serialises at the push. A single script run alone is a drill-down on a known
failure, not a moment. Every test command names a worker cap. A lane starts nothing heavy while the 1-minute load average is at or above the core
count (`nproc` or `sysctl -n hw.ncpu`); the heavy gate entries wait for it themselves (`scripts/wait-for-load.mjs`: exit 75 if
the machine stays loaded, `GATE_START_LOADED=1` starts anyway).

**A red push costs one fix, not another round of the whole gate.** A browser suite stops after a capped
number of failures. After a red push, fix the
cause, rebuild only when the failing stage runs against a build, re-run the failed spec files until they
pass, then push again: the push still runs the whole gate and reaches what the cap stopped short of. A
runner's re-run-the-failed record can hold tests the capped run never reached: use it only after a red
that finished under the cap. This re-run is the one sanctioned hand-run of a build or of browser tests; it
never replaces the push.

**What earns a browser test.** The suite is counted in invariants, not screens: a new route or component
earns a browser test only when it brings an invariant no existing spec measures (a different layout shell,
an engine-dependent behaviour, the first flow of a class). Everything else is a unit test with the network
mocked, run at iterate. The ceiling is `suites` in `scripts/gate-tiers.json`; it moves on a measurement,
never on habit.

**The gate command is a strict superset of the offline checks CI runs**. A new check goes into the script, never only into the workflow file.

**A cache is not a verdict.** A cached result is valid only when its key holds everything the verdict reads
(for a formatter: the file, its options, the tool version); type-aware lint reads other files, so it
runs uncached in the gate command and in CI.

**Every gate run is traced**; `scripts/trace-report.mjs` turns the log into findings. Silence is a failure: a push that printed no gate
output ran no gate. A line that starts with `ACT` asks a person to act; the
push prints it on every run until that is done.

**Ports.** A busy port means move, never kill a server you did not start: a script behind the free-port
wrapper takes the next free port, a pinned port fails while busy. Only the push gate clears
its own port.

### Lanes - who runs what

- **Implementer subagent.** Works in a hand-made `git worktree` outside the repo directory, on its own port,
  with its own dependency tree or tool cache; iterate and measure only, the gate never runs from a
  worktree. The lead checks the branch out in the main checkout and pushes from there. A lane uses `git -C <dir>`, not `cd`. Lane rules: `.cursor/templates/LANE.md`.
- **Delegated agent (hosted or remote).** Gets a fully specified issue (`.github/ISSUE_TEMPLATE/agent-task.yml`
  where the repo ships it), works on its own branch and opens a draft pull request. Task class: verifiable
  by the gate, under ~400 changed lines, nothing on the mandatory-human-review list.
- **Review, any lane.** The diff plus the iterate command, never a re-run of the gate; the findings are
  correctness, test strength, security, readability. A non-author human approves; for a sole owner the owner's read of the diff is the review, the required checks and the local gate are the barrier, and the ruleset requires no approving review, as an author cannot approve their own PR. A gate or suppression
  change stays red until a reviewer adds the `gate-change` label, never the author
  (`scripts/check-gate-integrity.mjs` lists the change).
- **What an agent may not do:** read .env files but the example, force push (a `+branch` refspec too), `--no-verify` or `-n` on a commit, `--no-verify` on a push, `git reset --hard`,
  `git clean -f`, edit the file that holds the agent-side limits, or edit a gate file without asking first.
  A deny rule is no security boundary (`sh -c`, a full binary
  path, `grep -r` walk past it), the required check on the default branch is.

### Before code - spec and plan

Work of two or more slices, or work that touches a `SKELETONS.md` danger zone, gets `SPEC.md` (what and
why) and `PLAN.md` (how, in 2-7 slices each under ~400 changed lines) under `.cursor/<feature-slug>/`
before the first edit; copy both from `.cursor/templates/`. Approval is the review of the pull
request that adds them (see Review), never a phrase in a chat. `/feat` starts from the plan. Work that fits one slice
needs no files: its acceptance criteria, as Given / When / Then, open the pull request description, and
that review is the approval.

<!-- shared-harness:end -->

## Working agreements

- **Bootstrap after clone**: `npm run prepare` once (`.npmrc` disables lifecycle scripts, so husky does not self-install; `verify:iter` and `verify` fail loudly without hooks, and a push from a clone without them runs no gate). `.npmrc` `min-release-age=3` (days): a brand-new package or an urgent patch needs `npm install <pkg> --min-release-age=0`. The lockfile obeys the same cooldown: `npm run lock:age` (a network-bound check) fails a changed `name@version` younger than `min-release-age`. Prefer waiting out the cooldown. An agent never runs the `--min-release-age=0` install and never edits `scripts/lock-age-allowlist.json` (an agent's classifier refuses both); the operator runs the bypass install and lists the row (reason, expiry no later than the day the version is old enough on its own).
- **Zero warnings** (`eslint --max-warnings 0`, `oxlint --deny-warnings`): fix the cause, never downgrade a rule or sprinkle `eslint-disable`. A directive that must stay names its rule and carries its reason (`-- why`). A rule wrong for a class of files gets a documented file-scoped override in `eslint.config.js`. **Complexity ratchet**: `complexity` 10 / `max-depth` 3 / `max-params` 4 / `max-lines-per-function` 120 / `max-lines` 200 over `src/**`, tests exempt. A hit means new drift: split the function. Raising a number needs a fresh measurement (`DECISIONS.md`).
- **Mutation score** shows whether tests would CATCH a wrong implementation; coverage only shows they RUN it. `thresholds.break` in `stryker.config.json` is a measured floor: raise it after a good run, never lower it to go green.
- **Machine-agnostic configs**: no absolute local paths (the VS Code i18next extension rewrites `i18next.i18nPaths`: keep them relative), and no DURATION measured on one machine. `gate-tiers.json` holds a ratio and a sample size; the gate calibrates its own baseline into the gitignored `.gate-budget.json`.

## Version holds (do not "fix" by bumping)

`scripts/version-holds.json` is the list (range, reason, lift condition, evidence). `scripts/check-version-holds.mjs`, inside `verify`, fails a manifest or lockfile outside a range and a missing Dependabot `ignore`. Why: `DECISIONS.md`.

- **`vitest` + `@vitest/coverage-v8` stay 4.x** (vitest 5 collapses the Stryker gate). **`msw` stays 2.x**: no `overrides` entry to paper over msw 3. **TypeScript stays `~6.0.x`** (typescript-eslint peer). **`@types/node` stays 24.x** (matches `engines.node`, whose floor `scripts/check-engines-floor.mjs` keeps at what the lockfile needs).
- **ESLint + `@eslint/js` stay 10.x**: keep the `$eslint` `overrides` for `eslint-plugin-react` and `eslint-plugin-jsx-a11y`, never `--legacy-peer-deps`; `settings.react.version` stays a literal, never `'detect'`. **`oxlint` tilde-tracks `eslint-plugin-oxlint`** (lockstep releases).

## Out of scope (ask before touching)

Weakening the verify gate, a lint severity or a coverage threshold to get green · removing scaffolding listed in `.cursor/brain/TEMPLATE_SEEDS.md` · a Node engine bump (`engines.node`).

## Changes reach master through a pull request

Branch, push the branch (the push runs the whole gate), open a PR, merge when CI is green. Here `master` has a ruleset requiring the checks listed in `.github/ruleset.json`, and the owner role can bypass it with a direct push: don't. **A fork inherits files, not settings:** it arrives with the whole gate and none of the enforcement until you switch it on (`README.md` § "What your fork does not inherit"). **Commit format**: `type(scope): description`, max 96 chars. Types: `feat` `fix` `chore` `docs` `style` `refactor` `perf` `test` `revert` `build` `ci`.

## Maintaining this file

Keep it at most 200 lines (`docs:check` fails above that). Add a rule when an agent or developer makes the same mistake twice: one line tied to the observed failure. Prune stale lines; a bloated file reduces compliance. Depth lives in `.cursor/brain/`.
