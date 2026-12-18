#!/usr/bin/env node
/**
 * Wraps a gate-chain command so every run is measured and appended to a local trace log, then
 * exits with THAT command's own exit code.
 *
 * This script sits inside the chain husky's pre-push already gates on. A wrapper that swallows
 * or reshapes an exit code turns every future failure into a silent pass — a swallowed hook exit
 * has already shipped an ungated change to master in a sibling repo. So logging is strictly
 * best-effort: nothing this file does to observe a run may change whether that run is reported
 * as a pass or a fail. See gate-trace.test.mjs for the passthrough proof, asserted in both
 * directions plus the failure-to-log path.
 *
 * On macOS the traced command runs under `caffeinate -dimsu`: a machine that sleeps mid-run
 * fails with network/IO errors that read like real defects (measured in a sibling repo: a
 * 1.3-minute suite took 16 minutes and died on ERR_NETWORK_IO_SUSPENDED). caffeinate runs the
 * utility and exits with its status, so the passthrough contract is unchanged.
 *
 * One exception, on purpose: a heavy gate entry (`HEAVY_LABELS`) may decline to START while the machine is
 * over its load limit (exit 75, the command never runs, one line says why and how to override). It never
 * changes the verdict of a command that ran.
 *
 * Usage: node scripts/gate-trace.mjs <label> -- <command> [args...]
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { OUTPUT_LIMIT_BYTES } from './child-output.mjs';
import { isEntryPoint } from './is-entry-point.mjs';
import { REFUSED_EXIT_CODE, waitForLoad } from './wait-for-load.mjs';

export const LOG_FILE_NAME = '.gate-trace.log';
export const STEP_FILE_VARIABLE = 'GATE_TRACE_STEP_FILE';
/** The labels of the heavy gate entries, which wait for the machine to be quiet (scripts/wait-for-load.mjs); a drill-down never waits. */
export const HEAVY_LABELS = new Set([
    'verify',
    'verify:ci',
    'verify:full',
    'verify:enterprise',
    'verify:push',
    'verify:measure',
    'test:e2e'
]);

/**
 * When this script runs inside a hook invocation (this repo's own pre-push, or a nested
 * `npm run`), git may have exported GIT_DIR/GIT_WORK_TREE to the process tree. A `git rev-parse`
 * call that inherits them can resolve against a DIFFERENT repo than the one this process is
 * actually sitting in. Stripped before every git call this file makes, and before the traced
 * command's own env, so the leak cannot reach a step further down the chain either.
 */
export const withoutGitEnv = (environment) =>
    Object.fromEntries(Object.entries(environment).filter(([key]) => !key.startsWith('GIT_')));

// Only the end is trimmed: the first column of `git status --porcelain` can be a space (` M path`),
// and a trim from the front shifts the path parse by one character. The other git calls here print a
// single token, so the front never carried anything.
const gitOutput = (cwd, args) =>
    execFileSync('git', args, {
        cwd,
        env: withoutGitEnv(process.env),
        encoding: 'utf8',
        maxBuffer: OUTPUT_LIMIT_BYTES
    }).trimEnd();

// Porcelain v1: two status-code characters, one space, then the path (or, for a rename,
// "old -> new"). The rename case is resolved to the path the file lives at NOW.
export const parseStatusPath = (statusLine) => {
    const withoutStatusCodes = statusLine.slice(3);
    const renameArrow = withoutStatusCodes.indexOf(' -> ');
    return renameArrow === -1 ? withoutStatusCodes : withoutStatusCodes.slice(renameArrow + 4);
};

export const isDocsPath = (filePath) => filePath.endsWith('.md') || filePath.startsWith('.cursor/');

/** `git status --porcelain` output -> 'docs' | 'code' | 'mixed' | 'clean'. */
export const classifyChange = (porcelainOutput) => {
    const paths = porcelainOutput
        .split('\n')
        .filter((line) => line.length > 0)
        .map(parseStatusPath);

    if (paths.length === 0) {
        return 'clean';
    }

    const docsCount = paths.filter(isDocsPath).length;
    if (docsCount === paths.length) {
        return 'docs';
    }
    if (docsCount === 0) {
        return 'code';
    }
    return 'mixed';
};

/**
 * The repo root that OWNS the trace log, regardless of which linked worktree is asking: every
 * worktree of one repo shares a single `.git`, and `--git-common-dir` always resolves to it, so
 * this is the one path every lane on this machine agrees on. Reused by scripts/trace-report.mjs
 * so both files locate the same file the same way.
 */
export const resolveMainCheckoutRoot = (cwd, exec = gitOutput) =>
    path.dirname(path.resolve(cwd, exec(cwd, ['rev-parse', '--git-common-dir'])));

export const resolveLogPath = (cwd, exec = gitOutput) =>
    path.join(resolveMainCheckoutRoot(cwd, exec), LOG_FILE_NAME);

/** The file the fork-day step writes; the push gate reads it as "this repo has a prod boundary from day one". */
export const FORK_MARKER = '.template-origin.json';

export const isFork = (root) => existsSync(path.join(root, FORK_MARKER));

/**
 * The gate phase this run happened in: `full` when GATE_PHASE=full overrides, else the `phase` of
 * scripts/gate-tiers.json at the repo root, else `unknown`. Logged as the ninth column so a budget
 * can be compared with runs of the SAME phase — a phase-0 push and a full-chain push are two
 * different measurements, and their mix has no meaningful p90. A fork's configured 0 reads as 1:
 * the push gate ignores phase 0 there (scripts/verify-push.mjs), so the log must say what ran.
 */
