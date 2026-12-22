# Security requirements

What ships, how to adapt it, and what to check before production. To report a vulnerability in the template itself, see `SECURITY.md`.

## What ships

`vite-plugins/security-headers.ts` is the single source of the response headers. `vite build` writes them to `dist/_headers` (read by Netlify and Cloudflare Pages), `vite preview` sends them so the browser tests run under the policy, and `security-headers.test.ts` pins the set. `vite dev` sends none: hot reload needs an inline script and a websocket.

| Header                         | Value                                                          |
| ------------------------------ | -------------------------------------------------------------- |
| **Content-Security-Policy**    | Deny by default, see below                                     |
| **Strict-Transport-Security**  | `max-age=31536000; includeSubDomains`                          |
| **X-Content-Type-Options**     | `nosniff`                                                      |
| **Referrer-Policy**            | `strict-origin-when-cross-origin`                              |
| **Permissions-Policy**         | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| **X-Frame-Options**            | `DENY`                                                         |
| **Cross-Origin-Opener-Policy** | `same-origin`                                                  |

Do not set `X-XSS-Protection`: it is deprecated. The CSP starts at `default-src 'none'` and allows the app's own origin for scripts, styles, fonts and requests, `data:` images, and the API origin in `connect-src`. It has no `'unsafe-inline'` and no `'unsafe-eval'`, and is sent as a header, because `frame-ancestors` is ignored in a `<meta>` tag. Why zod runs jitless: `.cursor/brain/DECISIONS.md`.

## Adapt it

- **API origin.** `connect-src` takes the origin of `VITE_API_URL` at build time. With none set, a production build uses `/api` and needs no extra origin.
- **Another origin** (analytics, monitoring, an image CDN): add it to `buildCsp` in `vite-plugins/security-headers.ts` and update `security-headers.test.ts` in the same change. Try a stricter policy as `Content-Security-Policy-Report-Only` first.
- **Never `'unsafe-inline'` for scripts.** The browser tests fail on a CSP violation and name it. Use a nonce or hash delivered by your host.
- **`Cross-Origin-Opener-Policy: same-origin`** breaks popups that must talk back to the opener (some OAuth flows): relax it to `same-origin-allow-popups`.
- **HSTS `preload`** is not set. Joining the preload list is hard to undo: add it only when every subdomain is HTTPS.
- **A new browser spec** imports `test` and `expect` from `./support/test`, not from `@playwright/test`, so it inherits the CSP guard.

## Other hosts

Netlify and Cloudflare Pages read `dist/_headers`. On nginx copy each value with `add_header <name> "<value>" always;` (a `location` with its own `add_header` drops the inherited ones: repeat them there). On Vercel, one `headers` entry per header under `source: "/(.*)"` in `vercel.json`. Check the response of a deep link such as `/login`, not only `/`: a rewrite to `index.html` is where a host's header rule most often does not apply.

## Before production

- [ ] `VITE_API_URL` is set when the API is on another origin, and `connect-src` in `dist/_headers` names it and nothing local.
- [ ] Every header above is sent by the host, checked on a deep link of the deployed site.
- [ ] No `'unsafe-inline'` or `'unsafe-eval'` in the delivered policy, and no CSP violation in the console.
- [ ] The demo sign-in is replaced by a server cookie, and no token is in `localStorage` or `sessionStorage`.
- [ ] The client computes no price or total: money arrives computed from the server.
