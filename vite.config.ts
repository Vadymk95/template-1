import * as fs from 'fs';
import * as path from 'path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import compression from 'vite-plugin-compression';
import { webfontDownload } from 'vite-plugin-webfont-dl';

import { webFontUrls } from './app.config.ts';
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
        const sw = path.resolve(import.meta.dirname, 'dist/mockServiceWorker.js');
        const swBr = sw + '.br';
        if (fs.existsSync(sw)) fs.unlinkSync(sw);
        if (fs.existsSync(swBr)) fs.unlinkSync(swBr);
    }
});

// `treeshake.moduleSideEffects` below is false, so the bundler drops a module nothing imports a binding
// from. `src/shared/lib/zod.ts` switches zod's JIT off before re-exporting `z`: its body has to run.
const ZOD_MODULE = /[\\/]src[\\/]shared[\\/]lib[\\/]zod\.ts$/;
const hasSideEffects = (id: string): boolean => ZOD_MODULE.test(id);

export default defineConfig(({ command, mode }) => ({
    server: {
        port: 3000,
        cors: true
    },
    base: '/',
    define: {
        // Exposed to app code (e.g. Footer) via global declared in src/vite-env.d.ts.
        // Single source of truth: package.json version.
        __APP_VERSION__: JSON.stringify(pkg.version)
    },
    plugins: [
        tailwindcss(),
        react({
            jsxRuntime: 'automatic'
        }),
        removeMswPlugin(),
        // Default CSP and security headers: `vite preview` sends them, the build emits dist/_headers.
        // The API origin joins connect-src (SECURITY_REQUIREMENTS.md).
        securityHeaders({
            apiUrl: resolveApiUrl(mode)
        }),
        compression({
            algorithm: 'brotliCompress',
            ext: '.br',
            deleteOriginFile: false
        }),
        // Downloads the fonts listed in app.config.ts (and any @import found in CSS) and bundles them
        // locally (0 external requests).
        // Emitted as a blocking <link>: the plugin's default inline <style> is blocked by style-src 'self',
        // and its async media="print" swap uses an inline onload handler that script-src 'self' blocks.
        webfontDownload(webFontUrls, { injectAsStyleTag: false, async: false })
    ],
    optimizeDeps: {
        // Pre-bundle for faster cold dev-server startup
        include: [
            'react',
            'react-dom/client',
            'react-router-dom',
            'i18next',
            'react-i18next',
            'i18next-browser-languagedetector',
            'i18next-http-backend',
            '@tanstack/react-query',
            'zustand',
            'clsx',
            'tailwind-merge'
        ]
    },
    build: {
        minify: 'oxc',
        target: 'baseline-widely-available',
        cssCodeSplit: true,
        reportCompressedSize: false,
        // Keep source maps off in production artifacts to reduce output size.
        sourcemap: command === 'build' ? false : true,
        assetsInlineLimit: 4096,
        rolldownOptions: {
            treeshake: {
                moduleSideEffects: hasSideEffects
            },
            output: {
                codeSplitting: {
                    groups: [
                        {
                            // zod is about three times the size of the app code in the entry chunk
                            // (brotli), so left inside it the entry budget measured zod, not the app.
                            // Apart, an app change and a zod bump each move their own budget.
                            name: 'schema-vendor',
                            test: /[\\/]node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?zod[\\/]/
                        },
                        {
                            name: 'state-vendor',
                            test: /[\\/]node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:zustand[\\/]|@tanstack[\\/]react-query[\\/]|@tanstack[\\/]query-core[\\/])/
                        },
                        {
                            // react-router (v7 core) must be listed before react to avoid
                            // "react" substring matching react-router incorrectly
                            name: 'react-vendor',
                            test: /[\\/]node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:react-router-dom[\\/]|react-router[\\/]|react-dom[\\/]|scheduler[\\/]|react[\\/])/
                        },
                        {
                            name: 'ui-vendor',
                            test: /[\\/]node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:@radix-ui[\\/]|lucide-react[\\/]|class-variance-authority[\\/]|clsx[\\/]|tailwind-merge[\\/])/
                        },
                        {
                            name: 'i18n-vendor',
                            test: /[\\/]node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:i18next[\\/]|i18next-browser-languagedetector[\\/]|i18next-http-backend[\\/]|react-i18next[\\/])/
                        }
                    ]
                },
                entryFileNames: 'assets/[name].[hash].js',
                chunkFileNames: 'assets/[name].[hash].js',
                assetFileNames: 'assets/[name].[hash].[ext]'
            }
        },
        // Warning limit for chunk size (600kb = stricter control, helps catch performance issues early)
        chunkSizeWarningLimit: 600
    },
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, './src'),
            '@locales': path.resolve(import.meta.dirname, './public/locales')
        }
    }
}));