export const readPhase = (root, environment = process.env) => {
    if (environment.GATE_PHASE === 'full') {
        return 'full';
    }
    try {
        const tiers = JSON.parse(readFileSync(path.join(root, 'scripts/gate-tiers.json'), 'utf8'));
        if (tiers.phase === 0 && isFork(root)) {
            return '1';
        }
        return String(tiers.phase ?? '');
    } catch {
        return 'unknown';
    }
};

/** Everything a log line needs, gathered once, before the traced command runs. */
export const gatherRunContext = (cwd, exec = gitOutput) => {
    try {
        const branch = exec(cwd, ['rev-parse', '--abbrev-ref', 'HEAD']);
        const toplevel = exec(cwd, ['rev-parse', '--show-toplevel']);
        const gitDir = path.resolve(cwd, exec(cwd, ['rev-parse', '--git-dir']));
        const gitCommonDir = path.resolve(cwd, exec(cwd, ['rev-parse', '--git-common-dir']));
        const status = exec(cwd, ['status', '--porcelain']);
        return {
            branch,
            toplevel,
            worktreeKind: gitDir === gitCommonDir ? 'main' : 'worktree',
            changeClass: classifyChange(status),
            phase: readPhase(toplevel)
        };
    } catch {
        // A tree this script cannot introspect (no git on PATH, not a repo at all) still gets a
        // log line, with honest "unknown" markers rather than a thrown error.
        return {
            branch: 'unknown',
            toplevel: cwd,
            worktreeKind: 'unknown',
            changeClass: 'unknown',
            phase: 'unknown'
        };
    }
};

/** HEAD when the run starts: the commit a log line is about; empty when git cannot say. */
export const readHead = (cwd, exec = gitOutput) => {
    try {
        return exec(cwd, ['rev-parse', 'HEAD']);
    } catch {
        return '';
    }
};

/** What a runner wrote to the step file, then the file is gone; empty when it wrote nothing. */
const takeStepFile = (stepDir) => {
    try {
        return readFileSync(path.join(stepDir, 'step'), 'utf8').trim();
    } catch {
        return '';
    } finally {
        rmSync(stepDir, { recursive: true, force: true });
    }
};

export const formatLogLine = ({
    timestamp,
    label,
    durationMs,
    exitCode,
    context,
    head = '',
    failedStep = ''
}) =>
    [
        timestamp,
        label,
        String(durationMs),
        exitCode === null || exitCode === undefined ? '' : String(exitCode),
        context.branch,
        context.toplevel,
        context.worktreeKind,
        context.changeClass,
        context.phase ?? '',
        head,
        failedStep
    ].join('\t');

/**
 * Pure spawn-plan builder so the caffeinate wrapping is unit-testable: on macOS with the
 * binary present the command runs under the sleep inhibitor, everywhere else it runs as-is.
 */
export const buildSpawnPlan = ({ platform, caffeinateAvailable, command, commandArgs }) =>
    platform === 'darwin' && caffeinateAvailable
        ? { command: 'caffeinate', args: ['-dimsu', command, ...commandArgs] }
        : { command, args: commandArgs };

const parseArgs = (argv) => {
    const label = argv[0];
    const separatorIndex = argv.indexOf('--');
    if (!label || separatorIndex === -1 || separatorIndex === argv.length - 1) {
        return null;
    }
    const [command, ...commandArgs] = argv.slice(separatorIndex + 1);
    return { label, command, commandArgs };
};

const main = () => {
    const parsed = parseArgs(process.argv.slice(2));
    if (!parsed) {
        console.error('Usage: node scripts/gate-trace.mjs <label> -- <command> [args...]');
        process.exit(2);
    }

    const { label, command, commandArgs } = parsed;
    // Before the clock: the wait is not part of the traced duration. A traced run inside a traced run (the
    // step file is set) is already past this check, and a refusal there would land in the middle of a gate.
    if (HEAVY_LABELS.has(label) && process.env.GATE_TRACE_STEP_FILE === undefined) {
        const load = waitForLoad({ label });
        if (!load.ok) {
            console.error(load.message);
            process.exit(REFUSED_EXIT_CODE);
        }
    }
    const cwd = process.cwd();
    const timestamp = new Date().toISOString();
    const head = readHead(cwd);
    const start = performance.now();

    const plan = buildSpawnPlan({
        platform: process.platform,
        caffeinateAvailable: existsSync('/usr/bin/caffeinate'),
        command,
        commandArgs
    });
    // The traced command may name the step it failed at in this file (scripts/bench-verify.mjs).
    const env = withoutGitEnv(process.env);
    delete env[STEP_FILE_VARIABLE];
    let stepDir;
    try {
        stepDir = mkdtempSync(path.join(tmpdir(), 'gate-trace-'));
        env[STEP_FILE_VARIABLE] = path.join(stepDir, 'step');
    } catch {
        stepDir = undefined;
    }
    const result = spawnSync(plan.command, plan.args, { stdio: 'inherit', shell: false, env });
    const durationMs = Math.round(performance.now() - start);
    const exitCode = result.status;

    try {
        const stepNamed = stepDir === undefined ? '' : takeStepFile(stepDir);
        const failedStep = exitCode === 0 ? '' : stepNamed;
        const context = gatherRunContext(cwd);
        const line = formatLogLine({
            timestamp,
            label,
            durationMs,
            exitCode,
            context,
            head,
            failedStep
        });
        appendFileSync(resolveLogPath(cwd), `${line}\n`, 'utf8');
    } catch {
        // Instrumentation must never fail a build: a log line that cannot be written is skipped,
        // never surfaced as this wrapper's own failure.
    }

    process.exit(exitCode ?? 1);
};

if (isEntryPoint(import.meta.url)) {
    main();
}
