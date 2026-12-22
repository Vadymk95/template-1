import { QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import { createInstance } from 'i18next';
import type { ReactElement, ReactNode } from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE, DEFAULT_NAMESPACE, NAMESPACES } from '@/shared/i18n/constants';
import { createQueryClient } from '@/shared/lib/queryClient';

import authEn from '@locales/en/auth.json';
import commonEn from '@locales/en/common.json';
import errorsEn from '@locales/en/errors.json';
import homeEn from '@locales/en/home.json';
import profileEn from '@locales/en/profile.json';

// The real English files, so a test reads the same copy a user does.
const i18n = createInstance();
void i18n.use(initReactI18next).init({
    lng: DEFAULT_LANGUAGE,
    ns: NAMESPACES,
    defaultNS: DEFAULT_NAMESPACE,
    resources: {
        [DEFAULT_LANGUAGE]: {
            auth: authEn,
            common: commonEn,
            errors: errorsEn,
            home: homeEn,
            profile: profileEn
        }
    },
    interpolation: { escapeValue: false },
    react: { useSuspense: false }
});

export const renderWithProviders = (ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) => {
    const queryClient = createQueryClient({ retry: 0 });

    const Wrapper = ({ children }: { children: ReactNode }) => (
        <I18nextProvider i18n={i18n}>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </I18nextProvider>
    );

    return render(ui, { wrapper: Wrapper, ...options });
};
