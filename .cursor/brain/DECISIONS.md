# Decisions

Only decisions that are true today, and only where the next reader would otherwise undo the choice. The rule for each is in `AGENTS.md`; this file holds the reason and the way back. An entry that stops being true is edited or deleted. History is in `git log -p -- .cursor/brain/DECISIONS.md`.

## One request client, with a schema

`request(path, schema, init)` in `src/shared/api/client.ts` sends the token, reads and sends JSON, turns a non-2xx answer into `ApiError` (status and server message), checks the body against the schema, accepts an empty 204 and passes an abort through. Before, one client checked the answer and sent no token, and the other sent the token and checked nothing.

- A wrong shape fails at receive time, not as `undefined` or `NaN` in a render. `z.infer` gives the types, so they are written once.
- A 4xx carries its status, so the query client's retry rule can skip it. An abort is re-thrown unchanged, so TanStack Query treats it as a cancellation.
- Schemas duplicate the backend's types. That is fine for one team; with a finished contract take the types from OpenAPI instead.
- Not worth it for tRPC or GraphQL with codegen, a throwaway prototype, or high-frequency polling.

## The demo sign-in is not for production

`src/shared/session.ts` keeps a mock bearer token in browser storage and `client.ts` sends it as `Authorization`. It exists so the guarded route and the profile sample work with no backend. Replace it before shipping: the token is an `HttpOnly; Secure; SameSite=Lax` cookie set by the server, the app never reads or stores it, and identity comes from an endpoint (`GET /me` shaped). Anything in `localStorage` is readable by every script on the page.

## No `unsafe-eval`, so zod runs jitless

The CSP is deny-by-default and has neither `unsafe-eval` nor `unsafe-inline`. Zod 4 checks for JIT support with `new Function`; under that policy the call is a violation, so zod runs with `jitless: true`. The cost is zod parsing without its compiled fast path, which these schemas are too small to feel. The way back, allowing `unsafe-eval`, widens the policy for every script on the page, so it was rejected. `src/shared/lib/zod.ts` calls `z.config({ jitless: true })` and every module takes `z` from it. The build drops a side-effect-free module, so `vite.config.ts` exempts that file and `scripts/zod-config-bundle.test.mjs` fails when the call is gone.

## Tailwind scans an allowlist

Automatic class detection is off (`source(none)`), `@source` lines name `src`, and two `@source not` lines keep test files and `src/test` out. Detection by default scans every file under the project root, Markdown and hidden folders included: 19 stray utility classes shipped in a measured build (`list-item` from a script, `p-2` from a unit test, `hover:text-primary` from a rules file, and 16 more). CSS went from 26,985 B to 25,690 B (-4.8%), brotli from 5,135 B to 4,939 B.

The price: a new top-level folder that holds class names, or `index.html` the day it carries a utility class, needs its own `@source` line, or its utilities silently do not ship. `scripts/tailwind-sources.test.mjs` builds the real stylesheet and pins both directions.

## Held versions

Each hold is in `.github/dependabot.yml`: an `ignore`, or a group for a pair. Lift it, and delete the ignore, in the same commit.

- **`msw` 2.x.** `@vitest/mocker` peers `msw ^2.4.9` and its browser entry imports `msw/core/http`, which msw 3 removed. An override of the peer would hide a real break. Lift when a vitest release admits msw 3. The migration then needs handlers imported from `msw/http`, `onUnhandledRequest` renamed `onUnhandledFrame`, and `public/mockServiceWorker.js` regenerated with `npx msw init public/ --no-save`.
- **`typescript` `~6.0.x`.** `typescript-eslint` 8 peers `typescript <6.1.0`, so 6.1 or 7 fails `npm install` and `npm ci` with ERESOLVE. Lift when its peer admits the next version.
- **`eslint` and `@eslint/js` 10.x.** `eslint-plugin-react` and `eslint-plugin-jsx-a11y` peer older ESLint, so each has an `overrides` entry mapping its `eslint` peer to `$eslint`. A blanket `--legacy-peer-deps` is no posture for a repository with a hardened `.npmrc`. Lift when both plugins' peers admit 11 without the override.
- **`@types/node` 24.x** follows `engines.node`.

## The first-load budget, and no "total JS"

`.size-limit.js` has one row for everything `dist/index.html` loads at first open (its script and modulepreload tags), with the measured size plus 25%, and one row per other chunk, all with the same limit. A "total JS" row grows with every page and runs out by the second or third, so it was dropped. An empty first-load list is red, so the budget cannot pass by measuring nothing. A budget moves once, with the cause named, never to fit drift.

## Browser tests: Chromium, against the built app

`npm run test:e2e` always runs `vite preview` and Chromium, with 2 workers. The CSP guard and the axe scan only see a real browser: on a planted CSP or accessibility fault the typecheck, ESLint, build and every unit test stayed green, and only Playwright went red. Firefox and WebKit are dropped; a rendering difference is something to measure by hand when a project cares. The dev server runs no CSP, so the specs never use it.

## CI: two jobs, no condition

`verify` runs the same `npm run verify` the pre-push hook runs, then `npm run audit` (a full `npm audit`), which is not in `verify`: a push must not wait for the network or fail on somebody else's advisory. It covers development packages too, because they run on the developer's machine and in CI, next to tokens. A development-only advisory can turn CI red; the way out is an update, never a lower level. `secrets` runs gitleaks over the whole history. Neither has an `if`: a skipped job reports success, so a condition on a required check is a hole. Nothing runs on a push to the default branch. A ruleset needs a public repository or a paid plan; on a free private repository the checks are a habit, not a rule.

## Bundle config: what stays and what went

`treeshake.moduleSideEffects: false` stays: without it zod lands in the first load (132 KB to 153 KB brotli). The five manual vendor groups went: the first load was 131.9 KB with five, 128.8 KB with the React group only and 125.9 KB with none, and the build wrote 14, 12 and 9 files. The price is that a vendor library is no longer a chunk of its own, so an app change makes the browser fetch it again. `vite-plugin-compression` went: hosts compress by themselves and Netlify ignores `.br` files.

## Complexity

`complexity` 10, `max-depth` 3 and `max-params` 4 stay. `max-lines` is 500, a stop and not a target. The per-function line limit went: the earlier limit of 200 lines per file split no file, because the largest product file had 195 lines.

## Dependabot

Monthly, one grouped pull request for minor and patch updates (two groups both rewrite `package-lock.json`, so the second conflicted after the first merged), with a 7-day cooldown (14 for a major) so a fresh release soaks first. `vitest` with `@vitest/*` and `size-limit` with `@size-limit/*` each have a group of their own, so a pair is never split. Any other major update arrives alone. A person merges every one.
