// Types `t()` from the English files: t('home:nonexistent') is a compile error.
// A new namespace needs a JSON file in public/locales/en, a line here and one in `NAMESPACES`.
import type authEn from '@locales/en/auth.json';
import type commonEn from '@locales/en/common.json';
import type errorsEn from '@locales/en/errors.json';
import type homeEn from '@locales/en/home.json';
import type profileEn from '@locales/en/profile.json';

declare module 'i18next' {
    interface CustomTypeOptions {
        defaultNS: 'common';
        resources: {
            auth: typeof authEn;
            common: typeof commonEn;
            errors: typeof errorsEn;
            home: typeof homeEn;
            profile: typeof profileEn;
        };
    }
}
