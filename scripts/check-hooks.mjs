// Fails when git would silently skip the hooks. `.npmrc` turns lifecycle scripts off, so a fresh clone
// never runs husky's install; and a hook directory that exists is not enough: git runs a hook only when
// `core.hooksPath` resolves to it and the shim file is executable, and skips it without a word otherwise.
// The app must sit at the git root, where git resolves a relative `core.hooksPath`.
import { execFileSync } from 'node:child_process';
import { accessSync, constants, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

// The hook names husky writes a shim for (node_modules/husky/index.js); a husky upgrade means reading
// that list again.
const HUSKY_HOOKS = [
    'pre-commit',
    'pre-merge-commit',
    'prepare-commit-msg',
    'commit-msg',
    'post-commit',
    'applypatch-msg',
    'pre-applypatch',
    'post-applypatch',
    'pre-rebase',
    'post-rewrite',
    'post-checkout',
    'post-merge',
    'pre-push',
    'pre-auto-gc'
];

// Git exports GIT_DIR and friends inside a hook; a child `git` that inherits them answers for another repo.
const gitEnv = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))
);

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', env: gitEnv }).trim();

let prefix = '';
try {
    prefix = git('rev-parse', '--show-prefix');
} catch {
    // Not a repository: nothing to refuse here.
}

if (prefix !== '') {
    console.error(
        `This app sits in "${prefix}" of its git repository: it must sit at the git root.`
    );
    process.exit(1);
}

// One line, never silence: a skipped check that prints nothing reads as a passed one in the CI log.
if (process.env.CI) {
    console.log('check-hooks skipped: CI is set, and git hooks are a developer-machine install.');
    process.exit(0);
}

const expected = resolve(process.cwd(), '.husky/_');

if (!existsSync(expected)) {
    console.error('Git hooks are not installed (lifecycle scripts are disabled by .npmrc).');
    console.error('Run once after cloning or adding a git worktree: npm run prepare');
    process.exit(1);
}

// A hook is required when a body of that name sits under .husky/; it is alive when its shim is executable.
const missing = [];
const notExecutable = [];
for (const name of HUSKY_HOOKS.filter((hook) => existsSync(resolve(expected, '..', hook)))) {
    try {
        accessSync(join(expected, name), constants.X_OK);
    } catch (error) {
        (error.code === 'ENOENT' ? missing : notExecutable).push(name);
    }
}

if (missing.length > 0) {
    console.error(
        `Git hooks are not installed: .husky/_ has no hook file for ${missing.join(', ')}.`
    );
    console.error('Run once after cloning or adding a git worktree: npm run prepare');
}

if (notExecutable.length > 0) {
    console.error(`Git hooks are not executable: ${notExecutable.join(', ')}.`);
    console.error('Fix: chmod +x .husky/_/*');
}

if (missing.length + notExecutable.length > 0) {
    process.exit(1);
}

let hooksPath = '';
try {
    hooksPath = git('config', 'core.hooksPath');
} catch {
    // Unset: git then reads .git/hooks, which is not ours.
}

if (resolve(process.cwd(), hooksPath || '.git/hooks') !== expected) {
    console.error(
        `Git hooks are configured at "${hooksPath || '(unset)'}", not this repo's .husky/_.`
    );
    console.error('Fix: git config core.hooksPath .husky/_');
    process.exit(1);
}
