import type { ChangeEvent, FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';

import { SUPPORTED_LANGUAGES } from '@/shared/i18n/constants';

// A static badge while one language ships, a dropdown once `SUPPORTED_LANGUAGES` has a second.
export const LanguageSwitcher: FunctionComponent = () => {
    const { i18n, t } = useTranslation('common');
    const current = i18n.resolvedLanguage ?? i18n.language;

    const locales = SUPPORTED_LANGUAGES as readonly string[];

    if (locales.length <= 1) {
        return (
            <span
                className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground uppercase"
                aria-label={t('language.label')}
            >
                {current}
            </span>
        );
    }

    const handleChange = (event: ChangeEvent<HTMLSelectElement>): void => {
        void i18n.changeLanguage(event.target.value);
    };

    return (
        <label className="inline-flex items-center gap-2 text-sm">
            <span className="sr-only">{t('language.label')}</span>
            <select
                value={current}
                onChange={handleChange}
                className="rounded-md border border-input bg-background px-2 py-1 text-sm"
            >
                {locales.map((lng) => (
                    <option key={lng} value={lng}>
                        {lng.toUpperCase()}
                    </option>
                ))}
            </select>
        </label>
    );
};
