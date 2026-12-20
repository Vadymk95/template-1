# Architectural Decisions

History lives in `git log -p -- .cursor/brain/DECISIONS.md` and the linked PRs. This file holds only
decisions that are true today: an entry that stops being true is edited or deleted, never kept as a
log. Each entry has one row in the index below and holds at most 30 lines after its heading
(`docs:check` holds both); it ends with an evidence link. A fork starts its own file and points here
(README § fork checklist).

| Entry                                                              | Date    | Status         |
| ------------------------------------------------------------------ | ------- | -------------- |
| Unit tests run in node unless they live under `src/` | 2026-12 | in force       |
| Solo CI: one build job on a pull request, the push is the whole gate | 2026-12 | in force       |
| The harness and its tests live in gatelaw, and a sync copies them | 2026-11 | in force       |
| The process rules, the role column and the engines floor come from gatelaw | 2026-11 | in force       |
| The report lists the last pushes and a guard keeps the moments map whole | 2026-11 | in force       |
| A trace row names its commit and the red step | 2026-11 | in force       |
| The push runs its steps through one runner that names the red one | 2026-11 | in force       |
| A log keeps four coverage totals and a command's first and last lines | 2026-11 | in force       |
| A script reads a child's whole output and a full phase says its caches | 2026-11 | in force   |
| Mutation on the lines you changed is a local command               | 2026-11 | in force       |
| Stryker runs the suite in the `forks` pool, as `vitest run` does   | 2026-11 | in force       |
| A browser subscription started in an effect is released            | 2026-11 | in force       |
| Gate checks refuse a value they cannot judge                       | 2026-11 | in force       |
| The probe stops its server, and the group a killed probe left      | 2026-10 | in force       |
| docs:check reads the tree as a clean checkout does                 | 2026-10 | in force       |
| The gate's strict flags are read from the commands                 | 2026-10 | in force       |
| Gate tests pin the git defaults their flags override               | 2026-10 | in force       |
| The app sits at the git root                                       | 2026-10 | in force       |
| The type check is incremental per project                          | 2026-10 | in force       |
| Block-axis spill is measured with a font-size allowance            | 2026-10 | in force       |
| WebKit's report of a native select is not a CSP finding            | 2026-10 | in force       |
| Exported hooks live in folders that hold hooks                     | 2026-10 | in force       |
| Mocks reset before every test                                      | 2026-10 | in force       |
| The iterate chain: a config edit reruns all, ESLint sees the diff  | 2026-10 | in force       |
| Tailwind scans an allowlist: `@source` names the folders           | 2026-10 | in force       |
| Gate scripts cannot pass silently or race on ports                 | 2026-10 | in force       |
| vitest 5 and the Stryker runner                                    | 2026-10 | held           |
| `msw` stays 2.x                                                    | 2026-10 | held           |
| TypeScript 6.0.x, held below 6.1                                   | 2026-04 | held           |
| ESLint 10 and `settings.react.version`                             | 2026-07 | in force, held |
| Advisories close with capped override floors                       | 2026-10 | in force       |
| The gate is `verify`; `verify` is a superset of CI                 | 2026-07 | in force       |
| The gate chain has one readable home                               | 2026-10 | in force       |
| Guard audit: what each new guard watches                           | 2026-10 | in force       |
| zizmor audits the workflow files                                   | 2026-10 | in force       |
| Every GitHub Action is SHA-pinned; workflow tokens start read-only | 2026-10 | in force       |
| A test that passes only on retry fails the CI run                  | 2026-10 | in force       |
| Playwright `maxFailures: 10` on the gate run and in CI             | 2026-10 | in force       |
| axe-core scans the rendered pages inside the existing specs        | 2026-10 | in force       |
| Agent limits in a committed `.claude/settings.json`                | 2026-09 | in force       |
| Gate hygiene: fail-open shapes closed                              | 2026-08 | in force       |
| Cross-engine coverage is opt-in and scoped                         | 2026-08 | in force       |
| Complexity ratchet                                                 | 2026-08 | in force       |
| Mutation testing: weekly strength gate, outside `verify`           | 2026-08 | in force       |
| Content variance is measured in a browser, not asserted in jsdom   | 2026-08 | in force       |
| The 44px touch floor is a ratchet                                  | 2026-08 | in force       |
| `outline-hidden`, never `outline-none`                             | 2026-08 | in force       |
| Tailwind class hygiene                                             | 2026-08 | in force       |
| Magic strings → constants (Zustand keys + devtools labels)         | 2026-05 | in force       |
| Boundary validation via Zod safeFetch wrapper                      | 2026-05 | in force       |
| size-limit brotli budgets                                          | 2026-05 | in force       |
| REJECT list: explicit non-adoption                                 | 2026-05 | rejected       |
| MSW browser worker and its dev opt-out                             | 2026-04 | in force       |
| i18n init failure falls back to English-only                       | 2026-04 | in force       |
| Web Vitals chunk split is checked after the build                  | 2026-04 | in force       |
| `eslint-import-resolver-typescript` reads one solution `tsconfig`  | 2026-04 | in force       |
| Component pattern: arrow function plus `FunctionComponent`         | 2026-04 | in force       |
| Build stack: Tailwind v4, Vite 8 with Rolldown, `plugin-react` v6  | 2026-03 | in force       |
| No FSD; Zustand for client state, TanStack Query for server state  | 2026-03 | in force       |

## [2026-12] Unit tests run in node unless they live under `src/`

**Status:** in force. **Evidence:** `vitest.config.ts`, `scripts/vitest-environments.test.mjs`, `src/test/environment.test.ts`.

**Decision:** `vitest.config.ts` has two projects, `dom` (jsdom) and `node`, each inheriting the root with
`extends: true`; the split is by path, so no test file carries an environment pragma. `src/**` runs in jsdom;
`scripts/**`, `vite-plugins/**` and `e2e/support/**` run in node, and a new script test lands there with no edit. A
helper test under `e2e/support/` that needs a DOM says `// @vitest-environment jsdom` on its first line. Only the
`dom` project loads `src/test/setup.ts` (Testing Library, jest-dom, the MSW server); the root has no `setupFiles`, so
the file is named in `forceRerunTriggers` itself. The root has no `include` either: `extends: true` concatenates
array options, so a root list put every file in both projects (119 runs for 80 files); each project names its own,
and `scripts/mutation-scope.test.mjs` reads them from the projects. A project given `extends: false` does not
receive the Vite `define` of `__APP_VERSION__`, so that route fails the Footer test.

**Measured** (`vitest run --maxWorkers=2`, 82 files, load 5 to 6, two runs each): jsdom everywhere 29.0 s wall,
setup 9.1 s, environment 18.7 s (one run). Split with the setup in both projects 26.3 and 25.9 s wall, setup 10.0 and
9.8 s, environment 11.5 and 11.3 s. Setup in the `dom` project only 23.7 and 23.4 s wall, setup 4.5 and 4.4 s,
environment 11.5 s. `vitest run --changed` still picks a touched test in either project.

## [2026-12] Solo CI: one build job on a pull request, the push is the whole gate

**Status:** in force. The law is the CI bullet of `AGENTS.md` § the gate. **Evidence:** `.github/workflows/ci.yml`, `scripts/ci-workflow.test.mjs`.

**Context:** one person with agents on a Free plan. A pull request ran four jobs for 7 to 8 billed minutes (the last five
green runs, 2026-12-17) and, with Security, Gate integrity and the mutation job, 14 to 16 in all, to repeat what the
author's push had proven. The same numbers on a push: 46 s median at phase 0 (n=38, November), unchanged by this entry.

**Decision:** `ci.yml` runs on a pull request into the default branch and on nothing else. `build` (clean install from the
lock file, the production build, the bundle budget, gitleaks over the whole history) runs for every pull request that is not
Dependabot's; `verify` (the CI gate chain) runs for Dependabot's only, which never passes a push. From phase 1 the push
runs the whole gate on three engines with a worker cap on each browser stage. There is no release automation, Dependabot runs
monthly with two npm pull requests at most, and the scheduled scans stay. The ruleset requires the three checks in
`.github/ruleset.json`; a path-filtered job reports nothing on other pull requests, so it is never required.

**Consequences:**

- The two jobs read the pull request author with opposite operators, so exactly one of them runs, also when a
  person pushes onto a Dependabot branch. A skipped required job reports success, so no other job may carry a
  condition. `scripts/ci-workflow.test.mjs` pins both.
- At phase 0 (the template repository itself; a fork runs the whole gate) `build` is the only production build check: nothing else builds a pull request.
- The commit hook no longer runs the repo-wide oxlint, formatting and type pass (6.0 s warm, measured): the push runs them.
- The first `build` run on a real pull request sets the new billed-minute figure; the old one is 7 to 8 for `ci.yml` alone.
- The Playwright browser cache in `verify` is keyed on the installed `@playwright/test` manifest, not on the lock file
  that every Dependabot pull request changes. A pull request run saves it under its own `refs/pull/<n>/merge` scope,
  and no run on the default branch writes it, so it hits only on a re-run of the same pull request; a scheduled run
  on the default branch that installs the browsers and saves this key would be the smallest fix.
- Revisit when a defect the dropped jobs would have caught reaches the default branch.

## [2026-11] The harness and its tests live in gatelaw, and a sync copies them

**Status:** in force. **Evidence:** `.gatelaw.json`, `scripts/docs-check.mjs` (`checkGatelaw`) and its tests in gatelaw.

**Context:** every template carried its own copy of the gate scripts, 54 test files, the `.cursor/` templates and
commands and the shared block of `AGENTS.md`. The copies drifted: a fix made in one template had to be remembered in
the others.

**Decision:** gatelaw, a repository that is not a published package, holds the one copy. `gatelaw sync --to <repo>`
writes the listed files at the same paths, fills the block between the `shared-harness` markers of `AGENTS.md`,
removes the test files that moved out, and records each copy (sha256 and mode), the block and the removed tests in
`.gatelaw.json`. A test file moves whole when it reads nothing of this repository, stays when it reads only this
repository, and splits when it does both: gatelaw keeps the half that reads gatelaw's files under the same name, this
repository keeps the other as a `*.repo.test.mjs` file. Sync never writes or deletes those, nor `scripts/*.json` or
`fork-init*`. Of the 54 test files 16 stayed, 10 split, 25 moved and 3 are synced as copies: a test that
scans every file under `scripts/` guards the repository it runs in.

