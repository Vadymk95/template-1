// Types `t()` for every namespace; must load before any t() call.
import './resources';

import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';
import { initReactI18next } from 'react-i18next';

import {
    DEFAULT_LANGUAGE,
    DEFAULT_NAMESPACE,
    I18N_STORAGE_KEY,
    LOAD_PATH,
    NAMESPACES,
    SUPPORTED_LANGUAGES
} from './constants';

// Translations load over HTTP from `public/locales`; the language comes from localStorage, then the
// browser, then 'en'. A page refresh picks up an edited locale file in development.
const i18nInitPromise = i18next
    .use(HttpBackend)
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        supportedLngs: SUPPORTED_LANGUAGES,
        fallbackLng: DEFAULT_LANGUAGE,
        defaultNS: DEFAULT_NAMESPACE,
        ns: NAMESPACES,
        detection: {
            order: ['localStorage', 'navigator'],
            lookupLocalStorage: I18N_STORAGE_KEY,
            caches: ['localStorage']
        },
        backend: {
            loadPath: LOAD_PATH,
            ...(import.meta.env.DEV && { requestOptions: { cache: 'no-store' } })
        },
        react: { useSuspense: false },
        partialBundledLanguages: true,
        interpolation: { escapeValue: false },
        load: 'languageOnly'
    })
    .then(() => {
        document.documentElement.lang = i18next.language;
        document.documentElement.classList.remove('i18n-loading');
    });

i18next.on('languageChanged', (lng) => {
    document.documentElement.lang = lng;
});

export default i18next;
export { i18nInitPromise };
