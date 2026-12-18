/**
 * A vitest worker cap that survives the environment. vitest applies VITEST_MAX_WORKERS after the config
 * and after the `--maxWorkers` flag (vitest/dist/chunks/coverage.*.js: `if (process.env.VITEST_MAX_WORKERS)
 * resolved.maxWorkers = ...`), so a step that carries the flag runs with whatever number a wrapper exported
 * unless the step sets the variable itself. This file mirrors the flag into the variable; it never adds a cap
 * to a step that carries none.
 */

const FLAGS = ['--maxWorkers', '--max-workers'];
const VARIABLE = 'VITEST_MAX_WORKERS';
const WHOLE_NUMBER = /^[1-9]\d*$/;
const VITEST_LAUNCHERS = new Set(['npx', 'pnpm', 'yarn']);

const flagOf = (word) => FLAGS.find((flag) => word === flag || word.startsWith(`${flag}=`));

/** One line for a run that replaces a different inherited value with its own: the gate says it, never silently. */
export const overrideNote = ({ name, inherited, value }) =>
    `gate cap: ${name}=${inherited} was inherited, this run uses ${value} (the step's own worker flag; vitest reads the variable after the flag)`;

/**
 * The last `--maxWorkers` / `--max-workers` value of a command's words (`--flag=n` or `--flag n`), as a
 * number; null when the flag is absent. A value that is not a positive whole number throws.
 */
export const workersFlag = (words) => {
    let value = null;
    words.forEach((word, index) => {
        const flag = flagOf(word);
        if (flag === undefined) return;
        const text = word === flag ? words[index + 1] : word.slice(flag.length + 1);
        if (text === undefined || !WHOLE_NUMBER.test(text)) {
            throw new Error(
                `${flag} must be a positive whole number, got ${JSON.stringify(text ?? '')}`
            );
        }
        value = Number(text);
    });
    return value;
};

/**
 * The environment a vitest run needs so its worker flag holds: `{ env, note }`, `env` empty when the
 * words carry no flag. `note` is set when `env` already holds a different value that the flag now beats.
 */
export const mirroredWorkersEnv = ({ words, env }) => {
    const workers = workersFlag(words);
    if (workers === null) return { env: {}, note: undefined };
    const value = String(workers);
    const inherited = env[VARIABLE];
    return {
        env: { [VARIABLE]: value },
        note:
            inherited !== undefined && inherited !== '' && inherited !== value
                ? overrideNote({ name: VARIABLE, inherited, value })
                : undefined
    };
};

/** The text and words of a step when it runs vitest, else null. A step is `sh -c <text>` or a command with arguments. */
const vitestWords = (step) => {
    if (step.command === 'sh') {
        const text = step.args.at(-1) ?? '';
        return /\bvitest\b/.test(text) ? text.split(/\s+/) : null;
    }
    const base = step.command.split('/').at(-1);
    const runs = base === 'vitest' || (VITEST_LAUNCHERS.has(base) && step.args.includes('vitest'));
    return runs ? [step.command, ...step.args] : null;
};

/**
 * A `mapStep` for the step runner: a vitest step that carries a worker flag and sets no
 * VITEST_MAX_WORKERS of its own gets the variable of the flag's number in its `env`, which the runner lays
 * over the push env. Any other step comes back as it is.
 */
export const capTestWorkers = (step) => {
    const words = vitestWords(step);
    if (words === null) return step;
    if (step.env?.[VARIABLE] !== undefined) return step;
    if (words.some((word) => word.startsWith(`${VARIABLE}=`))) return step;
    const { env } = mirroredWorkersEnv({ words, env: {} });
    return Object.keys(env).length === 0 ? step : { ...step, env: { ...step.env, ...env } };
};