**How a hand edit is caught:** `docs:check` compares each listed file and the block with the manifest. It is red on a
changed file, a changed exec bit, a missing file, a manifest that records a `dirty` gatelaw tree and a missing
manifest; the remedy is to edit the file in gatelaw and run `gatelaw sync`. A fork (it has `.template-origin.json`)
detaches by deleting `.gatelaw.json`; `docs:check` then prints `gatelaw: detached (no .gatelaw.json)` on every run.
A doc may keep naming a test the manifest lists as moved.

**What gatelaw's CI guarantees:** a canary syncs the candidate into this repository, at the ref named in gatelaw's
`canary.json`, and runs `npm run verify:scaffold` there, so a change this repository's config cannot carry is red
before the sync pull request.

**What follows:** `scripts/gate-tiers.json` lists no `selfTests` and the synced scripts carry no code to leave a
harness test out of a push: every push runs the whole chain, as CI does.

## [2026-11] The process rules, the role column and the engines floor come from gatelaw

**Status:** in force. **Evidence:** `.gatelaw.json`, `scripts/docs-check.mjs` (the role column check), `scripts/check-engines-floor.mjs`, `scripts/bench-verify.repo.test.mjs`.

**Context:** the first sync left four process rules, the floor script and a push that could leave harness tests out as
this repository's own text. The other templates carried the same rules in four versions, and the kit's tests no
longer exist here, so the leave-out had no list and no test left to leave out.

**Decision:** `agent-pipeline.mdc`, `global.mdc`, `workflow.mdc` and `test-driven-development.mdc` are synced from
gatelaw and name no stack, path or library. What they drop stays where it is true: the routing list of the old
`global.mdc` is `READING_INDEX.md` § Rule routing, and the repository's runner, library and layout facts are
`VERIFICATION.md` § What the shared process rules leave to this repository. The command table of `AGENTS.md` tags each
command with a role of the tier law (`# [<role>]`) and `docs.roleColumn` in `scripts/gate-tiers.json` is `required`, so
a table with no tag is red in `docs:check`. The floor step of `verify` and `verify:scaffold` is
`scripts/check-engines-floor.mjs`; `scripts/check-node-floor.mjs` is a synced alias that nothing calls.

**Consequences:** the leave-out of harness tests is gone (code, `selfTests` key, the entry that described it, the
fork-init case that guarded its list). A change to a process rule is made in gatelaw, never here.

## [2026-11] The report lists the last pushes and a guard keeps the moments map whole

**Status:** in force. **Evidence:** `scripts/trace-report.mjs`, `scripts/docs-check.mjs` and their tests.

**Context:** the map from traced label to moment is kept by hand, and a label that no moment names is never judged,
whatever it costs. A push row had to be found among the rows by eye.

**Decision:** `trace:report` ends with the push ledger: the last 20 rows under the push moment's `expected` label,
each with its time, verdict, failed step, duration and head; a row from before a column shows `-` there. `docs:check`
fails when a label traced in `package.json` or a hook is on no moment's `expected` or `forbidden` list, and skips that
check when `gate-tiers.json` has no `moments`.

## [2026-11] A trace row names its commit and the red step

**Status:** in force. **Evidence:** `scripts/gate-trace.mjs`, `scripts/trace-report.mjs`, `scripts/docs-check.mjs` and their tests.

**Context:** a red push left a row with an exit code and nothing else: the step that failed and the commit that was
pushed had to be dug out of the terminal.

**Decision:** a row has two more columns, `head` (the full sha of HEAD when the run started, empty when git cannot
say) and `failedStep` (the label the runner writes to the file named by `GATE_TRACE_STEP_FILE`). `gate-trace.mjs`
gives each traced command a fresh temp folder for that file, reads it after the command exits and removes it; the
column is empty on a pass or when nothing was written, and the exit code is the command's own either way.
`trace:report` and `docs:check` read 8, 9 and 11 fields, so an old log still parses.

## [2026-11] The push runs its steps through one runner that names the red one

**Status:** in force. **Evidence:** `scripts/bench-verify.mjs`, `scripts/bench-verify.test.mjs`, `scripts/verify-push.mjs`, `scripts/audit-gate.test.mjs`.

**Context:** the push ran `npm run <target>`, an `&&` chain: it stops at the first red but never says which step that
was. A step list of its own (`bench:verify` had one) loses arguments such as `--range` and drifts from the gate.

**Decision:** `verify-push.mjs` expands its target into leaf steps (`expandSteps`) and runs them in order (`runSteps`),
output inherited. `npm run` hops and the tracer wrapper are followed, every argument is kept, a segment npm hands to
its shell (an env prefix, quotes) runs through `sh -c`, and a cycle, a missing script or a `pre`/`post` script throws,
so no step is dropped. One line names each step before it starts; the run ends with `✖ <target>: step <label> failed
(exit <code>) after <s> s; <k> later steps not run` or `✓ <target>: <n> steps passed in <s> s`. The exit code is the
failed step's own, 1 for a signal. `npm_*` variables are not set (no gate script reads one); `node_modules/.bin` leads
PATH. A push writes one trace row, `verify:push`: the rows of the wrapped scripts it used to nest are gone, and nothing
read them (`trace:report` skipped a nested row, the budget reads `verify:push`). A line that needs a person starts with
`ACT` (a budget drift, a stale audit allowance), so a push log names the action.

## [2026-11] A log keeps four coverage totals and a command's first and last lines

**Status:** in force. **Evidence:** `vitest.config.ts`, `scripts/check-vitest-gate-config.test.mjs`, `.cursor/templates/LANE.md`.

**Context:** the `text` coverage reporter printed a row per file into every coverage log and nothing read it
(`scripts/check-coverage.mjs` reads only the dropout lines). A lane that printed the tail of a log lost the line that
says what the run selected, and a command piped into `tail` hid its exit code.

**Decision:** the reporter is `text-summary`: the four totals, and a missed threshold is still named (`ERROR: Coverage
for lines (<n>%) does not meet global threshold (<n>%)`, exit 1). The per-file table is one flag away
(`--coverage.reporter=text`). A lane prints the exit code, the log's first line and its last 40 lines.

## [2026-11] A script reads a child's whole output and a full phase says its caches

**Status:** in force. **Evidence:** `scripts/child-output.mjs`, `scripts/child-output.test.mjs`, `scripts/output-limits.test.mjs`, `scripts/verify-push.test.mjs`.

**Context:** a sync child call (`spawnSync`, `execSync`, `execFileSync`) keeps stdout and stderr together up to
`maxBuffer`, 1 MiB by default; past it the child is killed (`ENOBUFS`, status null) and a check that reads only
`status` fails with no reason. Measured (Node 24.10.0, macOS): 600 KiB on stdout plus 600 KiB on stderr ends in
`ENOBUFS`, and with 64 MiB the same call ends in status 0. A script that echoes a captured output and then calls
`process.exit()` loses its tail on a pipe: 65,536 of 1,048,576 bytes arrive, while `process.exitCode` and a return
deliver all of them. `GATE_PHASE=full` was documented as "the full chain"; it runs every stage, but Prettier still reads `.prettiercache` (no workflow restores it, so CI starts without).

**Decision:** every capture in `scripts/*.mjs` passes `maxBuffer: OUTPUT_LIMIT_BYTES` (256 MiB, `scripts/child-output.mjs`);
`check-coverage` and `audit-gate` print one line naming the limit when `ENOBUFS` stops a child, and fail. A script that
echoes a child's output sets `process.exitCode` and returns. `scripts/output-limits.test.mjs` fails both a capture with
no limit and an echo followed by `process.exit(`. A full `GATE_PHASE` (`full` or `1`) prints one line: every stage runs, the Prettier cache still applies, and `rm -f .prettiercache && GATE_PHASE=full git push` skips nothing.

