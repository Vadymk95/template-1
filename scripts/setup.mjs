// One-off fork setup: npm run setup -- --name my-app --title "My App"
// Renames the package (version back to 0.1.0) and the product title, swaps the template's icon for a
// neutral one, cuts the template's opening from README.md, installs the git hooks (`.npmrc` turns install
// scripts off), then deletes itself. Refuses a dirty tree.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

// The one place that knows where the template states its name and title.
const OLD_TITLE = 'React Enterprise Foundation';
const OLD_ICON = 'vite.svg';
const ICON = 'favicon.svg';
// A new project is its own product: it starts at this version, not at the template's.
const NEW_VERSION = '0.1.0';
// README.md holds the template's own opening between these two marks; setup cuts it, marks included.
const [OPENING_START, OPENING_END] = ['<!-- template:start -->', '<!-- template:end -->'];

const escapeHtml = (text) =>
    text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const fail = (message) => {
    console.error(`setup: ${message}`);
    process.exit(1);
};

const { values } = parseArgs({
    options: { name: { type: 'string' }, title: { type: 'string' } },
    strict: true
});
const { name, title } = values;
if (!name || !title) fail('usage: npm run setup -- --name my-app --title "My App"');
if (!/^[a-z0-9][a-z0-9._~-]*$/.test(name)) fail(`"${name}" is not a valid package name`);
if (/\p{Cc}/u.test(title)) fail('the title has control characters');
if (execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim() !== '') {
    fail('the working tree is not clean: commit or stash first');
}

// Read everything and check every spot first, so a template that drifted is refused before anything is written.
const files = new Map();
const read = (file) => files.get(file) ?? files.set(file, readFileSync(file, 'utf8')).get(file);
const { name: oldName, version: oldVersion } = JSON.parse(read('package.json'));
const nameKey = (value) => `"name": ${JSON.stringify(value)}`;
const versionKey = (value) => `"version": ${JSON.stringify(value)}`;
// In the lock the version follows the name (at the root and in packages[""]), so a dependency at the
// same version is not touched.
const lockVersion = (indent, version) => `${nameKey(oldName)},\n${indent}${versionKey(version)}`;
// [file, text now, text after, how many times it must appear]
const spots = [
    ['package.json', nameKey(oldName), nameKey(name), 1],
    ['package.json', versionKey(oldVersion), versionKey(NEW_VERSION), 1],
    ...[' '.repeat(4), ' '.repeat(12)].map((indent) => [
        'package-lock.json',
        lockVersion(indent, oldVersion),
        lockVersion(indent, NEW_VERSION),
        1
    ]),
    ['package-lock.json', nameKey(oldName), nameKey(name), 2],
    ['index.html', `<title>${OLD_TITLE}</title>`, `<title>${escapeHtml(title)}</title>`, 1],
    ['index.html', `href="/${OLD_ICON}"`, `href="/${ICON}"`, 1],
    [
        'public/locales/en/common.json',
        `"appName": "${OLD_TITLE}"`,
        `"appName": ${JSON.stringify(title)}`,
        1
    ],
    ['README.md', `# ${OLD_TITLE}\n`, `# ${title}\n`, 1],
    ['README.md', OPENING_START, OPENING_START, 1],
    ['README.md', OPENING_END, OPENING_END, 1],
    ['AGENTS.md', `# ${oldName} `, `# ${name} `, 1]
];
for (const [file, from, , count] of spots) {
    const found = read(file).split(from).length - 1;
    if (found !== count)
        fail(`${file} holds ${String(found)} of ${from}, expected ${String(count)}`);
}
if (read('README.md').indexOf(OPENING_START) > read('README.md').indexOf(OPENING_END)) {
    fail('README.md holds the end mark before the start mark');
}
for (const [file, from, to] of spots)
    files.set(
        file,
        read(file).replaceAll(from, () => to)
    );
const [before, rest] = read('README.md').split(OPENING_START);
files.set('README.md', before + rest.split(OPENING_END)[1].trimStart());
for (const [file, text] of files) writeFileSync(file, text);

const letter = [...title][0].toUpperCase();
writeFileSync(
    `public/${ICON}`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#334155"/><text x="16" y="23" font-family="sans-serif" font-size="20" font-weight="700" text-anchor="middle" fill="#fff">${escapeHtml(letter)}</text></svg>\n`
);
rmSync(`public/${OLD_ICON}`);

execFileSync('npm', ['run', 'prepare'], { stdio: 'inherit' });

writeFileSync('package.json', read('package.json').replace(/\n {8}"setup": "[^"]*",/, ''));
rmSync(import.meta.filename);
console.log(`setup done: ${name} / ${title}. Review with git diff, then commit.`);
