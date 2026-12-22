import { createEnv } from '@t3-oss/env-core';

import { z } from '@/shared/lib/zod';

// Every VITE_* variable the app reads is declared here and listed in `.env.example`.
export const env = createEnv({
    clientPrefix: 'VITE_',
    client: {
        // Unset: development uses a local server, a production build uses `/api` (see `api/client.ts`).
        VITE_API_URL: z.url().optional(),
        // The development mock server is on unless this is 'false', e.g. when a real backend runs locally.
        VITE_ENABLE_MSW: z.stringbool().default(true)
    },
    runtimeEnv: import.meta.env
});