The push's `lint` runs ESLint uncached (no `--cache` in `package.json`): a cached run replays an old verdict of a
type-aware rule (typescript-eslint FAQ, "Can I use ESLint's `--cache` with typescript-eslint?": "it will only work
reliably for untyped rules -- and even then, not always", https://typescript-eslint.io/troubleshooting/faqs/eslint/).
Measured 2026-11-19, median of 3 runs per mode on the maintainer's Mac, one file changed: 3.8 s cached, 11.0 s
uncached. `fix`, the staged pass and `lint-changed` keep their cache.

## [2026-11] Mutation on the lines you changed is a local command

**Status:** in force. **Evidence:** `scripts/mutation-changed.mjs`, `scripts/mutation-changed.test.mjs`.

**Context:** test strength was measured once a week over the whole scope (about 12 minutes, 720 mutants) and by the
mutations a reviewer makes by hand. Coverage says a line runs under a test; nothing per change said a test would
catch a wrong line. A pull request job ran Stryker on the changed lines until 2026-12-17; in its last 16 runs it
mutated nothing (every one ended at "Nothing in the mutation scope changed"; one never started), so it cost a
runner start per pull request for no list.

**Decision:** `npm run test:mutation:changed` runs Stryker on the lines a change touched and lists every surviving or
uncovered mutant (`-- --pick` lists what would be mutated). No workflow runs it. The weekly `mutation.yml` and
`stryker.config.json` stay as they are.

**Consequences:**

- Stryker gets only the changed lines, in the scope of `stryker.config.json` (a `--mutate` on its command line would
  replace that list, so the script applies it), with no incremental file and no break threshold. A mutant counts only
  when it lies entirely inside a changed range, so a block-removal mutant larger than the edit is not tried.
- Above 20 files or 800 changed lines, or past 25 minutes, the command prints a notice and exits 0: the weekly run
  covers it.

## [2026-11] Stryker runs the suite in the `forks` pool, as `vitest run` does

**Status:** in force. **Evidence:** `scripts/mutation-scope.test.mjs`, `stryker.config.json`.

**Context:** no failure here; this is parity. Stryker's vitest runner defaults to the `threads` pool, a worker thread
per test file; `vitest run` defaults to `forks`, a process per file, and `vitest.config.ts` names no pool. An import
that cannot load in a second worker thread therefore passes the gate and fails the weekly job. template-next-seo went
red that way on 2026-11-09: a native addon, loaded through `next-intl/plugin`, loaded in the first worker thread and
failed in the next with "Module did not self-register", before Stryker mutated anything. Stryker 10.0.0 hid such a
failure (a test file that fails to load counted as no tests); 10.1.x, which runs here, reports it. This repo imports no
native addon today, so it is green; the same default would turn it red the day one arrives.

**Decision:** `stryker.config.json` sets `vitest.pool` to `forks` (an option new in 10.1.0), so both runners load a
file's imports the same way. `scripts/mutation-scope.test.mjs` fails when the pool Stryker names differs from the one
`vitest.config.ts` names (the vitest default, `forks`, when it names none).

**Consequences:** a failed Stryker run leaves `.stryker-tmp`, a full copy of the repository. In template-next-seo
`vitest run` collected that copy because its `include` is a wildcard; here every `include` pattern starts at the repo
root, and probe files under a stale sandbox were not collected, so no `exclude` was added. A second case in the same
test file fails when an `include` pattern starts with `**`, the form that would reach the copy.

## [2026-11] A browser subscription started in an effect is released

**Status:** in force. **Evidence:** `scripts/lint-guards.test.mjs`, `eslint.config.js`.

**Context:** types, unit tests and the other lint rules all pass on an effect that adds a listener, starts a timer,
an observer or a request and returns no cleanup. The leak shows only as work that keeps running after unmount.

**Decision:** every `no-leaked-*` rule of `eslint-plugin-react-web-api` (pinned exactly; listener, fetch,
IntersectionObserver, interval, ResizeObserver, timeout) is an error over the files the React rules cover. Named
rules, never a preset, so a new rule in a release cannot change the gate. The guard tests lint a leaking and a
released form for each rule and fail when one is dropped. A state value rebuilt from other values in an effect is
already reported by `react-hooks/set-state-in-effect` (a guard case pins it), so no second effect plugin was added.

**Limits:** a state copy of a prop with no effect (`useState(props.value)`) is reported by no rule; the guard file
records it as a known gap.

## [2026-11] Gate checks refuse a value they cannot judge

**Status:** in force.

**Decision:**

- `audit-gate` judges an advisory by its own rating; the package it was reached through stands in only when npm
  printed none, and an advisory reached through two packages is listed once, at its highest rating. A low advisory
  behind a high package is no longer red; a critical one behind a low package is.
- `docs:check` refuses a suite in `gate-tiers.json` whose `max` is not a positive integer or that lacks `dir`, `match`
  or `count`, reads `docs/` as a doc folder, and judges `file.ext:12:5` like `:12`.
- `check-version-holds` takes a URL or the path of an existing file as evidence, never a path with a line number.
- `gate:integrity` finds its base itself (`origin/master`, else `origin/main`) and exits 2 when neither exists; an
  explicit `--base` is used as given.
- A test pins `--no-renames` in the suppression read, and where a template has `.size-limit.json`, every entry must
  carry a byte `limit` and `brotli: true`.

**Why:** each gap let a gate pass, or fail, for the wrong reason. A comparison with an absent, NaN or string ceiling
is false both ways, so the suite was never judged. size-limit enforces an entry only when it has a limit. A renamed
file's added lines drop out of the `AM` diff filter unless rename detection is off. A hard-coded `origin/master` fails
where the default branch is `main`. An advisory took the rating of whatever package it came through.

**Evidence:** `scripts/audit-gate.test.mjs`, `scripts/docs-check.test.mjs`, `scripts/check-version-holds.test.mjs`, `scripts/check-gate-integrity.suppressions-3.test.mjs`, `scripts/size-limit-budgets.test.mjs`.

## [2026-10] The probe stops its server, and the group a killed probe left

**Status:** in force. **Evidence:** `scripts/server-group.test.mjs`, `scripts/probe.test.mjs`.

**Context:** the probe started `npm run dev|preview` with a bare `spawn` and `server.kill()` in a `finally`. It
took its port whether or not something already answered there (another checkout's server was measured); a signal
or a failed browser launch skipped the cleanup; `kill()` reached the npm wrapper only; and a probe killed with
SIGKILL or a power cut runs no cleanup, so its server kept the port.

**Decision:** `withServer` in `scripts/probe.mjs` spawns the server `detached` on the first free port with
`--strictPort` and stops the whole group (negative pid) on every way out: the body returning or failing, SIGINT,
SIGTERM, SIGHUP, process exit. `scripts/server-group.mjs` (framework-neutral) stops a group with SIGTERM, a
bounded wait, then SIGKILL, and records it in `.probe/server.json` (pid, port, spawn arguments, owner pid, `ps`
start time). The next run stops a recorded group only when the recorder is gone, the group exists, the process at
that pid started when recorded (1 s tolerance) and its command line carries every recorded argument as a whole
word; otherwise it leaves the group alone, with one line. Never by port or name. The wait is asynchronous: a
leader that is this process's child stays a zombie, which still answers signal 0, until the loop reaps it.

**Measured:** `ps -ww -o command=` of the npm wrapper reads `node <path>/npm run dev -- --port N`, then `npm`,
then `npm run dev --port N`, so arguments are compared, not text recorded at spawn.

**Limits:** one record per checkout, and a run that is ending removes it only when it holds its own group, so the
last probe to start owns it; a kill in the ~20 ms between the spawn and the record (two `ps` calls) leaves a group
nobody knows; a group that cannot be signalled keeps its record; the exit of the process cannot wait, so it sends
SIGTERM only and leaves the record while the group is alive, for the next run to settle; without `ps` a record is
never acted on.

## [2026-10] docs:check reads the tree as a clean checkout does

**Status:** in force.

**Decision:** a path in a doc resolves only to a file git lists (tracked, or new and not ignored) that is on disk,
or to a folder holding one; this file is judged the same way, so an evidence link that points nowhere is red. A
path that ends in a line number is red, a file at the root included: cite the symbol. This file also keeps its shape:
one index row per entry heading, at most 30 lines after a heading. A browser suite's measurement is printed on every
run, and no suite carries a hand-written count.

**Why:** the disk alone answers differently on a machine that kept an emptied folder or an ignored file than on a
clean checkout, so the same docs were green here and red in CI. A line number moves with every edit and nothing can
check it; a symbol can be searched. A cap and an index that only prose states are exceeded one entry at a time, and
a typed `_measured` count was already two behind.

**Evidence:** `scripts/docs-check.test.mjs`, `scripts/docs-check.mjs`.

## [2026-10] The gate's strict flags are read from the commands

**Status:** in force.

**Decision:** `docs:check` expands every gate script through its `npm run` steps and requires the flags that make
a tool strict. For the linters that is `--max-warnings 0` and `--deny-warnings`; a test runner runs once
(`vitest run`) and never watches. `--passWithNoTests` may appear only in the iterate chain, the check
`moments.iterate` names in `scripts/gate-tiers.json`.

**Why:** the chain view is derived from `package.json` and then compared with it, so a flag dropped from a script
is dropped from the view the same way and both equality checks stay green. A lint that tolerates warnings, a test
run that watches, or a "no tests found" pass is a gate that approves what it did not run.

**Evidence:** `scripts/docs-check.test.mjs`, `scripts/docs-check.mjs`.

## [2026-10] Gate tests pin the git defaults their flags override

**Status:** in force.

**Decision:** a fixture repository sets repository-local git config that is the opposite of what each git flag of
the gate overrides (`diff.renames`, `diff.noprefix`, `core.quotepath`, `color.diff`). That config beats the
developer's global one, and the gate's own git reads it too.

**Why:** a flag's test is red on removal only while git would otherwise do the other thing, and a developer's global
config can make git do that thing on one machine only. Measured on a scratch copy of the checker, one flag deleted at
a time, under a global config that agrees with the flags (`diff.renames=false`, `diff.noprefix=true`,
`core.quotepath=false`): deleting `--no-renames`, `--no-prefix` or the quotepath override left the suite green; with
the fixture defaults those deletions fail 2, 81 and 2 tests. Deleting `--no-color` fails 85 tests under the fixtures'
`color.diff=always` and no global config; without that default it fails none, because git does not colour a pipe.

**Evidence:** `scripts/check-gate-integrity.fixtures.mjs`.

## [2026-10] The app sits at the git root

**Status:** in force.

**Decision:** `scripts/check-hooks.mjs`, the first step of `verify:iter`, `verify` and `verify:scaffold` (the other
chains run those), refuses an app whose folder is not the git root, CI included, and says so in three lines.

**Why:** the gate scripts read git paths relative to the repository root (staged names, the hooks path,
`ref:path`). From a subfolder they match nothing and say nothing, and the hooks check itself resolved the hooks
folder against the folder it ran in, so an installed app there passed while git ran no hook. A refusal costs a
sentence in the fork checklist; support costs every script a rewrite and a test of its own.

**Evidence:** `scripts/check-hooks.test.mjs`.

## [2026-10] The type check is incremental per project

**Status:** in force. **Evidence:** `e2e/support/tsconfig-graph.test.ts`.

**Decision:** the type check covers three projects: the app, the Node scripts and configs, and the browser specs
(`tsconfig.e2e.json`: those specs, their support code and both Playwright configs, which no project checked
before). The unit tests sit in the app project beside the source they test (they import `describe` and the rest from
`vitest`, so they need no global types) and `vitest.config.ts` in the Node project; a project of its own for them
extended the app one and read every `src/` file a second time. Each project sets `incremental` and its own
`tsBuildInfoFile` in `.tsbuild/` (git-ignored; not under `node_modules`, which a clean install empties). The app and
Node projects also set `noUncheckedIndexedAccess` and `noImplicitOverride`; the browser project inherits them. The
test pins one state file per project, none under `node_modules`, every `tsconfig.*.json` of the root referenced,
every `e2e/` file, every unit test and the Vitest config inside some project.

**Measured** (TypeScript 6.0.3, one machine, the ratios matter): a plain `tsc -b` took 3.55 to 3.65 s on every
run, unchanged tree included. Now 3.7 to 3.9 s cold, 0.08 s unchanged, 0.9 s after touching one e2e file, 2.2 s
after touching one file under `src/` (app and vitest both read it; since the vitest project went, the app alone).
Dropping it took `tsc -b --force` from 4.1 and 4.8 s to 3.2 and 3.1 s (two runs each, load 8 to 12).

**Consequences:**

- A plain `tsc -b` does not see a dependency changed in `node_modules`: a changed type file in a dependency left
  it at exit 0 (fresh or old modification time) while `tsc -b --force` exited 2 with the real error. The push
  tiers run the forced check (`typecheck:force`); the iterate chain, the pre-commit hook and `build` keep the
  plain one, so after `npm ci` or a lockfile change an iterate run wants `npx tsc -b --force` once.
- The locale JSON joined the `include` of the app project. Before that, after a green run,
  deleting a used locale key gave exit 0 from a plain `tsc -b` and TS2345 from `tsc -b --force`; listed, the
  plain run fails too. Other inputs outside an include are seen only at the push.
- The forced run costs 4.0 s against 0.2 s for the plain one (one measurement); only the push tiers pay it.
- The first run after a clone, or after removing `.tsbuild/`, costs the cold time.

## [2026-10] Block-axis spill is measured with a font-size allowance

**Status:** in force. **Evidence:** `e2e/support/geometry.test.ts`, `e2e/support/measure.test.ts`.

**Decision:** `hasBlockOverflow` (`e2e/support/geometry.ts`) is the vertical twin of `hasContentOverflow`: an
element whose `scrollHeight` exceeds its `clientHeight`, with the same exemptions (`overflow-y: auto | scroll`, a
box that is exactly `inline`). Both geometry specs call it and report a `block-spill` line. `hidden` is not exempt,
because clipped content is lost content. Fields are skipped on both axes.

**Why not a flat pixel:** the first run, at one pixel, flagged the home heading at every width from 640 up
(`block-spill=42-40`, two lines `82-80`): Inter at 36px in the 40px line box has a content area taller than the
line box, and Chromium counts the overhang in `scrollHeight`. On a bare page, 36px text in a 36px line box reads
2px over in Chromium, 1px in Firefox, 0 in WebKit; a wrapped label in a one-line box reads 264px over in all
three. The tolerance is 1px plus a quarter of the element's font size (`LINE_BOX_OVERHANG_EM`): it clears every
heading in a tight line height and still flags a spill of a line or more.

**Consequences:**

- A spill of a few pixels on large text is invisible to this check; that is the price of not flagging every tight
  heading in every engine.
- Run physically: a fixed height on the home lead paragraph turned the route spec red at all five widths, and the
  same on the fixture's prose paragraph turned the content-stress spec red.

## [2026-10] WebKit's report of a native select is not a CSP finding

**Status:** in force. **Evidence:** `e2e/csp-select.spec.ts`, `e2e/support/csp-guard.test.ts`.

**Decision:** under the shipped policy WebKit reports every native `<select>` as one `style-src-attr` violation
(blocked inline, no source position, target the `<select>`) plus one generic console line, "Refused to apply a
stylesheet because its hash, its nonce, or 'unsafe-inline' ...". Chromium and Firefox report nothing for a select
(measured on a bare page in all three). The header's language switcher is a native select, so under
`CROSS_BROWSER=1` every route would fail the CSP guard in WebKit for a violation no template code causes.
`e2e/support/csp-guard.ts` decides per engine: in WebKit only, a `style-src-attr` event whose target is a `select`,
and that console line, are not findings. Every other violation fails in every engine, including an inline style on
a `div`, a `<style>` element and an inline script (probed).

**Consequences:**

- `e2e/csp-select.spec.ts` (a bare page with only a select, served with `buildCsp()`) is in the cross-browser
  geometry set, so WebKit collects it; it fails without the exclusion.
- Known blind spot: a `style` attribute written on a `<select>` itself reports identically in WebKit and is hidden
  with it. Chromium and Firefox are unaffected because the exclusion is WebKit-only.
- The spec is one `test(` against the suite ceiling: the next browser test folds into an existing case as a
  `test.step`, or the ceiling moves with a measurement.

## [2026-10] Exported hooks live in folders that hold hooks

**Status:** in force. **Evidence:** `scripts/lint-guards.test.mjs`, `scripts/eslint-hook-location.mjs`.

**Context:** a hook exported from `src/lib/` or the router reads as a utility, so the next author does not look
there and writes the same logic a second time.

**Decision:** the local rule `local/hook-location` reports an exported name that starts with `use` and an uppercase
letter or a digit (React's own test for a hook name) outside `src/hooks/`, a page folder, `src/components/` and a
store folder. It reads exports in every form (a declaration, a destructured binding, `export { a as useA }`, a
re-export, a default export) and never the file name. The homes are one list, `HOOK_HOMES` in `eslint.config.js`,
used as the `ignores` of the config block that switches the rule on, so ESLint resolves them from the config's
folder whatever directory lint starts in. Tests and `src/test/` are exempt.

**Limits:** an explicit `--config` that points at the config file from another folder makes that folder ESLint's
base path, and every `src/**` block then goes quiet, the zod import guard and the complexity ratchet included; no
flow of this repository does that. A hook in a new top-level folder is reported until the folder joins the list.

## [2026-10] Mocks reset before every test

**Status:** in force. **Evidence:** `src/test/mock-reset.test.ts`, `scripts/check-vitest-gate-config.test.mjs`.

**Decision:** `mockReset: true` in `vitest.config.ts`. Vitest keeps a mock's calls and implementation from one test
to the next by default; resetting before each test returns a mock to the implementation it was created with, so the
order of the tests in a file cannot decide a verdict. A mock therefore keeps only the implementation it was created
with: a return value or a spy is set inside the test or in a `beforeEach`, never once at module level.

**Consequences:** when the option went on, the whole suite stayed green, so no test relied on leaked mock state. The
hand-rolled resets already in some tests stay; removing them is a separate cleanup. A leak test runs one dirtying
case twice and fails whenever the reset is missing, whichever order the runner uses; the config test pins the value.

## [2026-10] The iterate chain: a config edit reruns all, ESLint sees the diff

**Status:** in force. **Evidence:** `scripts/vitest-force-rerun.test.mjs`, `scripts/css-fingerprint.test.mjs`,
`scripts/lint-config.test.mjs`, `scripts/lint-changed.test.mjs`, `scripts/iterate-chain.test.mjs`.

**Context:** `verify:iter` answered about something other than the change in five ways. (1) The runner's own
triggers (`**/package.json/**`, `**/{vitest,vite}.config.*/**`) never match a config file, and a `**` never crosses
a dot-directory: under `.worktrees/` not even `package.json` fired, and a dirty `vitest.config.ts` ran only the 2 of
77 test files that import it. (2) The Tailwind lint rules read the stylesheet themselves and ESLint's cache keys on
the linted file and the resolved config only, so after a stylesheet change a cached run replays the old verdicts
(`scripts/lint-config.test.mjs` shows it against ESLint with a stand-in rule). (3) oxlint has no types, so
type-aware findings appeared first at the commit hook. (4) A scratch script under tracked `.cursor/` was linted by
both linters. (5) `scripts/mutation-scope.test.mjs` reads `stryker.config.json` as text, so `--changed` never
selects it for an edit of that file alone.

**Decision:** (1) `forceRerunTriggers` are literal paths anchored at the repository root, glob syntax escaped
(`forceRerunTriggersFor` in `vitest.config.ts`); the vite config counts too, this one merges it. (2) `eslint.config.js`
puts a fingerprint of the stylesheet, the local files it imports and the installed version of each package it
imports (`scripts/css-fingerprint.mjs`) into `settings` for `**/*.tsx`; ESLint hashes `settings` into every cache
entry, so `fix` and the staged pass follow it with no second cache. (3) `scripts/lint-changed.mjs` lints what
differs from HEAD plus untracked files, with the `lint` flags and the cache of `fix`. (4) Both linters ignore `.cursor/`.
(5) The chain runs the scope test by name.

**Consequences:** a dirty `package.json` or vitest config costs the whole suite on purpose (26 to 34 s here, over the
15 s iterate budget); the new leg adds 1.5 to 3.5 s to a warm run and about 6.5 s to a first run on ten files
(`VERIFICATION.md` § Phases has the measured runs). Rejected: the stylesheet hash in the cache path, which a
sibling template measured as silently skipped when `.eslintcache` already exists as a file. Not covered: a patched
copy of a package with an unchanged version (the package's files are not hashed).

## [2026-10] Tailwind scans an allowlist: `@source` names the folders

**Status:** in force. **Evidence:** `scripts/tailwind-sources.test.mjs` pins the lines in `src/index.css`.

**Decision:** `@import 'tailwindcss' source(none)` turns automatic detection off, `@source '.'` scans the
stylesheet's own folder (`src`), and two `@source not` lines keep `*.test.*` and `*.spec.*` files and `src/test`
out. An allowlist, not a deny list: a deny list scans every folder added later until someone names it, an
allowlist scans nothing until someone does. Utility classes live only in `src`; `index.html` carries no
utility class, only plain class names.

**Why:** Tailwind emits a rule for every class-shaped string in every file it scans, and with automatic detection
that is every file under the project root, hidden folders and Markdown included (the test's control build ships a
class from `.cursor`, `.github`, `README.md`, `scripts`, `e2e` and a root config file). Measured on this template
with a build into a scratch folder: 19 stray utility classes (`list-item` from a script, `inline-block` from an
e2e helper, `p-2` from a unit test, `hover:text-primary` from a rules file, and 15 more); CSS 26,985 B before and
25,690 B after (-4.8%), brotli 5,135 B to 4,939 B. `src/mocks` leaked nothing, so it has no line.

**Consequences:**

- A new top-level folder that holds class names, or `index.html` the day it carries a utility class, needs its
  own `@source` line; until then its utilities silently do not ship. The test pins the other direction too: a file
  in a folder nobody listed must not ship.
- `src/pages/DevPlayground` is dev-only but stays scanned: the dev server needs its utilities.
- The test builds the real stylesheet with the build's own `@tailwindcss/vite` plugin over a throwaway project, so
  no package is added. It also fails when a plain path a line names no longer exists: a renamed `src/test` would
  otherwise stop being excluded with every fixture still green.
- The stylesheet is also the input of the ESLint cache fingerprint, so editing it re-lints every `.tsx` file once
  (see the iterate-chain entry).

## [2026-10] Gate scripts cannot pass silently or race on ports

**Status:** in force. **Evidence:** `scripts/is-entry-point.test.mjs`, `scripts/gate-trace.test.mjs`,
`scripts/docs-check.test.mjs`, `scripts/check-gate-env.test.mjs`, `scripts/quiet-ports.test.mjs`.

**Context:** (1) The entry check `import.meta.url === new URL('file://' + process.argv[1]).href`, in 16 scripts (two
more spelled it with `pathToFileURL`, which a symlink also defeats), is false through a symlink or for a path with
`#`, `%` or `?`: the script skips its check and exits 0, a pass that checked nothing. (2) `gate-trace` trimmed the
front of `git status --porcelain`, so the first line of an unstaged edit (` M path`) lost its space and the path
parse shifted by one character: a `.cursor/` file counted as code. (3) `docs:check` reported a helper named `fit` or
`xit` that the file declares itself as a focused or skipped test. (4) The preflight called a port busy on one look.
(5) Tests bound `listen(0)` ports from the OS's ephemeral range, where parallel tests meet each other's sockets.

**Decision:** (1) `scripts/is-entry-point.mjs` (real path, encoded) in every script that runs only when started;
`is-entry-point.test.mjs` fails a hand-written guard, and `check-gate-env.mjs` became importable (a `main()` behind
the guard) so its port check can be tested. (2) `gate-trace` trims only the end of the status text. (3) A Jest name
the file declares itself is its own helper; an imported or destructured one is still read, it may be the Jest
global. (4) A port is busy only when two looks 150 ms apart both find it busy (`isPortBusy`). (5) Tests that bind
sockets take ports from `scripts/quiet-ports.mjs`: 10000-19999, below both ephemeral ranges, one window per
checkout, one lane per test file.

**Consequences:** the preflight waits 150 ms longer on a port that really is busy. How often one look alone read a
free port as busy is not measured in this repository. A new test file that binds sockets adds a lane to
`quiet-ports.mjs`; its test refuses an overlap.

## [2026-10] vitest 5 and the Stryker runner

**Status:** held. The range, reason and lift live in `scripts/version-holds.json`; Dependabot
ignores `vitest` and `@vitest/coverage-v8` `>=5`.

**Context:** the weekly `mutation.yml` job (cold: fresh checkout, no incremental cache) went red
three weeks running. Under vitest 5 with `@stryker-mutator/vitest-runner` 10.0.0 the full gate
scored 9.59 against `thresholds.break: 40`; held at 4.1.11 on the same tree it scored 43.49. Unit
tests and coverage pass under both, so the fault is the runner pairing, not test coverage.

**Decision:** hold `vitest` and `@vitest/coverage-v8` at `>=4.1.11 <5` together.

**Lift:** a `@stryker-mutator/vitest-runner` release newer than 10.0.0 (published 2026-08-14) that
passes the one-file probe. Delete `reports/` and `.stryker-tmp/`, then run
`npx stryker run --mutate src/lib/api/safeFetch.ts` under vitest 5. It must score near its 4.1.11
baseline (88.24 against 5.88 on 5.0.3 when measured 2026-10-07), not near zero. Lift in the same
commit that drops the Dependabot ignore and the `version-holds.json` entries.

**Trap:** `stryker.config.json` sets `incremental: true`, so a local A/B that keeps
`reports/stryker-incremental.json` replays cached results and reports the same score for both
versions (an early run read 38.48 for both). CI never has that file, so always delete `reports/` and
`.stryker-tmp/` before comparing.

**Evidence:** https://github.com/Vadymk95/template-1/commit/e332981b4941ee4a851b57dc01a0af558d293881

## [2026-10] `msw` stays 2.x

**Status:** held (`scripts/version-holds.json`; Dependabot ignores `msw` `>=3`).

**Context:** `@vitest/mocker` (4.1.11 and 5.0.3) peers `msw ^2.4.9`, and its browser entry imports
`msw/core/http`, an export `msw` 3 removed. npm accepts `msw` 3 only through an override of the
mocker's peer, which would hide a real break in vitest browser mode.

**Decision:** stay on `msw` `^2.15.0` and add no override.

**Lift:** a vitest release whose `@vitest/mocker` peer admits `msw` 3. The migration then needs:
handlers imported from `msw/http`; `onUnhandledRequest` renamed `onUnhandledFrame`;
`public/mockServiceWorker.js` regenerated with `npx msw init public/ --no-save`; and the MSW server
paused in the two tests that probe real sockets (`scripts/run-on-free-port.test.mjs`,
`scripts/check-gate-env.test.mjs`), because `msw` 3 intercepts raw `net.connect` and reports every
port as taken.

**Evidence:** https://github.com/Vadymk95/template-1/pull/95

## [2026-04] TypeScript 6.0.x, held below 6.1

**Status:** held (`scripts/version-holds.json`; Dependabot ignores `typescript` `>=6.1`).

**Context:** `typescript-eslint` 8 peers `typescript >=4.8.4 <6.1.0`, so a bump to 6.1 or 7 fails
both `npm install` and `npm ci` with ERESOLVE and the whole tree stops resolving. TypeScript 6
deprecated `baseUrl`; it was removed from `tsconfig.json` and `tsconfig.app.json` because `paths`
works without it.

**Decision:** stay on `~6.0.x`.

**Lift:** a `typescript-eslint` release whose `typescript` peer admits the next minor or major.

**Evidence:** https://github.com/Vadymk95/template-1/commit/937333a

## [2026-07] ESLint 10 and `settings.react.version`

**Status:** in force; `eslint` and `@eslint/js` held to 10.x (`scripts/version-holds.json`;
Dependabot ignores `>=11`).

**Context:** `eslint-plugin-react` peers `eslint` up to `^9.7` and `eslint-plugin-jsx-a11y` up to
`^9`, so each gets a `package.json` `overrides` entry mapping its `eslint` peer to `$eslint`. The
9.x line reached end of life on 2026-08-06.

**Decision:** run ESLint 10 with those two overrides. Do not use `--legacy-peer-deps`: a blanket
flag is not a posture for a repo with a hardened `.npmrc`. Do not remove an override until the
plugin's own peer admits the installed `eslint`.

**Rule:** `settings.react.version` is a literal that matches the `react` major.minor in
`package.json`, never `'detect'`. `eslint-plugin-react` resolves `'detect'` through
`context.getFilename()`, which ESLint 10 removed, so every rule needing the version throws at load.
A trailing config object with no `files` key repeats the literal so no shared config can reintroduce
`'detect'`.

**Lift (the eslint hold):** the plugins (and `typescript-eslint`) declare an `eslint` peer that
includes 11 without the override.

**Evidence:** https://github.com/Vadymk95/template-1/commit/fb36cde

## [2026-10] Advisories close with capped override floors

**Status:** in force. Floors live in `package.json` `overrides`; exceptions in
`scripts/audit-allowlist.json`.

**Decision:**

- A high or critical advisory is closed by a root `overrides` floor with a major cap,
  `">=fixed <next-major"`. An uncapped floor ages into the next vulnerable range and becomes the
  reason the gate is red (`brace-expansion >=5.0.8` and `fast-uri >=3.1.4` both did).
- When a later advisory lands on a floored package, raise that floor in place (`brace-expansion`
  went `5.0.9` to `5.0.12` for three advisories); do not add a second line.
- An allowance in `audit-allowlist.json` (advisory id, reason, expiry) is the last resort. Read the
  advisory's fixed range directly instead of trusting `npm audit`'s `fixAvailable`: it proposed a
  semver-major downgrade of `eslint-plugin-react` for an advisory that a transitive override closed.
- Adding the override and removing the allowance are one commit: once the override lands the
  advisory disappears, the allowance goes stale, and a stale allowance fails the gate by design.

**Consequences:** `audit:gate` (a network-bound check) fails on any high or critical advisory, an expired
or stale allowance, and its own inability to complete; lowering `--audit-level` is not available.
`scripts/audit-gate.test.mjs` covers the fail-closed paths. The Stryker runner's dependency tree is
inside the gate. Open and below the threshold: two moderate `qs` advisories on the dev-only chain
`@stryker-mutator/core` 10.0.0 to `typed-rest-client` 2.3.1; they close with a Stryker release that
moves `typed-rest-client` to 3.1.1 or later. The one allowance, `GHSA-fc5q-39xc-vjpf` (picomatch,
high, taken 2026-11-18), was removed on 2026-11-19: GitHub withdrew the advisory on 2026-11-18
(`withdrawn_at` 15:38:56Z), npm stopped reporting it, and the stale check failed every push until the
entry went.

**Evidence:** https://github.com/Vadymk95/template-1/commit/07e5fff and
https://github.com/Vadymk95/template-1/commit/8b982b1

## [2026-07] The gate is `verify`; `verify` is a superset of CI

**Status:** in force. The tier law is `AGENTS.md` § Commands / the gate; the phase table is
`scripts/gate-tiers.json`.

**Context:** CI once listed its own steps. `npm audit` was absent from the local gate. So was
`verify:web-vitals-chunks`. And `size:check` ran in no pipeline at all, so a green local gate did not
predict a green CI.

**Decision:** every check lives in `package.json`, never only in a workflow file. `verify` holds the
offline checks. `verify:ci` is the only chain CI runs (for a Dependabot pull request), besides what CI
alone can do (install, a clean build, the secret scan, artifact upload). The network-bound checks stay out of
`verify` because they need the network. `.husky/pre-push` runs the phase-aware `verify:push`.

**Consequences:** `verify` is slower and can go red on a dependency bump rather than on your own
code; that is the cost of a gate that does not lie. If a check becomes intolerable it leaves BOTH
the script and CI, so the superset survives. `docs:check` (`ciSteps`) fails a PR-triggered workflow
step that bypasses the gate.

**Pre-commit is staged-scoped.** `lint-staged` restores a partially staged file's unstaged hunks after
fixing, so formatting drift can survive a commit; it is caught by the first stages of the push instead,
which run the same oxlint, formatting and type checks once per push, not once per commit. A hook that
commits for you is not adopted: it sweeps whatever else is dirty into the commit.

**Evidence:** https://github.com/Vadymk95/template-1/commit/fb36cde

## [2026-10] The gate chain has one readable home

**Status:** in force. **Evidence:** `scripts/docs-check.mjs` and its test, `scripts/gate-tiers.json`.

**Context:** the stage order was retold by hand in 32 places, unchecked: a comment dropped a stage.

**Decision:** `checks.<name>.chain` is derived from the script and `docs:check` fails on any difference
(deleting the view left pointers without a page). Elsewhere a file names a script and its purpose and points
at the view. A line outside it also fails when it names 3 or more distinct stages, or composes a script
whatever the count (a count of 3 never saw a pair): two of its parts (`a then b`, `x = a && b`) at most 2
words apart, or the script and one part (`x runs a`) at most 4, in one sentence. Names come from the repo
(multi-step scripts, their steps, `docs.stageWords`). The script is read by its own name, never by a word
filed under it, and must be strong; of two parts, one must be, unless `&&` or an arrow joins them. Strong: in
code or after `npm run`; spelled with a separator; a stage word no script or step spells (`eslint`, also a
step, stays ordinary until it is in code); adjacent names are one unit, strong when any is. Read: docs
(fences, tables, this file), workflow names and comments, `.husky/*` comments, `gate-tiers.json` prose.

**Consequences:** a false positive costs a reword, never an allowance; the windows and `RETELLING_MIN_STAGES`
move only on a measurement (places of the old tree caught, lines flagged on the rewritten tree):

| rule                                                 | caught of 32 | flagged |
| ---------------------------------------------------- | ------------ | ------- |
| 3+ stages (before)                                   | 24           | 0       |
| 2+ stages                                            | 31           | 37      |
| two stages and a connector (`&&`, `->`, `+`, `then`) | 16           | 0       |
| shipped                                              | 32           | 27      |

Of the 27, 16 state what a script is made of; 11 are ordinary (lists, prohibitions, history). Not caught: a
spread beyond the windows in words, lines or sentences, two bare words with no mark, script comments, code,
issue templates, app copy, a one-name statement in a `gate-tiers.json` description (read without its key), a
one-name alias statement in prose (a line saying one script is an alias of another).

## [2026-10] Guard audit: what each new guard watches

**Status:** in force. An audit sabotaged 73 guards and 53 caught the injected defect; these close
the holes that reproduced and sit on a path a fork or a real incident would hit.

- **CI step bypass (`docs:check` `ciSteps`).** Every `run:` step in a PR-triggered workflow,
  including each line of a `run: |` block, must appear in `gate-tiers.json` `ci.allowedRunSteps`, or
  it moves into `verify`. A multi-line step is the common way to hide one.
- **Ruleset context with no producer (`docs:check` `rulesetContexts`).** Each
  `required_status_checks` context in `.github/ruleset.json` must be produced by a workflow job
  (`name:` or id, plus matrix values). A context GitHub renders only at runtime prints one
  non-failing line. A renamed job otherwise leaves every PR Pending forever.
- **Total-JS budget (`.size-limit.json`).** A `dist/assets/*.js` total entry catches a dynamically
  imported chunk under an unbudgeted name; dropping the `import.meta.env.DEV` gate on MSW in
  `main.tsx` turns it red.
- **Tests that pin a wiring:** `scrollbar-gutter: stable` inside `e2e/layout-geometry.spec.ts`; the
  `App` error boundary in `src/App.test.tsx`; the `safeFetch` contract in
  `src/lib/api/safeFetch.test.ts`.
- **`no-empty`** is an ESLint error with `allowEmptyCatch: false`, so a `catch {}` fails lint.
- **Pre-commit `docs:check` trigger.** The condition (`DOCS_TRIGGER` in `scripts/docs-trigger.mjs`, which the
  commit hook and the iterate chain both run; an inline `grep -qE` in `.husky/pre-commit` before that) also
  matches `scripts/docs-check.*` and `package.json`, so a broken checker or a renamed npm script cannot
  commit clean.

**Evidence:** https://github.com/Vadymk95/template-1/commit/cb92490 and
https://github.com/Vadymk95/template-1/commit/ce22788

Superseded 2026-12-20: the iterate chain no longer runs `docs-trigger`; the commit hook is its only caller.

## [2026-10] zizmor audits the workflow files

**Status:** in force. The `zizmor` job in `security.yml` ("Workflow audit (zizmor)") runs on every
pull request, every push to the default branch and the weekly cron, and fails at Medium severity or
above.

**Decision:** one step, `zizmorcore/zizmor-action` (SHA-pinned like every action) with
`version: 1.30.1`, `inputs: .github/workflows` and `config: .github/zizmor.yml`. `version` is the
zizmor pin; Dependabot moves the action's SHA, and a newer zizmor is a deliberate edit of `version`.

**Why the remap:** the action audits online by default, and online zizmor grades a checkout that
leaves its token in `.git` (`artipacked`) one level lower than offline, so the Medium gate let it
through. `rules.artipacked.remap.severity: medium` in `.github/zizmor.yml` makes the job and the
local command (`uvx zizmor@1.30.1 .github/workflows`) give one verdict with no second offline pass.

**Consequences:** every checkout that never pushes sets `persist-credentials: false`. The only
exception is `adhoc-packages` for the `npm install -g npm@^11.14.0` steps in `ci.yml`, one rule and
one whole file with the reason written in `zizmor.yml`; there is no blanket ignore. The job's
context is in `required_status_checks` in `.github/ruleset.json` (`docs:check` verifies a job
produces it), so an unpinned action or a credential-persisting checkout cannot merge. The ruleset
file changes the live ruleset only when the owner re-posts it (README § "What your fork does not
inherit").

**Evidence:** https://github.com/Vadymk95/template-1/commit/dd6c487

## [2026-10] Every GitHub Action is SHA-pinned; workflow tokens start read-only

**Status:** in force; zizmor reports an unpinned action (see the previous entry).

**Decision:** every `uses:` in `.github/workflows/*.yml` is a full 40-hex commit SHA with the
version as a trailing comment (`uses: actions/checkout@<sha> # v7.0.1`). A new action is added
pinned the same way, never as `@vN`. `.github/dependabot.yml` keeps its `github-actions` ecosystem,
which updates a SHA and its version comment together. `ci.yml` and `security.yml` declare
`permissions: contents: read` at the workflow level and give each job its own write scopes, so a job
added later starts read-only.

**Why:** a floating `@vN` tag stays movable unless the publisher opted in to immutable releases (at
the time `actions/setup-node` had, `actions/checkout` had not), so exempting the official actions
protected nothing.

**Evidence:** https://github.com/Vadymk95/template-1/commit/717fce9

## [2026-10] A test that passes only on retry fails the CI run

**Status:** in force.

**Decision:** `failOnFlakyTests` is on whenever `CI` is set, in `playwright.config.ts` and
`playwright.dev.config.ts`. CI keeps `retries: 2`; local runs have none. By default a test that
fails then passes is reported as "1 flaky" and the run is green, so the flake is never fixed or
counted.

**Consequences:** a red caused by this is fixed, or quarantined with a date (`docs:check` tracks
quarantines). A retry count is never raised to make it pass.
`scripts/check-playwright-gate-config.test.mjs` pins both configs (retries and `failOnFlakyTests` on
in CI, both off on the desk run).

**Evidence:** https://github.com/Vadymk95/template-1/commit/dd6c487

## [2026-10] Playwright `maxFailures: 10` on the gate run and in CI

**Status:** in force.

**Decision:** `playwright.config.ts` caps `maxFailures` at 10 when `usePreview` is true (CI or
`PLAYWRIGHT_USE_PREVIEW=1`); `playwright.dev.config.ts` caps at 10 when `CI` is set; the desk run
against the dev server stays uncapped in both configs. Each config writes
to its own `outputDir` (`test-results/e2e`, `test-results/dev`) so `--last-failed` never reads the
other suite's record.

**Why:** in a product forked from this template, a red push ran up to 21 minutes against about 5 for
a green one, because every failing test waited out its own timeout. One measured break of a shared
invariant (630 tests, six workers): uncapped 7.5 min and 55 failures reported; capped at 10, 21 s;
capped at 5, 15 s with half the failing neighbours reported. 10 is the value that measurement
settled on.

**Evidence:** https://github.com/Vadymk95/template-1/commit/fd5c8ab

## [2026-10] axe-core scans the rendered pages inside the existing specs

**Status:** in force.

**Decision:** `e2e/support/a11y.ts` runs an axe-core scan (`@axe-core/playwright`) at the end of the
home, login and not-found specs, after each page's own heading is visible. A `serious` or `critical`
violation fails the spec and prints the rule id and selectors; `minor` and `moderate` stay advisory.
`target-size` (WCAG 2.2 SC 2.5.8) is switched on because axe ships it disabled. No `test()` was
added, so the browser suite did not grow.

**Why:** `eslint-plugin-jsx-a11y` reads JSX; it cannot see a missing accessible name, a contrast
failure or an undersized target that exists only in the rendered page. Proved in both directions: an
`<img>` without `alt` fails with `image-alt`, two 10 px buttons fail with `target-size`, and
removing the override makes the same buttons pass.

**Evidence:** https://github.com/Vadymk95/template-1/commit/dd6c487

## [2026-09] Agent limits in a committed `.claude/settings.json`

**Status:** in force. The rule text is `AGENTS.md` § Lanes.

**Decision:** `.claude/settings.json` is tracked. It denies, in every permission mode, reading
`.env` files other than the example, editing itself, force pushes, `--no-verify`, `git reset --hard`
and `git clean -f`, and it asks before edits of the gate files. Two public guides name a deny list
as the baseline of a professional agent setup; the earlier "wait until an agent is seen editing a
listed file" deferral was dropped.

**It is not a security boundary.** A Bash rule matches the command as written, so `sh -c`, a full
binary path or a `git -C` prefix walks past it, and Read/Edit denies cover the built-in file tools,
not a script that opens the file itself. `git push -f*`, `git push *+*` and `git commit -n*`
replaced space-anchored forms after a `+branch` refspec and a bundled `-fu` got through; `-uf` and a
trailing `-n` still do, and more wildcards would start catching commit messages. The boundary stays
the required CI check. Cursor and Codex do not read the file.

**Also decided that day:** one Dependabot group, `minor-and-patch`, carries every non-major update
(two groups both rewrote `package-lock.json` and conflicted), except the `size-limit` pair, which is
excluded from it and lives in its own `size-limit` group; a major opens its own PR.

**Evidence:** https://github.com/Vadymk95/template-1/commit/96e3abb

## [2026-08] Gate hygiene: fail-open shapes closed

**Status:** in force. Each shape is a gate that reported success while checking less than it
claimed.

- **Coverage dropout.** An unparseable file in the coverage scope makes vitest print
  `Failed to parse <file>. Excluding it from coverage.` and exit 0, so the percentage describes a
  smaller set. `scripts/check-coverage.mjs` wraps the run and refuses on that marker (a marker, not
  a file-count baseline: a baseline in a template records an empty scaffold).
- **A second list of the gate's steps drifts narrower.** `bench:verify` derives its steps from the
  `verify` script and throws on a segment it cannot parse, so a step cannot silently leave the
  benchmark.
- **`npx` without `--no-install`** in `ensure-playwright.mjs` fetches the newest Playwright and
  installs browsers for a version this repo does not pin.
- **A tool's temp directory belongs in every ignore list the gate reads.** `.stryker-tmp` is in
  `.gitignore`, `.prettierignore` and ESLint's global ignores; a crashed Stryker run left a sandbox
  copy that reddened the next push with errors from inside the copy.
- **A test budget is set by what the test does.** The `verify-push` CLI cases boot node, npm, node,
  so the describe block carries a 20 s budget with the measurement next to it. A quarantine (`skip`)
  was rejected: the cases prove the dispatcher's phase routing and exit-code passthrough, which a
  silent pass would hide.

**Evidence:** https://github.com/Vadymk95/template-1/commit/8a394b5,
https://github.com/Vadymk95/template-1/commit/15f3752 and
https://github.com/Vadymk95/template-1/commit/6d72451

## [2026-08] Cross-engine coverage is opt-in and scoped

**Status:** in force.

**Decision:** `CROSS_BROWSER=1` adds Firefox and WebKit projects, `testMatch`-scoped to the geometry
specs. Not in the default run: three engines on every spec triple the local e2e time, and a WebKit
font-metric difference in an unrelated spec would fail a push for a reason unconnected to the
change.

**Why it exists:** Firefox reports `clientWidth: 0` for an inline `<label>` (CSSOM defines an inline
non-replaced element's client box as zero) while Chromium reports a box, so every label read as
overflow in one engine only. The defect was in the rule, which now exempts exactly `display: inline`
and is tested in both directions.

**Consequences:** a `testMatch` that matches nothing collects zero tests and reports success, so
`scripts/check-cross-browser-selection.mjs` asks Playwright whether every configured project has
work and fails closed on a report it cannot read. The Firefox test browser runs with
`browser.tabs.remote.useCrossOriginOpenerPolicy` off: `vite preview` sends
`Cross-Origin-Opener-Policy: same-origin`, after which Firefox swaps processes on a test's first
navigation and Playwright intermittently loses it (12 of 210 Firefox tests failed with COOP on, 0 of
210 on master). The header stays sent, Chromium and WebKit enforce it, and the smoke spec asserts
it. WebKit also refuses a `Secure` cookie over plain `http://localhost`, which Chromium and Firefox accept
(measured in a fork, not re-verified here). The template sets no cookie, but a fork whose backend sets `Secure` in
development either serves the preview over https for the WebKit runs or strips `Secure` for WebKit on plain http
only.

**Evidence:** https://github.com/Vadymk95/template-1/commit/8a394b5

## [2026-08] Complexity ratchet

**Status:** in force. Rules and numbers: `eslint.config.js` (the block over `src/**/*.{ts,tsx}`);
summary in `AGENTS.md`.

**Decision:** five core rules gate production code only: `complexity` 10, `max-depth` 3,
`max-params` 4, `max-lines-per-function` 120, `max-lines` 200. The thresholds sit above the tree's
measured ceiling (complexity 9, depth 2, params 3, 89 lines per function, 142 per file on
2026-08-09), so the gate is clean on day one and fires only on drift.

**Consequences:** tests are exempt on purpose: a `describe` block is one function to these rules and
table-driven suites are long by design, and indexing the ratchet on test style killed this rule set
in a sibling repo. When a threshold fires, split the function; raising a number needs a fresh
measurement, recorded in the comment above the block. Probe:
`new ESLint({ overrideConfig: [{ rules: { complexity: ['warn', 0], ... } }] })`, take the max per
rule from the report messages.

**Evidence:** https://github.com/Vadymk95/template-1/commit/07e5fff

## [2026-08] Mutation testing: weekly strength gate, outside `verify`

**Status:** in force. The vitest pairing is held (first entry).

**Decision:** `npm run test:mutation` (StrykerJS with the vitest runner) measures whether the tests
would catch a wrong implementation, which coverage cannot. `thresholds.break: 40` in
`stryker.config.json` is a floor-of-record set from the first baseline (44.5% against a green
coverage gate): the weekly `mutation.yml` job fails only when strength regresses below it. Raise the
floor after a good run; never lower it to go green or fit a tool (Stryker 10 moved the same tree
from 44.43 to 41.95 and the floor stayed).

**Consequences:** not in `verify` or pre-push: a full run costs minutes and a per-push gate at that
price teaches `--no-verify`. Scope mirrors the coverage excludes. `.env*` stays out of the sandbox
copy through `ignorePatterns` (Stryker does not read `.gitignore`). Limits: the vitest runner
mutates what unit and RTL tests see, so a defect only Playwright would catch is invisible; and it
measures only the kill side, so an over-strict test that rejects a legitimate implementation stays
with review (see the near-miss tests in `control-targets.test.ts`). `jsdom` 30 requires Node
`^24.15.0` on the 24 line; a machine on an older 24.x fails `engine-strict` at install, which is the
intended signal.

**Evidence:** https://github.com/Vadymk95/template-1/commit/07e5fff and
https://github.com/Vadymk95/template-1/commit/bde48c9

## [2026-08] Content variance is measured in a browser, not asserted in jsdom

**Status:** in force. The rule: `AGENTS.md` § Critical rules › Content variance.

**Decision:** every content-bearing primitive is rendered once per content state on the dev-only
route `/dev/ui/content-stress` and measured by Playwright at 390 / 640 / 768 / 1024 / 1440. The
invariants are pure predicates in `e2e/support/geometry.ts`, shared by that spec and by
`e2e/layout-geometry.spec.ts` (which measures assembled pages): two consumers, one definition. jsdom
has no layout, so a unit test can pin a class string and nothing more; the first run found 172 px of
overflow from an unbroken 40-character token and 28 px of document scroll from the header on every
route at 390.

**Consequences:**

- The fixture is dev-only, so it is unreachable from the `vite preview` run inside `verify`; it runs
  in `verify:full`, which the push runs from phase 1. `playwright.config.ts` MUST keep `dev/**`
  in `testIgnore`, or the production project collects the dev spec, the route 404s and the coverage
  becomes an illusion that still passes.
- Counts are derived: the fixture publishes `data-stress-total` and `data-stress-components` and the
  spec compares what it found, never a literal `toHaveCount(32)`.
- States are `minimal` (one character, not empty) / `typical` / `long` / `unbroken` for text and
  `none` / `one` / `many` for collections. `unbroken` is the load-bearing one: a long sentence wraps
  on its spaces and hides a missing wrap guard. No RTL state, because no RTL locale ships here.

**Evidence:** https://github.com/Vadymk95/template-1/commit/8a394b5

## [2026-08] The 44px touch floor is a ratchet

**Status:** in force. Guard: `e2e/support/control-targets.ts` with `control-targets.test.ts`.

**Decision:** exactly two rendered sizes sit below the floor across every route and state: 40
(`Button`, from `h-10` and `size-10`) and 36 (`Input`, from `h-9`), both shadcn's default scale. The
guard accepts those two exact sizes with a stated reason and exit condition; every other size below
44 fails. Raising the kit to 44 would change the visual scale of every app scaffolded from here,
which is the consuming app's design call.

**Consequences:** keying on exact size is what keeps it a ratchet (a 38 px control matches nothing).
An acceptance list fails by wrongly accepting, which sabotage never shows, so the test is
near-misses: 37/38/39/41/42 refused, and an icon-only control refused at an accepted height but a
narrow width.

**Evidence:** https://github.com/Vadymk95/template-1/commit/8a394b5

## [2026-08] `outline-hidden`, never `outline-none`

**Status:** in force.

**Decision:** use `outline-hidden`. Compiled from the installed Tailwind: `.outline-hidden` emits
`outline-style: none` plus
`@media (forced-colors: active) { outline: 2px solid transparent; outline-offset: 2px }`;
`.outline-none` emits only the first. Every focusable control here pairs the reset with a `ring-*`
(a `box-shadow`), and forced-colors suppresses box-shadows, so with `outline-none` a Windows
high-contrast user has no focus indicator (WCAG 2.4.7).

**Consequences:** pinned three ways, because no single one is enough: class-string tests
(`focus-indicator.test.tsx`, `SkipLink.test.tsx`), the browser test that emulates the mode
(`e2e/forced-colors.spec.ts`), and `better-tailwindcss/no-deprecated-classes`. On every Tailwind
minor bump read the release notes for renamed utilities; the build emits no warning and only the
lint rule catches a rename that is already known.

**Evidence:** https://github.com/Vadymk95/template-1/commit/8a394b5

## [2026-08] Tailwind class hygiene

**Status:** in force.

**Decision:** `better-tailwindcss` rules `no-deprecated-classes` and `enforce-canonical-classes` are
enabled (2 genuine findings and 0 on adoption). `no-unknown-classes` is NOT enabled, despite scoring
zero: in a template its failure mode is a false positive on the first hand-written CSS class a
consumer adds, and this repo applies `i18n-loading` imperatively, outside any `className` the rule
can see. Zero findings today is not evidence it is safe for whatever gets scaffolded from here.

**Evidence:** https://github.com/Vadymk95/template-1/commit/8a394b5

## [2026-05] Magic strings → constants (Zustand keys + devtools labels)

**Status:** in force. Rule: `.cursor/rules/constants.mdc`.

**Decision:** extract a magic string used in 2+ places, or carrying an external contract, to a named
constant. Single-use strings stay inline (logger source tags, one-off event names, test selectors,
self-documenting `aria-label`s, i18n keys, constants that already live in their module's
`constants.ts`).

**Pattern:** `as const` objects, not `enum` (no runtime cost, tree-shakeable, structural typing,
`const enum` is known-broken in bundlers); type via `typeof OBJ[keyof typeof OBJ]`.
`src/store/keys.ts` holds `STORAGE_KEYS` (persisted keys are an external contract: renaming breaks
stored user data), `DEVTOOLS_NAMES` and per-store action constants such as `USER_STORE_ACTIONS`.
Keep per-store action objects separate; do not roll them into one mega-object.

**TanStack Query keys are deliberately not centralized.** `greetingKeys` / `exampleKeys` stay
colocated with their `queryOptions()` factories in `src/lib/api/<domain>.queries.ts`: one file owns
one feature's cache surface, deleting a feature deletes its keys, and there is no central import
hotspot (TkDodo, "Effective React Query Keys"). A central `queryKeys.ts` would be a regression here.

**Evidence:** https://github.com/Vadymk95/template-1/commit/43a08eb

## [2026-05] Boundary validation via Zod safeFetch wrapper

**Status:** in force. Reference example: `src/lib/api/greeting.queries.ts`; pattern is opt-in for
forks (copy and extend per endpoint).

**Decision:** validate API responses at the boundary with Zod through `src/lib/api/safeFetch.ts`:
`safeFetchQueryFn(url, schema)` for TanStack Query, `safeFetch(url, schema)` for direct calls,
`Schema.safeParse(JSON.parse(raw))` for localStorage and sessionStorage reads. It catches backend
shape drift at receive time instead of as "undefined, NaN, blank UI" in render, and `z.infer` gives
the types for free.

**Consequences:** no bundle cost (Zod is already a dependency for forms) and about 50 to 200
microseconds per parse. Schemas duplicate backend types, which is acceptable at solo or small-team
scale; at multi-team scale consider codegen (openapi-zod-client, @ts-rest). Skip it for tRPC or
GraphQL with codegen, throwaway prototypes and high-frequency polling. `safeFetchQueryFn` re-throws
`AbortError` unchanged so TanStack Query treats it as cancellation; `src/lib/devGuards.ts`
`installDevGuards()` prevents leaked `AbortError` unhandled rejections in dev. A 4xx throws an
`ApiError` carrying the status so the default retry skips it. Covered by
`src/lib/api/safeFetch.test.ts`.

**Evidence:** https://github.com/Vadymk95/template-1/commit/98abf4b

## [2026-05] size-limit brotli budgets

**Status:** in force. The numbers live in `.size-limit.json`; `npm run size:check` runs inside
`verify`.

**Decision:** `size-limit` with `@size-limit/file` budgets each vendor chunk (`react-vendor`,
`i18n-vendor`, `state-vendor`, `ui-vendor`, `schema-vendor`), the `index` entry and the total JS, all brotli. Budgets
sit at the measured size plus roughly 10 to 20% headroom, in a standalone `.size-limit.json` rather
than a `package.json` key, to keep budget changes out of dependency-bump diffs.
`scripts/check-web-vitals-chunks.mjs` asserts chunk composition and `size-limit` asserts size; the
axes do not overlap. `vite-plugin-bundlesize` was rejected as a second, single-vendor gate.

**Consequences:** a budget moves once, with the cause named, never to fit drift: the `index` budget
went 25 to 27 KB after `zod` 4.5 to 4.6 alone grew the entry chunk by about 1.5 KB (bisected by
pinning each updated package back). Zod then moved into its own `schema-vendor` chunk (20.03 kB measured, budget
23 KB) and the `index` budget dropped to app code alone (6.86 kB measured, budget 8 KB), so a zod bump moves the
`schema-vendor` budget and an app change moves the `index` one; `scripts/size-limit-budgets.test.mjs` fails a chunk
group that has no budget. The total entry exists because six named chunks let a dynamically imported chunk under
another name ship unseen. Recalibrate if a fork hits repeated false positives from legitimate feature work.

**Evidence:** https://github.com/Vadymk95/template-1/commit/c016070

## [2026-05] REJECT list: explicit non-adoption

**Status:** rejected. Listed so agents and forks do not re-litigate; revisit only on the stated
condition.

| Item                                  | Why not                                                                                                                                                                            | Revisit only if                                                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| React Compiler                        | Reverses the Oxc-without-Babel choice (build-speed regression: Vite's own Vite 8 post warns Babel erases most Oxc gains) and open silent-bailout bugs facebook/react#35105, #35644 | Both bugs close, a named >100K-MAU Vite app publishes a "ruled out" retro and the Vite team blesses the path     |
| Lighthouse CI                         | Enterprise SPA with no PWA contract: CI cost without proportional signal (the PWA sibling template ships it)                                                                       | A fork has a perf SLA and asks for the gate (lift the PWA template's `lighthouserc`)                             |
| React Doctor as a lint-staged PR gate | Project-level scan, not a staged-file linter; Windows path issues (typicode/husky#1462)                                                                                            | React Doctor 1.0 ships and a fork shows a bug it would have caught (then ad hoc or a PR comment, never blocking) |
| memlab                                | No published GitHub releases, none of the leaderboard flagship repos run it in CI                                                                                                  | v2.0 ships with formal releases and a named app publishes a CI case study                                        |
| why-did-you-render                    | Template stays minimal; consumer choice (incompatible with React Compiler, which is not shipped here)                                                                              | Never needed; a fork may add it                                                                                  |
| Zstd compression plugin               | Safari Zstd landed only in 26.3, global support is far from universal, Brotli stays mandatory and `vite-plugin-compression` already emits it                                       | caniuse global Zstd passes 80% and the CDN negotiates encoding automatically                                     |
| `vite-plugin-bundlesize`              | `size-limit` already adopted; a second single-vendor size gate                                                                                                                     | `size-limit` is deprecated or unmaintained                                                                       |

**Evidence:** https://github.com/Vadymk95/template-1/commit/c016070

## [2026-04] MSW browser worker and its dev opt-out

**Status:** in force.

**Decision:** dev-only MSW uses `setupWorker` in `src/mocks/browser.ts`, with handlers shared with
Vitest (`test/handlers`). `main.tsx` starts the worker when `import.meta.env.DEV` and
`VITE_ENABLE_MSW !== 'false'` (default on in dev). This keeps worker setup out of the root file,
reuses one handler list for Node and browser, and lets mocks be turned off without removing code.
The `import.meta.env.DEV` guard and the dynamic import must stay: dropping them ships the MSW chunk
to production (the total-JS budget turns red). Playwright blocks service workers in both configs
(`serviceWorkers: 'block'`, pinned by `e2e/support/playwright-config.test.ts`) because `page.route` cannot see a
request a worker answers. Playwright starts the dev server with `VITE_ENABLE_MSW=false` (pinned by the same test),
because the worker cannot start under that block and `main.tsx` would log a failed start on every page; a dev server
you started yourself and Playwright reuses (`reuseExistingServer`) still runs MSW and logs the failed start.

**Evidence:** https://github.com/Vadymk95/template-1/commit/b6be82f

## [2026-04] i18n init failure falls back to English-only

**Status:** in force.

**Decision:** if `i18nInitPromise` rejects, `main.tsx` removes `html.i18n-loading`, logs through
`logger.error('[i18n] ...')` and renders `I18nInitErrorFallback` in fixed English (`t()` is
unavailable on this branch). Before this, a locale JSON failure left the app on an empty tree
forever.

**Evidence:** https://github.com/Vadymk95/template-1/commit/01bb446

## [2026-04] Web Vitals chunk split is checked after the build

**Status:** in force. Guard: `scripts/check-web-vitals-chunks.mjs`, run inside `verify`.

**Decision:** after a build, `dist/assets` must contain only `subscribeStandard` and the standard
`web-vitals` chunk by default; `npm run verify:web-vitals-chunks:full` also builds the attribution
variant and asserts it. Branching on `env` from `@/env` pulled both dynamic imports into the graph;
only `import.meta.env.VITE_WEB_VITALS_ATTRIBUTION` allows dead-code elimination.

**Evidence:** https://github.com/Vadymk95/template-1/commit/01bb446

## [2026-04] `eslint-import-resolver-typescript` reads one solution `tsconfig`

**Status:** in force.

**Decision:** `createTypeScriptImportResolver` is given the solution `tsconfig.json` only (the file with
`references`), not an array of `tsconfig.*.json`, as an absolute path built from the config folder
(`path.join(import.meta.dirname, 'tsconfig.json')`): a relative path is read from the directory lint starts in, and
from any other folder every `@/` import is reported unresolved (`scripts/eslint-resolver.test.mjs`). The resolver
warns on multiple `project` entries; with one file it sets `references: 'auto'` and follows `tsconfig.app`,
`tsconfig.node` and `tsconfig.e2e` like `tsc -b`.

**Evidence:** https://github.com/Vadymk95/template-1/commit/2838737

## [2026-04] Component pattern: arrow function plus `FunctionComponent`

**Status:** in force; ESLint enforces it.

**Decision:** components are `const X: FunctionComponent<Props> = () => {}`, never `FC` and never
function declarations. `FC` is an alias, so `FunctionComponent` makes the type relationship
explicit, and arrows match the hooks and utilities style. `no-restricted-imports` bans `FC` and
`func-style: expression` bans declarations; `src/components/ui/` (shadcn-generated) is the
exception.

**Evidence:** https://github.com/Vadymk95/template-1/commit/937333a

## [2026-03] Build stack: Tailwind v4, Vite 8 with Rolldown, `plugin-react` v6

**Status:** in force.

**Decision:**

- **Tailwind v4:** config lives in `src/index.css` (`@theme inline`), through the Vite-native
  `@tailwindcss/vite` plugin with no PostCSS dependency. The `container` utility has no JS
  `center`/`padding` option, so apply utilities directly; `tw-animate-css` (a CSS import) replaces
  `tailwindcss-animate`.
- **Vite 8:** the official `vite@^8` package, which ships Rolldown; no `rolldown-vite` alias or
  `overrides`. Vendor chunks use `build.rolldownOptions.output.codeSplitting.groups`; the
  `state-vendor` group includes `zustand`, `@tanstack/react-query` and `@tanstack/query-core` (the
  analyzer showed `query-core` splitting out when only `react-query` matched).
- **`@vitejs/plugin-react` v6:** Oxc-based refresh, Babel not required. React Compiler would need
  `reactCompilerPreset` plus `@rolldown/plugin-babel`; see the REJECT list.

**Evidence:** https://github.com/Vadymk95/template-1/commit/4299fce

## [2026-03] No FSD; Zustand for client state, TanStack Query for server state

**Status:** in force.

**Decision:** a plain folder structure (`components/`, `hooks/`, `store/`, `lib/`, `pages/`), not
FSD layers: FSD adds onboarding friction to a template meant to be cloned, and a consumer can layer
it on. State has a hard boundary: no Zustand for server data and no TanStack Query for pure UI
state. Mixing them causes cache inconsistency and double-refetch bugs; Zustand with devtools gives
observable client state, and TanStack Query owns the whole async lifecycle (loading, error, stale,
refetch).

**Evidence:** https://github.com/Vadymk95/template-1/commit/4299fce
