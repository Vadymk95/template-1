import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode, useEffect, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { RouterProvider } from 'react-router-dom';

import { router } from '@/app/router';
import i18n, { i18nInitPromise } from '@/shared/i18n';
import { env } from '@/shared/lib/env';
import { logger } from '@/shared/lib/logger';
import { queryClient } from '@/shared/lib/queryClient';
import { reportWebVitals } from '@/shared/lib/vitals';
import { I18nInitErrorFallback } from '@/shared/ui/I18nInitErrorFallback';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
    throw new Error('Root element not found');
}

const errorText = (error: unknown): string =>
    error instanceof Error ? error.message : String(error);

// eslint-disable-next-line react-refresh/only-export-components -- entry module with no exports; fast refresh never applies to it
const RootProviders = (): ReactElement | null => {
    const [isI18nReady, setIsI18nReady] = useState(i18n.isInitialized);
    const [i18nInitFailed, setI18nInitFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;

        void i18nInitPromise
            .then(() => {
                if (!cancelled) setIsI18nReady(true);
            })
            .catch((error: unknown) => {
                if (cancelled) return;
                document.documentElement.classList.remove('i18n-loading');
                logger.error('[i18n] Failed to initialize i18next', { reason: errorText(error) });
                setI18nInitFailed(true);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    if (i18nInitFailed) return <I18nInitErrorFallback />;
    if (!isI18nReady) return null;

    return (
        <I18nextProvider i18n={i18n}>
            <QueryClientProvider client={queryClient}>
                <RouterProvider router={router} />
            </QueryClientProvider>
        </I18nextProvider>
    );
};

const reactError =
    (source: string) =>
    (error: unknown, { componentStack }: { componentStack?: string | undefined }): void => {
        logger.error('[react]', {
            source,
            message: errorText(error),
            stack: error instanceof Error ? error.stack : undefined,
            componentStack
        });
    };

const root = createRoot(rootElement, {
    onCaughtError: reactError('react-caught'),
    onUncaughtError: reactError('react-uncaught')
});

// Development only: answer API calls from the fake server in `src/test/handlers.ts`.
const startDev = async (): Promise<void> => {
    // StrictMode's double mount aborts in-flight queries; the browser reports it as a rejection.
    window.addEventListener('unhandledrejection', (event) => {
        if (event.reason instanceof DOMException && event.reason.name === 'AbortError') {
            event.preventDefault();
        }
    });
    if (!env.VITE_ENABLE_MSW) return;
    try {
        const { setupWorker } = await import('msw/browser');
        const { handlers } = await import('@/test/handlers');
        await setupWorker(...handlers).start({ onUnhandledRequest: 'bypass' });
    } catch (error: unknown) {
        logger.error('[msw] Failed to start browser worker', { reason: errorText(error) });
    }
};

const startApp = async (): Promise<void> => {
    if (import.meta.env.DEV) await startDev();

    root.render(
        <StrictMode>
            <RootProviders />
        </StrictMode>
    );

    reportWebVitals();
};

void startApp();
