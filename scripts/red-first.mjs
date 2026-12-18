#!/usr/bin/env node
// red-first: does a changed test fail, by assertion, against the base version of the source it changed?
// A test that is green without its fix proves nothing; this is the cheap check of that one question.
// A command for a lane report, not a gate: a refactor or a test added over old behaviour is legitimately
// green at base, and only a person can tell.
//
// Usage:
//   node scripts/red-first.mjs [--base <ref>] [--head <ref>]
//
// The base is the one `check-test-siblings --range` uses. The head is the working tree (untracked files
// included) unless `--head` names a commit.
//   S  modified (status M) source files, by the policy of scripts/gate-tiers.json
//   T  added or changed test files (*.test.[tj]s[x])
//   O  added or changed files in a test-side directory (test, test-utils, mocks, fixtures: the helpers)
// The source policy and the runner come from the working tree's scripts/gate-tiers.json, also with `--head`:
// to replay an old commit, run it in a checkout of that commit.
// The tests T run in a scratch copy of the base tree with T and O copied over it, so the repository is never
// written; then the files that failed by assertion run once more at the head and must pass there.
// A source file the change ADDS cannot be proven (at base it is a missing module, a load error by
// construction): the weekly mutation run and the reviewer's hand mutations cover it.
//
// Output: `red-first: proven|unproven|n/a ...` and up to 20 changed tests that were green at base
// (informational: an old test is green at base legitimately).
// Exit 0 proven or n/a, 1 unproven, 2 the run itself is broken (the cause is one line), 128+n a stop signal.
//
// The failure classes (ASSERT, THROWN, LOAD) are the rules of the harness' mut.py `--vitest-json`
// classifier; keep the two rule lists the same.
import { execFileSync, spawn } from 'node:child_process';
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    realpathSync,
    rmSync,
    symlinkSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { readRunner } from './check-coverage.mjs';
import { OUTPUT_LIMIT_BYTES } from './child-output.mjs';
import {
    makeGit,
    readPolicy,
    isSrcLogic,
    resolveBase,
    selectBase
} from './check-test-siblings.mjs';
import { STEP_FILE_VARIABLE } from './gate-trace.mjs';
import { isEntryPoint } from './is-entry-point.mjs';

const TEST_FILE = /\.test\.[tj]sx?$/;
// The test side's own helpers: a directory of the repository's layout that only tests import from
// (src/test, src/mocks, test-utils, fixtures), so a changed helper reaches the scratch tree with its test.
const TEST_SIDE = /(?:^|\/)(?:test|tests|test-utils|mocks|__mocks__|__tests__|fixtures)\//;
const WORKERS = '--maxWorkers=2';
const MAX_NAMES = 20;
const KILL_GRACE_MS = 5000;
const TAIL_BYTES = 4000;
const STOP_SIGNALS = { SIGHUP: 1, SIGINT: 2, SIGTERM: 15 };
const USAGE = 'usage: node scripts/red-first.mjs [--base <ref>] [--head <ref>]';

/* ------------------------------------------------------------------------ what changed */

/** `git diff --name-status -z` output as [{ status, file, from }]; a rename or copy names both paths. */
export const parseNameStatus = (text) => {
    const tokens = text.split('\0');
    const entries = [];
    for (let index = 0; index < tokens.length && tokens[index] !== '';) {
        const status = tokens[index++];
        if (/^[RC]/.test(status)) {
            const from = tokens[index++];
            entries.push({ status, file: tokens[index++], from });
        } else {
            entries.push({ status, file: tokens[index++], from: null });
        }
    }
    return entries;
};

/** S, T and O of a change; a rename that kept its content (R100) is no change of a test. */
export const pickSets = (entries, policy) => {
    const changed = entries.filter(
        ({ status }) => /^[AM]$/.test(status) || /^[RC](?!100$)/.test(status)
    );
    return {
        modified: entries
            .filter(({ status, file }) => status === 'M' && isSrcLogic(file, policy))
            .map(({ file }) => file),
        tests: changed.map(({ file }) => file).filter((file) => TEST_FILE.test(file)),
        helpers: changed.map(({ file }) => file).filter((file) => TEST_SIDE.test(file))
    };
};

