import { Monitor, Moon, Sun } from 'lucide-react';
import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';

import { THEMES, useTheme, type Theme } from '@/shared/lib/useTheme';
import { Button } from '@/shared/ui/button';

const iconByTheme: Record<Theme, FunctionComponent<{ className?: string }>> = {
    light: Sun,
    dark: Moon,
    system: Monitor
};

// Cycles light, dark, system; `useTheme` stores the choice.
export const ThemeToggle: FunctionComponent = () => {
    const { theme, setTheme } = useTheme();
    const { t } = useTranslation('common');
    const Icon = iconByTheme[theme];
    const label = `${t('theme.label')}: ${t(`theme.${theme}`)}`;
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length] ?? THEMES[0];

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            title={label}
            onClick={() => {
                setTheme(next);
            }}
        >
            <Icon className="size-4" />
        </Button>
    );
};
