import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTheme } from './useTheme';

const isDark = (): boolean => document.documentElement.classList.contains('dark');
const stubOsPrefersDark = (matches: boolean): void => {
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    );
};
const refuse = (): never => {
    throw new DOMException('The operation is insecure.', 'SecurityError');
};

describe('useTheme', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.classList.remove('dark');
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('follows the OS preference until a theme is chosen', () => {
        stubOsPrefersDark(true);

        const { result } = renderHook(() => useTheme());

        expect(result.current.theme).toBe('system');
        expect(isDark()).toBe(true);
    });

    // `public/theme-boot.js` reads any stored value but 'dark' and 'light' as the OS preference.
    it('reads a stored value it never writes as the OS preference', () => {
        stubOsPrefersDark(true);
        localStorage.setItem('theme', 'blue');

        expect(renderHook(() => useTheme()).result.current.theme).toBe('system');
    });

    it('keeps a chosen theme in localStorage and on <html>', () => {
        stubOsPrefersDark(false);
        const { result } = renderHook(() => useTheme());

        act(() => {
            result.current.setTheme('dark');
        });

        expect(localStorage.getItem('theme')).toBe('dark');
        expect(isDark()).toBe(true);
    });

    it('still works for the session when storage refuses reads and writes', () => {
        stubOsPrefersDark(true);
        vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse });
        const { result } = renderHook(() => useTheme());
        expect(result.current.theme).toBe('system');

        act(() => {
            result.current.setTheme('light');
        });

        expect(result.current.theme).toBe('light');
        expect(isDark()).toBe(false);
    });
});
