#!/usr/bin/env node
/**
 * Waits while the 1-minute load average is at or above the core count, then lets a heavy gate run
 * start; when the machine stays loaded for the whole budget it does not start it. A gate that starts
 * at load 26 on 12 cores fails on 5 s test timeouts of files nobody touched, and the rerun costs more
 * than the wait. The check runs once, at the start: a wait after ten green steps that then refuses
 * would waste the work.
 *
 * Knobs, all optional: GATE_LOAD_LIMIT (a number; default the core count; 0 is always over, which is
 * the seam the tests of the caller use), GATE_LOAD_WAIT_S (the budget in seconds, default 240; 0 decides at
 * once), GATE_START_LOADED=1 (start anyway after the wait, and say so on every such run). A CI runner, win32
 * (its load average is always 0) and a load that cannot be read are not waited for. Every line starts with
 * `gate load:` so a transcript grep counts them.
 *
 * Usage: node scripts/wait-for-load.mjs <label>   (exit 0 to start, 75 not to)
 */
import { availableParallelism, loadavg } from 'node:os';

import { isEntryPoint } from './is-entry-point.mjs';

export const REFUSED_EXIT_CODE = 75;
const POLL_MS = 5000;
const DEFAULT_BUDGET_S = 240;
// A private buffer nobody notifies: Atomics.wait is a synchronous sleep, so the caller stays synchronous.
const SLEEP_CELL = new Int32Array(new SharedArrayBuffer(4));
const pause = (ms) => {
    Atomics.wait(SLEEP_CELL, 0, 0, ms);
};

const asNumber = (text) => (text === undefined || text.trim() === '' ? Number.NaN : Number(text));

/**
 * Returns `{ ok: true, waitedS }` to start (plus `skipped` with the reason when it did not look at the
 * load), or `{ ok: false, load, limit, waitedS, message }` when the machine stayed over the limit. Every
 * machine read is injected so a test needs no timer.
 */
export const waitForLoad = ({
    label,
    env = process.env,
    platform = process.platform,
    cores = availableParallelism(),
    readLoad = () => loadavg()[0],
    sleep = pause,
    now = () => performance.now(),
    log = console.log
}) => {
    if (env.CI) return { ok: true, waitedS: 0, skipped: 'CI' };
    if (platform === 'win32') return { ok: true, waitedS: 0, skipped: 'win32' };

    let limit = cores;
    if (env.GATE_LOAD_LIMIT !== undefined) {
        const asked = asNumber(env.GATE_LOAD_LIMIT);
        if (Number.isFinite(asked) && asked >= 0) {
            limit = asked;
        } else {
            log(
                `gate load: GATE_LOAD_LIMIT="${env.GATE_LOAD_LIMIT}" is not a number, using ${String(cores)}`
            );
        }
    }
    const asked = asNumber(env.GATE_LOAD_WAIT_S);
    const budgetMs = (Number.isFinite(asked) && asked >= 0 ? asked : DEFAULT_BUDGET_S) * 1000;

    let load = readLoad();
    if (!Number.isFinite(load)) {
        log('gate load: unreadable, not waited');
        return { ok: true, waitedS: 0, skipped: 'unreadable' };
    }
    if (load < limit) return { ok: true, waitedS: 0 };

    const first = load;
    const start = now();
    while (load >= limit && now() - start < budgetMs) {
        sleep(Math.min(POLL_MS, budgetMs - (now() - start)));
        load = readLoad();
        if (!Number.isFinite(load)) {
            log('gate load: unreadable, not waited');
            return { ok: true, waitedS: Math.round((now() - start) / 1000), skipped: 'unreadable' };
        }
    }
    const waitedS = Math.round((now() - start) / 1000);

    if (load < limit) {
        log(
            `gate load: ${first.toFixed(1)} -> ${load.toFixed(1)} after ${String(waitedS)} s (limit ${String(limit)})`
        );
        return { ok: true, waitedS };
    }
    const still = `gate load: ${load.toFixed(1)} still over ${String(limit)} after ${String(waitedS)} s`;
    if (env.GATE_START_LOADED === '1') {
        log(`${still}, STARTED LOADED`);
        return { ok: true, waitedS };
    }
    return {
        ok: false,
        load,
        limit,
        waitedS,
        message: `${still}, ${label} not started. Run it again when the machine is quiet, or start it anyway with GATE_START_LOADED=1.`
    };
};

if (isEntryPoint(import.meta.url)) {
    const result = waitForLoad({ label: process.argv[2] ?? 'gate' });
    if (!result.ok) {
        console.error(result.message);
        process.exitCode = REFUSED_EXIT_CODE;
    }
}
