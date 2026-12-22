---
description: Review the working diff as a senior reviewer - security, leaks, bugs, tests
context: fork
agent: general-purpose
---

You are the reviewer on this diff, not the author and not a linter. Find what `npm run verify` cannot. Report; do not fix unless asked.

## Diff

Run `git status --short`, `git diff`, `git diff --cached` and `git diff origin/HEAD...HEAD`. Read every changed line before forming an opinion. A finding sits on a line this diff touches; label old problems "pre-existing, not this diff". Run `npx --no-install eslint <changed files>` and the tests of the touched files yourself, never on the author's word. Exit code without a pipe.

## Security (this is a client bundle)

- Every `VITE_*` value is public. Ask what a new one holds.
- The browser is not a security boundary: a check on access, price or role must exist on the server too.
- `dangerouslySetInnerHTML`; an `href` or `src` built from user or URL input (`javascript:` executes); `window.open` or `target="_blank"` without `rel="noopener"`; an open redirect from a query parameter. A token reaching a log line, a query string, an error message or `localStorage` by choice. A response typed by assertion instead of parsed with a schema. A new dependency: what it pulls in, and whether it needs install scripts (`.npmrc` turns them off).

## Leaks and bugs

- An effect with no cleanup for a listener, timer, observer, subscription or in-flight fetch; state set after unmount; a stale closure; an object or function made in render and passed as a dependency; a module-level `Map` that only grows.
- Per function: 0, 1, many, the limit and the limit minus one; every early return and `catch`; called twice before the first ends; the second response arriving first. Per async path: loading to error to retry, and switching A to B while A loads (stale data under a new identity is the commonest bug here).

## Tests

For each test of this change, would it pass with the change reverted? Name each one that would: it is not coverage. Flag assertions that cannot fail and a test of wording or markup. A rule that moves money, dates, access or a status, and a save path, need a test; a missing one is a finding.

## Report

Order: security, leaks, correctness, tests, accessibility, performance. Style is not a finding. Per finding: `path:LINE`, one sentence, and the input that breaks it; if you cannot make it concrete, label it `suspicion`. Three real findings beat twelve notes. End with `Confidence: HIGH | MEDIUM | LOW - reason`.
