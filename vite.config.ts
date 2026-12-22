import * as fs from 'fs';
import * as path from 'path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

import pkg from './package.json' with { type: 'json' };
import { securityHeaders } from './vite-plugins/security-headers.ts';

// The origin the app calls when VITE_API_URL is unset; `src/shared/api/client.ts` applies the same rule.
// The CSP must allow it, or the production-mode browser tests fail on the blocked request.
const resolveApiUrl = (mode: string): string => {
    const { VITE_API_URL: apiUrl } = loadEnv(mode, import.meta.dirname, 'VITE_');
    return apiUrl ?? (mode === 'production' ? '/api' : 'http://localhost:3001/api');
};

// `public/mockServiceWorker.js` is committed for development only; it must not ship.
const removeMswPlugin = (): Plugin => ({
    name: 'remove-msw-sw',
    apply: 'build',
    closeBundle() {
        fs.rmSync(path.resolve(import.meta.dirname, 'dist/mockServiceWorker.js'), { force: true });
    }
});

// `treeshake.moduleSideEffects` below is false, so the bundler drops a module nothing imports a binding
// from. `src/shared/lib/zod.ts` switches zod's JIT off before re-exporting `z`: its body has to run.
// The option stays: without it zod lands in the first load (sizes in `.cursor/brain/DECISIONS.md`).
const ZOD_MODULE = /[\\/]src[\\/]shared[\\/]lib[\\/]zod\.ts$/;
const hasSideEffects = (id: string): boolean => ZOD_MODULE.test(id);

export default defineConfig(({ mode }) => ({
    server: {
        port: 3000
    },
    define: {
        // Exposed to app code (e.g. Footer) via global declared in src/vite-env.d.ts.
        // Single source of truth: package.json version.
        __APP_VERSION__: JSON.stringify(pkg.version)
    },
    plugins: [
        tailwindcss(),
        react(),
        removeMswPlugin(),
        // Default CSP and security headers: `vite preview` sends them, the build emits dist/_headers.
        // The API origin joins connect-src (SECURITY_REQUIREMENTS.md).
        securityHeaders({
            apiUrl: resolveApiUrl(mode)
        })
    ],
    build: {
        reportCompressedSize: false,
        rolldownOptions: {
            treeshake: {
                moduleSideEffects: hasSideEffects
            }
        }
    },
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, './src'),
            '@locales': path.resolve(import.meta.dirname, './public/locales')
        }
    }
}));
