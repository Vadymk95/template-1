import { describe, expect, it } from 'vitest';

// The `dom` project of vitest.config.ts: every test under `src/` keeps a DOM.
describe('unit test environment under src/', () => {
    it('has a DOM', () => {
        expect(typeof document).toBe('object');
        expect(document.createElement('div').tagName).toBe('DIV');
    });

    // The setup file is loaded by this project only.
    it('loads the DOM setup: the jest-dom matchers are registered', () => {
        expect(typeof expect(document.body).toBeInTheDocument).toBe('function');
        expect('import' in globalThis).toBe(true);
    });
});
