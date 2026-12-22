import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Moves focus to the main landmark on client-side navigations (WCAG 2.4.1), not on first load.
 * The last pathname sits in a ref, not a "first run" flag: StrictMode replays the mount effect, and a
 * flag flipped by the first run would read the replay as a navigation.
 */
export const useRouteFocus = (mainRef: RefObject<HTMLElement | null>): void => {
    const location = useLocation();
    const lastPathname = useRef<string | null>(null);

    useLayoutEffect(() => {
        const previous = lastPathname.current;
        lastPathname.current = location.pathname;
        if (previous === null || previous === location.pathname) return;

        const el = mainRef.current;
        if (!el) return;

        // Programmatic route focus hides the focus ring; skip-link and hash focus keep it.
        el.setAttribute('data-route-focus', '');
        el.focus({ preventScroll: true });

        const onBlur = (): void => {
            el.removeAttribute('data-route-focus');
        };
        el.addEventListener('blur', onBlur);

        return () => {
            el.removeEventListener('blur', onBlur);
            el.removeAttribute('data-route-focus');
        };
    }, [location.pathname, mainRef]);
};
