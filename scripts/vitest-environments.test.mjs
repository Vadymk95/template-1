// Guards where a unit test runs. The environment follows the path (`projects` in vitest.config.ts), not a
// pragma in each file: a test under `scripts/` gets no DOM, so it does not pay the jsdom setup, and a new
// one lands there with no edit. This file carries no pragma on purpose; if it saw a `document`, the
// split is gone. The DOM half is `src/test/environment.test.ts`.
//
// The setup file (Testing Library, jest-dom, the MSW server) belongs to the `dom` project alone: a node test
// never uses it, and it costs about half the setup time of the suite when every file loads it.
import { describe, expect, it } from 'vitest';

import config from '../vitest.config.ts';

const projects = config.test.projects;
const project = (name) => projects.find((entry) => entry.test.name === name)?.test;

describe('unit test environments', () => {
    it('runs a test under scripts/ in node, with no DOM', () => {
        expect(typeof globalThis.document).toBe('undefined');
        expect(typeof globalThis.window).toBe('undefined');
    });

    // `src/test/setup.ts` defines `globalThis.import` (the `import.meta` stand-in) and nothing else here does.
    it('loads no DOM setup in a node test', () => {
        expect('import' in globalThis).toBe(false);
    });

    it('names exactly the projects dom (jsdom) and node (node)', () => {
        expect(projects.map((entry) => entry.test.name).toSorted()).toEqual(['dom', 'node']);
        expect(project('dom').environment).toBe('jsdom');
        expect(project('node').environment).toBe('node');
    });

    it('gives the setup file to the dom project only', () => {
        expect(project('dom').setupFiles).toEqual(['./src/test/setup.ts']);
        expect(project('node').setupFiles ?? []).toEqual([]);
        expect(config.test.setupFiles ?? [], 'a root setup file reaches every project').toEqual([]);
    });

    it('lists the tests in each project and not at the root, where `extends` would merge them in twice', () => {
        expect(config.test.include ?? [], 'a root include doubles every file').toEqual([]);
        for (const entry of projects) {
            expect(entry.test.include?.length, `${entry.test.name} has no include`).toBeGreaterThan(
                0
            );
        }
    });

    it('leaves every project the root mock reset and Vite config', () => {
        for (const entry of projects) {
            expect(entry.extends, `${entry.test.name} does not extend the root`).toBe(true);
        }
    });
});