/* ------------------------------------------------------------------------ the report */

const ASSERTION = /^(?:AssertionError|Error: expect\()/;
const TIMEOUT = /timed out|Exceeded timeout/i;

const failureClass = (test) => {
    const message = String(test.failureMessages?.[0] ?? '');
    if (TIMEOUT.test(message)) return 'load';
    return ASSERTION.test(message) ? 'assert' : 'thrown';
};

/**
 * Counts of a vitest or jest JSON report, for the files in `only` (relative to `root`) when given.
 * assert: a test whose first failure is an assertion; load: a file that did not collect, or a timeout;
 * thrown: any other failed test. `green` counts the tests that passed; `passed` is the set of files with no
 * failure at all.
 */
export const classify = (report, { root, only } = {}) => {
    const result = {
        assert: 0,
        thrown: 0,
        load: 0,
        green: 0,
        files: 0,
        assertFiles: [],
        passedFiles: [],
        greenNames: []
    };
    for (const entry of report?.testResults ?? []) {
        const file = root ? path.relative(root, entry.name).split(path.sep).join('/') : entry.name;
        if (only && !only.has(file)) continue;
        result.files += 1;
        const tests = entry.assertionResults ?? [];
        const failed = tests.filter(({ status }) => status === 'failed');
        if (entry.status === 'failed' && failed.length === 0) result.load += 1;
        for (const test of failed) result[failureClass(test)] += 1;
        if (failed.some((test) => failureClass(test) === 'assert')) result.assertFiles.push(file);
        if (entry.status === 'passed') result.passedFiles.push(file);
        for (const test of tests.filter(({ status }) => status === 'passed')) {
            result.green += 1;
            result.greenNames.push(`${file} > ${test.fullName ?? test.title}`);
        }
    }
    return result;
};

const readReport = (file) => {
    try {
        const report = JSON.parse(readFileSync(file, 'utf8'));
        return Array.isArray(report?.testResults) ? report : null;
    } catch {
        return null;
    }
};

/* ------------------------------------------------------------------------ the scratch tree */

const link = (from, to) => symlinkSync(realpathSync(from), to, 'dir');

/** `ref` extracted into `directory`, with the repository's node_modules linked in (never copied or written). */
const extract = ({ root, ref, directory, workdir }) => {
    mkdirSync(directory);
    const tar = path.join(workdir, `${path.basename(directory)}.tar`);
    execFileSync('git', ['-C', root, 'archive', '--format=tar', `--output=${tar}`, ref], {
        stdio: 'ignore',
        maxBuffer: OUTPUT_LIMIT_BYTES
    });
    execFileSync('tar', ['-x', '-C', directory, '-f', tar], {
        stdio: 'ignore',
        maxBuffer: OUTPUT_LIMIT_BYTES
    });
    rmSync(tar);
    link(path.join(root, 'node_modules'), path.join(directory, 'node_modules'));
};

const overlay = ({ from, to, files }) => {
    for (const file of files) {
        mkdirSync(path.dirname(path.join(to, file)), { recursive: true });
        copyFileSync(path.join(from, file), path.join(to, file));
    }
};

/* ------------------------------------------------------------------------ the runner */

const COMMANDS = {
    // --no-cache: vitest's result cache would be written through the node_modules link into the repository's.
    vitest: (files, output) => [
        'vitest',
        'run',
        ...files,
        '--reporter=json',
        `--outputFile=${output}`,
        '--no-cache',
        WORKERS
    ],
    jest: (files, output) => [
        'jest',
        '--runTestsByPath',
        ...files,
        '--json',
        `--outputFile=${output}`,
        WORKERS
    ]
};

/** The real runner: the test runner as a child in its own process group, killed as a group on abort. */
export const runnerProcess = ({ args, cwd, env, signal, killGraceMs = KILL_GRACE_MS }) =>
    new Promise((resolve, reject) => {
        const child = spawn('npx', ['--no-install', ...args], {
            cwd,
            env,
            stdio: ['ignore', 'pipe', 'pipe'],
            detached: true
        });
        let tail = '';
        const keep = (chunk) => {
            tail = (tail + chunk).slice(-TAIL_BYTES);
        };
        child.stdout.on('data', keep);
        child.stderr.on('data', keep);
        let hardKill;
        const signalGroup = (name) => {
            try {
                process.kill(-child.pid, name);
            } catch {
                // the group is already gone
            }
        };
        const stop = () => {
            signalGroup('SIGTERM');
            hardKill = setTimeout(() => signalGroup('SIGKILL'), killGraceMs);
        };
        // A stop that came before the child started never fires the event.
        if (signal.aborted) stop();
        else signal.addEventListener('abort', stop);
        child.on('error', reject);
        child.on('close', (code) => {
            clearTimeout(hardKill);
            // After a stop the leader may be gone while a worker that ignored SIGTERM is not.
            if (hardKill) signalGroup('SIGKILL');
            resolve({ code: code ?? 1, tail });
        });
    });

/* ------------------------------------------------------------------------ the command */

const parseArguments = (argv) => {
    const options = {};
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (argument === '--help' || argument === '-h') return { help: true };
        const key = { '--base': 'base', '--head': 'head' }[argument];
        const value = argv[index + 1];
        if (!key) throw new Error(`unknown argument ${argument}. ${USAGE}`);
        if (value === undefined || value.startsWith('-'))
            throw new Error(`${argument} needs a ref`);
        options[key] = value;
        index += 1;
    }
    return { options };
};

