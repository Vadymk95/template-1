import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';

// Read once at module load: calling `Date` inside the component is an impure render.
const CURRENT_YEAR = new Date().getFullYear();

// `__APP_VERSION__` is injected by Vite from package.json (declared in `vite-env.d.ts`).
export const Footer: FunctionComponent = () => {
    const { t } = useTranslation('common');

    return (
        <footer className="border-t bg-card">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 p-4 text-xs text-muted-foreground">
                <span>{t('footer.copyright', { year: CURRENT_YEAR, appName: t('appName') })}</span>
                <span className="font-mono">
                    {t('footer.version', { version: __APP_VERSION__ })}
                </span>
            </div>
        </footer>
    );
};
