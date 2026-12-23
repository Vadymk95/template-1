# react-enterprise-foundation - agent guide

A React 19 + Vite 8 + TypeScript 6 single-page app: routing, TanStack Query, i18next, Tailwind v4, Vitest and Playwright. Exact versions live in `package.json`.

This file is the only rule file. `CLAUDE.md` points here. Code is ground truth: a line here that disagrees with the code is stale, so follow the code and fix the line in the same change. Name a path or a symbol, never a line number.

## Commands

`npm run verify` is the one check: the pre-push hook and CI both run it (the scripts it chains are in `package.json`). `npm run audit` is not part of it: CI runs it as its own step, and the push hook audits the packages that ship.

- Lint one path: `npx --no-install eslint <path>`. Run a script from another folder: `npm --prefix <dir> run <script>`.
- `npm run test:e2e` runs Chromium against `vite preview` of the last build, so `npm run build` comes first. `npm run size` needs a build too.
- Install scripts are off (`.npmrc`), so husky does not install itself: `npm run prepare` once after cloning, or a push runs no gate. `npm run hooks:check` fails when git would skip the hooks.

## Layout and import rules

`src/app` (shell, router) imports `src/pages`, which import `src/shared`; never the other way, and a page does not import another page (`@/pages/X` or `./XPage`). ESLint fails each of these.

- A page or component is one file and its test sits beside it. A folder appears when a page gets a second product file. No `index.ts` that only re-exports.
- `@/` alias only, never `../../`.
- Every user-visible string goes through `t()`. Colours come from the tokens in `src/index.css`, never a hex value. No magic strings or numbers: name them.
- Reuse first: search for an existing function, component or constant before making one, and match the file beside it.
- Components have explicit props and an explicit return type; callback props use property style. ESLint enforces both.

## Product before scaffolding

- Order: one user path deployed, path tests (typed, saved, same figure after a reload), unit tests of rules (money, dates, access, statuses), polish. No test of wording, look or markup.
- A gate, script, CI job or command needs two real failures of its class and no ready-made tool.
- Danger zones (the recorded failures below) and a new architecture first get a `PLAN.md` (2-7 slices under about 400 changed lines) in `.cursor/<feature-slug>/`, approved by review of the pull request that adds it. Other work opens its pull request with its acceptance criteria.

## What gets a test first

Write the failing test before the code for a rule that moves money, dates, access or a status, for a save or submit path, and for a parser of a server answer (on a recorded real answer). Nothing else needs a test by default: not wording, look, markup or width. One home per rule: the lowest level that can see it fail.

- One test, then its implementation, then repeat; never all tests and then all code. Test behaviour through the public interface, so tests survive refactors.
- A fix whose only residual is a lint finding has no behaviour to assert: the red is the lint run on the unfixed copy (the rule name in the output). For any other fix the regression test is written first and must fail without the fix.
- Edge cases: the one or two this change can break, out of error, empty, boundary, async transition, entity switch (A to B) and network failure; never the whole list.
- A page gets a path test (typed, saved, the same figure after a reload), not a test per component, hook or state.
- A flake is fixed by waiting for the state it means (`findBy*`, `waitFor`), never by a sleep, a retry, a raised timeout or a quarantine.
- Mocks reset before every test (`mockReset` in `vitest.config.ts`): set a return value inside the test or a `beforeEach`, never once at module level.

## When a new file is made

Pure computation that decides money, dates, access or a status is a utility with its own test. Everything else stays in the file that uses it until a second user appears. Logic leaves a component for a second user or for a rule that earns its own test, never for a line count. A file over 500 lines is a stop; so are `complexity` over 10, nesting over 3 and more than 4 parameters (ESLint).

## When documents change

- This file changes when a folder or a command changes, and when a failure repeats (see Recorded failures).
- `.cursor/brain/DECISIONS.md` gets an entry only when the next reader would otherwise undo the choice: at most 30 lines, with a link to the evidence. A superseded entry is deleted, not archived.
- The usual case is no document change.
- Add a rule here when an agent or a person makes the same mistake twice: one line tied to the failure. Keep this file at 170 lines or fewer.

## Samples to copy