const lastLine = (text) =>
    text
        .split('\n')
        .map((line) => line.trim())
        .findLast(Boolean) ?? 'no output';

const HELP = `${USAGE}
Runs the added or changed tests against the base version of the modified source files, in a scratch copy:
proven when at least one fails by assertion there and passes at the head. A source file the change adds
cannot be proven (a missing module at base is a load error); the reviewer's hand mutations cover it.`;

export const run = async ({
    argv,
    cwd,
    env,
    runner = runnerProcess,
    out = console.log,
    err = console.error,
    tmpRoot = tmpdir()
}) => {
    const started = Date.now();
    let workdir;
    let stopped = null;
    const controller = new AbortController();
    const listeners = Object.keys(STOP_SIGNALS).map((name) => [
        name,
        () => {
            stopped ??= name;
            controller.abort();
        }
    ]);
    for (const [name, listener] of listeners) process.on(name, listener);
    const stopCode = () => (stopped ? 128 + STOP_SIGNALS[stopped] : null);
    const broken = (cause) => {
        err(`red-first: ${cause}`);
        return 2;
    };
    try {
        const parsed = parseArguments(argv);
        if (parsed.help) {
            out(HELP);
            return 0;
        }
        const { base: baseRef, head: headRef } = parsed.options;

        const top = makeGit(cwd, env)(['rev-parse', '--show-toplevel'])?.trim();
        if (!top) return broken('not inside a git repository');
        const root = realpathSync(top);
        const git = makeGit(root, env);
        if (headRef && git(['rev-parse', '--verify', '--quiet', `${headRef}^{commit}`]) === null)
            return broken(`--head ${headRef} is not a commit in this repository`);
        const base = headRef
            ? selectBase({ git, env, baseRef, headRef })
            : resolveBase({ git, env, baseRef });
        if (base.error) return broken(base.error);
        if (base.root) {
            out('red-first: n/a (no base commit)');
            return 0;
        }
        const loaded = readPolicy(root);
        if (loaded.error) return broken(loaded.error);
        let runnerName;
        try {
            runnerName = readRunner(root);
        } catch (error) {
            return broken(error.message);
        }

        const diff = git([
            '-c',
            'core.quotePath=false',
            'diff',
            '--name-status',
            '--find-renames',
            '--no-ext-diff',
            '-z',
            base.ref,
            ...(headRef ? [headRef] : []),
            '--'
        ]);
        const untracked = headRef ? '' : git(['ls-files', '--others', '--exclude-standard', '-z']);
        if (diff === null || untracked === null)
            return broken(`cannot read the changes since ${base.ref}`);
        const entries = [
            ...parseNameStatus(diff),
            ...untracked
                .split('\0')
                .filter(Boolean)
                .map((file) => ({ status: 'A', file, from: null }))
        ];
        const { modified, tests, helpers } = pickSets(entries, loaded.policy);
        if (modified.length === 0) {
            out('red-first: n/a (no modified source file)');
            return 0;
        }
        if (tests.length === 0) {
            out('red-first: unproven (no changed test)');
            return 1;
        }
        if (!existsSync(path.join(root, 'node_modules')))
            return broken('no node_modules in the repository to link into the scratch tree');

        // vitest reports real paths; a tmpdir that is a symlink (macOS) would not match them
        workdir = mkdtempSync(path.join(realpathSync(tmpRoot), 'red-first-'));
        const baseTree = path.join(workdir, 'base');
        extract({ root, ref: base.ref, directory: baseTree, workdir });
        let headTree = root;
        if (headRef) {
            headTree = path.join(workdir, 'head');
            extract({ root, ref: headRef, directory: headTree, workdir });
        }
        overlay({ from: headTree, to: baseTree, files: [...tests, ...helpers] });
        if (stopCode()) return stopCode();

        const childEnv = { ...env };
        delete childEnv[STEP_FILE_VARIABLE];
        const attempt = async (cwdOfRun, files, name) => {
            const output = path.join(workdir, `${name}.json`);
            const finished = Promise.resolve(
                runner({
                    args: COMMANDS[runnerName](files, output),
                    cwd: cwdOfRun,
                    env: childEnv,
                    signal: controller.signal
                })
            );
            finished.catch(() => {});
            const result = await finished;
            if (stopCode()) return { stop: stopCode() };
            const report = readReport(output);
            if (!report)
                return {
                    cause: `the ${runnerName} run at ${name} left no readable report (exit ${result.code}): ${lastLine(result.tail ?? '')}`
                };
            return { counts: classify(report, { root: cwdOfRun, only: new Set(files) }) };
        };

        const atBase = await attempt(baseTree, tests, 'base');
        if (atBase.stop) return atBase.stop;
        if (atBase.cause) return broken(atBase.cause);
        const counts = atBase.counts;
        if (counts.files === 0)
            return broken(
                'the test runner collected none of the changed tests (outside its include list?)'
            );

        let reason = '';
        if (counts.assert > 0) {
            const atHead = await attempt(headTree, counts.assertFiles, 'head');
            if (atHead.stop) return atHead.stop;
            if (atHead.cause) return broken(atHead.cause);
            const stillRed = counts.assertFiles.filter(
                (file) => !atHead.counts.passedFiles.includes(file)
            );
            if (stillRed.length > 0) reason = ' (red at head too)';
        }
        const proven = counts.assert > 0 && reason === '';
        const seconds = ((Date.now() - started) / 1000).toFixed(1);
        out(
            `red-first: ${proven ? 'proven' : 'unproven'}${reason} assert=${counts.assert} thrown=${counts.thrown} load=${counts.load} green=${counts.green} files=${counts.files} ${seconds}s`
        );
        for (const name of counts.greenNames.slice(0, MAX_NAMES)) out(`  green at base: ${name}`);
        if (counts.greenNames.length > MAX_NAMES)
            out(`  ... and ${counts.greenNames.length - MAX_NAMES} more`);
        return proven ? 0 : 1;
    } catch (error) {
        return broken(error instanceof Error ? error.message : String(error));
    } finally {
        for (const [name, listener] of listeners) process.off(name, listener);
        if (workdir) rmSync(workdir, { recursive: true, force: true });
    }
};

if (isEntryPoint(import.meta.url)) {
    process.exitCode = await run({
        argv: process.argv.slice(2),
        cwd: process.cwd(),
        env: process.env
    });
}
