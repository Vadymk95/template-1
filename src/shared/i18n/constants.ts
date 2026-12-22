export const SUPPORTED_LANGUAGES = ['en'] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

// One namespace per file in `public/locales/<lng>/`; `resources.ts` types them.
export const NAMESPACES = ['common', 'errors', 'home', 'auth', 'profile'] as const;

export const DEFAULT_NAMESPACE = NAMESPACES[0];

export const LOAD_PATH = '/locales/{{lng}}/{{ns}}.json';

export const I18N_STORAGE_KEY = 'i18nextLng';
