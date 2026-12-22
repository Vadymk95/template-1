# React Enterprise Foundation

<!-- template:start -->

A React 19 + Vite 8 + TypeScript 6 starter with routing, TanStack Query, i18next, Tailwind v4, Vitest and Playwright.

Press **Use this template**, then choose **Private**. Do not press Fork: a fork of a public repository is always public.

1. Clone your new repository and run:

    ```bash
    npm install && npm run setup -- --name my-app --title "My App"
    ```

    It renames the package (version back to 0.1.0) and the product title wherever the template states them, swaps the template icon for a one-letter one, installs the git hooks (`.npmrc` turns install scripts off, so `npm install` alone installs none), then deletes itself. It refuses a dirty working tree. Review `git diff`, then commit.

<!-- template:end -->

Needs Node 24.15+ (`nvm use` reads `.nvmrc`), npm 11.10+ and git. gitleaks is optional locally: the push hook scans with it when it is installed, CI always does. One command, `npm run verify`, runs every check, at push and in CI.

## After setup

1. Enable Actions: open the Actions tab of your repository and switch workflows on if GitHub asks.
2. Open a first pull request and merge it once both checks, `verify` and `secrets`, have reported. A required check that never reported stays Pending, so the ruleset comes after this step, not before.
3. Import the ruleset from `.github/ruleset.json`: Settings, Rules, Rulesets, New ruleset, Import a ruleset. Or with the GitHub CLI:

    ```bash
    gh api --method POST repos/OWNER/REPO/rulesets --input .github/ruleset.json
    ```

    It protects the default branch and requires `verify` and `secrets`. It asks for no approving review, because the author of a pull request cannot approve it and a sole owner would block every merge; a team sets `required_approving_review_count` to 1 in its own copy first. **A ruleset does not work on a private repository on GitHub Free.** There, nothing blocks a push to the default branch: the pre-push hook is the gate, so merge only on a green CI by hand. To get enforcement, make the repository public or move to a paid plan.

4. Replace `src/pages/HomePage.tsx` whole with your first page. The smoke test needs a `main`, an `h1` and a tab title with it (`usePageTitle`) on `/`, `/login` and an unknown route. Then deploy (below).

## Commands

```bash
npm run dev          # dev server on http://localhost:3000
npm run fix          # ESLint autofix, then Prettier
npm test             # unit tests
npm run test:e2e     # Playwright, Chromium, against the last build (npm run build first)
npm run verify       # the whole check
```

The other scripts are in `package.json`. If the port of the browser tests is busy: `PORT=<n> npm run test:e2e`. Hooks: lint-staged on commit, commitlint on the message, the audit of what ships and `verify` on push. CI runs `verify`, then `npm run audit`.

## Configuration

- **`VITE_API_URL`**, the base of your API. Development falls back to `http://localhost:3001/api`; a production build falls back to `/api`, the same origin. Set it when the API lives on another origin; the Content-Security-Policy `connect-src` follows it. Every `VITE_*` value ships to the browser, so it is never a secret. Copy `.env.example` to `.env` for local values.
- **Languages**: `src/shared/i18n/constants.ts` lists the languages and namespaces; each namespace is a file `public/locales/{lng}/{ns}.json`. Repeat `appName` in every language file you add.
- **Fonts**: Inter comes from the `@fontsource-variable/inter` package, imported at the top of `src/index.css`. To change it, swap the package and set the family in `--font-sans` there.
- **Web Vitals**: none are measured. To measure, add the `web-vitals` package, call its `onLCP`, `onINP` and `onCLS` from `src/main.tsx` and send the result to your analytics; add that origin to `connect-src` in `vite-plugins/security-headers.ts`.
- **Brand tokens**: `src/index.css`, in `:root` and `.dark`.
- **Page meta and licence**: the commented `<meta>` tags in `index.html`. The licence is MIT; swap `LICENSE` for a proprietary notice if the app is closed.
- **Repository layout**: keep the app at the git root. `npm run hooks:check` refuses to run from a subfolder.
- **Security headers**: `vite-plugins/security-headers.ts` is the one source. `vite build` writes them to `dist/_headers`, `vite preview` sends them, a unit test pins them. Adapting the policy and carrying it to a host: `SECURITY_REQUIREMENTS.md`.

## Deploy

`npm run build` writes a static site to `dist/`. Any static host works.

- **Headers.** `dist/_headers` is read by Netlify and Cloudflare Pages. Other hosts copy the values: `SECURITY_REQUIREMENTS.md`. Check the deployed response headers on a deep link such as `/login`.
- **Deep links.** The app routes in the browser, so the host must answer an unknown path with `index.html`. `public/_redirects` (`/* /index.html 200`) does that on Netlify; without it, reloading `/login` is a 404.
- **Cloudflare Pages** needs no rule: with no top-level `404.html` it serves the root `index.html` for unmatched paths ([serving pages](https://developers.cloudflare.com/pages/configuration/serving-pages/)). It ignores the `/* /index.html 200` line in `public/_redirects` with the warning "Infinite loop detected in this rule and has been ignored" ([parser](https://github.com/cloudflare/workers-sdk/blob/main/packages/workers-shared/utils/configuration/parseRedirects.ts)); delete the file to silence it. **Cloudflare Workers static assets** need `assets.not_found_handling` set to `single-page-application` in the Wrangler config ([SPA routing](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/)).

## What was removed, and where to find it

The template used to ship a gate harness: phased push scripts, a docs checker, mutation testing, a second linter, extra browser engines, thirteen rule files, brain documents, slash commands and a changelog. All of it is under the git tag `before-diet`:

```bash
git show before-diet:<path>
git ls-tree -r --name-only before-diet
```

Add one back only after a project has met the failure it answers twice.