- A form: `src/pages/ProfilePage.tsx` (load, edit, save, server refusal; a refetch never overwrites what the user typed, a refusal keeps it and shows the server's message). The login form is the smaller case. The zod messages in the samples are English: map them to `t()` keys with the second language.
- A request with a schema and an unknown status: `src/shared/api/profile.ts`, on `request(path, schema, init)` in `src/shared/api/client.ts`. Types come from the schema with `z.infer`, never written twice. A status the app does not know becomes `unknown` instead of failing the whole answer. With a finished server contract the types come from its OpenAPI file.
- A guarded route: `src/app/router.tsx`.
- Sign-out also clears the query cache, or the next user sees the previous profile.
- `VITE_API_URL`: development falls back to `http://localhost:3001/api`, a production build to `/api`. The CSP in `vite-plugins/security-headers.ts` follows the same rule.

## Recorded failures of this stack

- **Tailwind v4 has no `tailwind.config.ts`.** The theme is in `src/index.css`, dark mode is `@custom-variant dark`. Class detection is an allowlist: a new top-level folder with class names needs its own `@source` line, or its classes ship no CSS (`scripts/tailwind-sources.test.mjs` pins them). Use `tw-animate-css`, never `tailwindcss-animate`.
- **The CSP has no `unsafe-eval`, so zod runs jitless.** Take `z` from `@/shared/lib/zod`, never from `zod` (ESLint fails it). Never add `'unsafe-eval'` or `'unsafe-inline'`.
- **i18n init race.** `main.tsx` renders nothing until i18next resolves, and shows an English-only fallback if it fails. No `t()` outside the provider, and no async provider between it and the router without updating that gate.
- **A lazy page outside the one `Suspense` in `App.tsx`** is an uncaught boundary and a blank screen.
- **Route focus.** After navigation `useRouteFocus` moves focus to the `main` element, which has `tabIndex={-1}`. Keep the pair.
- **`outline-hidden`, never `outline-none`.** Only `outline-hidden` still draws an outline under `forced-colors: active`.
- **Vite 8 builds with Rolldown.** Use `build.rolldownOptions` and `output.codeSplitting.groups`, not `rollupOptions` or `manualChunks`. Try a new plugin with `npm run build`.
- **ESLint flat config only.** No `.eslintrc.*`. `settings.react.version` is a literal that matches the React major.minor, never `'detect'` (it throws under ESLint 10).
- **Advisories**: refresh the lock inside the declared range first (`npm update <package>`). An override only when no fixed version fits the range of the package that asks for it, and then keyed to that package (`"parent": { "child": ">=fixed <next-major" }`), never a floor for the whole tree.

## Held packages

`msw` 2.x, `typescript` `~6.0`, `eslint` and `@eslint/js` 10.x, `@types/node` 24.x, and the pairs `vitest` with `@vitest/*` and `size-limit` with `@size-limit/*`. Each is held in `.github/dependabot.yml` (an `ignore`, or `groups` for the pairs): lift it in the same commit that its reason goes away. Keep the `$eslint` overrides, never `--legacy-peer-deps`. The reasons are in `.cursor/brain/DECISIONS.md`.

## Bans for agents

- Read `.env` files, except the example.
- Force push (a `+branch` refspec too), `--no-verify` or `-n` on a commit, `--no-verify` on a push, `git reset --hard`, `git clean -f`.
- Edit the file that holds the agent-side limits (`.claude/settings.json`), or edit a gate file without asking first. Gate files: the `package.json` scripts and `overrides`, `.husky/`, `.github/workflows/`, `.github/ruleset.json`, `.npmrc`, and the ESLint, Vitest, Playwright, TypeScript, size-limit and commitlint configs.
- Never run the `--min-release-age=0` install; the operator does.
- Never downgrade a rule or sprinkle `eslint-disable`: fix the cause. A directive that must stay names its rule and carries its reason (`-- why`). A rule wrong for a class of files gets a documented file-scoped override in `eslint.config.js`.
- Weakening the verify gate or a lint severity to get green, or a Node engine bump (`engines.node`): ask before touching.
- A deny rule is no security boundary (`sh -c`, a full binary path, `git -C <dir> push --force`, `grep -r` walk past it); the required check on the default branch is. Here the owner role can bypass the ruleset with a direct push: don't.

## Changes reach the default branch through a pull request

Branch, push the branch (the push runs `verify`), open a pull request, merge when CI is green. **A fork inherits files, not settings:** rulesets, Actions and secret scanning are switched on in the repository's own settings (`README.md`). Commit format: `type(scope): description`, at most 96 characters. Types: `feat` `fix` `chore` `docs` `style` `refactor` `perf` `test` `revert` `build` `ci`.
