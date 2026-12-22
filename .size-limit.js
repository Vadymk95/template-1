import { readdirSync, readFileSync } from 'node:fs';

// Row 1: everything dist/index.html loads at first open. Every other chunk: one row, one limit.
const FIRST_LOAD_LIMIT = '165 KB';
// A file over 50-100 kB is worth splitting (https://v8.dev/blog/cost-of-javascript-2019); a lower number fires when the bundler regroups shared code.
const CHUNK_LIMIT = '50 KB';

const html = readFileSync('dist/index.html', 'utf8');
const firstLoad = [
    ...html.matchAll(/<script[^>]*type="module"[^>]*src="\/([^"]+\.js)"/g),
    ...html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="\/([^"]+\.js)"/g)
].map((match) => `dist/${match[1]}`);
if (firstLoad.length === 0) throw new Error('dist/index.html loads no script: nothing to budget');

const others = readdirSync('dist/assets')
    .filter((file) => file.endsWith('.js'))
    .map((file) => `dist/assets/${file}`)
    .filter((file) => !firstLoad.includes(file));

export default [
    { name: 'first load', path: firstLoad, limit: FIRST_LOAD_LIMIT, brotli: true },
    ...others.map((file) => ({
        name: file.slice(12),
        path: file,
        limit: CHUNK_LIMIT,
        brotli: true
    }))
];
