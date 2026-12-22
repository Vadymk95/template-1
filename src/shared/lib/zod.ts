import { z } from 'zod';

// The shipped CSP has no 'unsafe-eval', so zod's JIT probe (`new Function`) is blocked and browsers
// report it; jitless skips the probe. Zod reads the switch when an object schema is built, so every
// module takes `z` from here (a direct `import 'zod'` is a lint error).
z.config({ jitless: true });

// This module only re-exports `z`, so tree-shaking would drop the call above: `vite.config.ts` names it
// as a module whose body must run, and `scripts/zod-config-bundle.test.mjs` checks the build keeps it.
export { z };
