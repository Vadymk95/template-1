#!/usr/bin/env node
/**
 * docs:check — the mechanical half of doc drift, in seconds, deterministic.
 *
 * Why it exists: on 2026-09-12 an audit found 38 stale, duplicated or misplaced statements in this
 * repo's agent docs twelve days after a "one home per rule" pass, and three independent agent audits
 * produced three different finding sets. About half of those items were mechanical (a path that no
 * longer exists, a script name that changed, a version string, a restated rule, a doc nobody points
 * at, a budget older than the measurements). This script catches THAT half every time, so the
 * reading half can happen less often and on a stable baseline. It is not a replacement for a reader.
 *
 * Checks (each finding is `file:line: message`; exit 1 when any finding exists):
 *   paths      a backticked repo path (starts with a top-level directory git lists, e.g. `src/x.ts`,
 *              `.cursor/brain/MAP.md`) must resolve to a file git lists (tracked, or new and not
 *              ignored) or to a folder holding one, so an emptied folder and an ignored file are
 *              gone, here as on a clean checkout; bare file names, routes, package subpaths and
 *              build output are not judged. A path that ends in `:12`, `:12-20` or `:12:5` is a
 *              finding too, and so is the name of a file at the root (`name.ext:12`; a host with a
 *              port is no file): cite the symbol, a line moves with every edit. The docs read are
 *              the files of DOC_FILES and the .md/.mdc files directly inside each DOC_DIRS folder,
 *              `docs/` included
 *   scripts    a backticked `npm run x` or `family:name` token whose family is one of package.json's
 *              script families must exist in package.json
 *   sentinels  the tier-law sentinel sentences (gate-tiers.json → docs.sentinels) appear only in
 *              AGENTS.md — a copy elsewhere is a restatement, which is how rules go stale in place
 *   memoryImports  CLAUDE.md and AGENTS.md hold no `@path` that Claude Code would import into every
 *              session (a `~/` path, or one naming an existing file), except `@AGENTS.md` in CLAUDE.md
 *   agentsLength  AGENTS.md has at most AGENTS_MAX_LINES (200) lines, counted as an editor shows them
 *   suites     every suite in gate-tiers.json has a `dir`, a `match` (a valid pattern), a `count`
 *              (files or tests) and a `max` that is a positive integer, or it is a finding and not
 *              measured; the browser suite has not outgrown the ceiling, and that
 *              ceiling is not more than twice the measurement; every run prints the measurement
 *              (`suites.e2e: 9 test(s) of 10`), so no suite carries a hand-written `_measured`
 *   tests      no focused test (`.only`, `fit`, `only: true`) lands; a test switched off for good
 *              (a skip, todo, fixme, expected failure or annotation, in the spellings of vitest,
 *              Jest, Playwright and node:test; the list sits above findSwitchedOff) carries
 *              `quarantine until YYYY-MM-DD` and a reason, while a switch an environment decides
 *              (`skipIf(c)`, `test.skip(cond, ...)`, `{ skip: cond }`) needs none. The date is the
 *              first RED day (UTC, not a day later) and may be at most 30 days after today
 *              (QUARANTINE_MAX_DAYS): a quarantine is a short loan, so `until 2099-12-31` is red too
 *   gatelaw    every file `.gatelaw.json` lists keeps the sha256 and mode gatelaw wrote, the AGENTS.md
 *              shared block keeps its sha256, the manifest does not record a `dirty` gatelaw tree; no
 *              manifest is a finding in a template, one printed line in a fork (`.template-origin.json`).
 *              A `scripts/*.test.mjs` the manifest lists as moved still counts for the paths check
 *   versions   "Vitest 5" / "React 19.3" in a doc matches the installed version (package-lock.json)
 *   table      every non-internal package.json script is documented in AGENTS.md or README.md
 *   roles      the command table in AGENTS.md tags a command line with the role it plays by opening
 *              the line's comment with `[<role>]`; the roles are defined once, in the shared block.
 *              Every tag names a defined role and every role not marked optional has a line. A table
 *              with no tag is not judged and prints one note, unless gate-tiers.json
 *              `docs.roleColumn` is "required" (set it once the table carries its roles)
 *   dead       every doc file has an inbound reference (platform-discovered files exempt)
 *   ciSteps    every `run:` step in a PR-triggered workflow is declared in gate-tiers.json §
 *              ci.allowedRunSteps (a check running only in CI, not in `verify`), with a reason
 *   prPermission  a job that runs gitleaks-action in a PR-triggered workflow is granted
 *              `pull-requests: read` (on the job when it has its own `permissions:`, else on the
 *              workflow); a private fork's token does not carry it and the job fails 403
 *   rulesetContexts  every required status check in .github/ruleset.json is produced by a workflow
 *              job (its `name:` or id, plus matrix values) or listed in ci.rulesetContextAllowlist
 *   pointers   a section pointer, `file` § Heading, in any tracked .md/.mdc file (DECISIONS.md
 *              included) must resolve to a heading of that file (rules above checkSectionPointers)
 *   decisions  DECISIONS.md keeps its shape: one index row per entry heading and one entry
 *              heading per row (compared without the `[YYYY-MM]` prefix), and an entry holds at
 *              most DECISION_ENTRY_MAX_LINES lines after its heading (trailing blank lines not
 *              counted; a heading named Index is the table's, not an entry)
 *   chains     `checks.<name>.chain` in gate-tiers.json, the one readable view of what a gate script
 *              runs, equals the chain derived from that script in package.json (the tracer wrapper
 *              unwrapped, `&&` split); a multi-step script without a chain, or a chain for a script
 *              that is not one, is a finding too
 *   flags      the commands of the package.json scripts that are gate checks, or that an `npm run`
 *              step reaches from one (the arguments a step passes after its own `--` included),
 *              keep their strict flags: eslint `--max-warnings 0` (the last value counts), oxlint
 *              `--deny-warnings`, vitest run once (`run`), jest not watching, and
 *              `--passWithNoTests` only inside the iterate chain. A command ends at `&&`, `||`,
 *              `;` or a newline, and what a `node scripts/*.mjs` step spawns is not read. The chain
 *              view cannot judge this: it compares package.json with itself
 *   moments    every label the gate traces (`gate-trace.mjs <label> --` in a package.json script or a
 *              hook) is an `expected` or a `forbidden` label of a moment in gate-tiers.json; skipped
 *              when that file has no `moments`
 *   stageWords every key of `docs.stageWords` is a stage of the `verify*` chains
 *   retelling  no line outside that view retells the gate chain. A line does when it names
 *              RETELLING_MIN_STAGES or more distinct stages (the stage names derived from
 *              package.json plus the words listed in `docs.stageWords`), or when, inside one
 *              sentence, it puts two parts of one script within COMPOSITION_PAIR_GAP_WORDS words of
 *              each other ("a then b", "a + b", "a -> b"), or a script within
 *              COMPOSITION_PART_GAP_WORDS words of one of its own steps ("x = a && b", "x runs a").
 *              The scripts are all multi-step ones in package.json, the parts their steps and
 *              those of the traced entry points among them. It reads every doc line (fenced blocks
 *              and table rows included, DECISIONS.md too), the name and comment lines of the
 *              workflows, the comment lines of `.husky/*` and the prose keys of gate-tiers.json
 *              (`description`, `reason`, `_*`; a JSON escape read as a space), and joins the lines
 *              of a chain wrapped at an arrow. It does not read script comments, issue templates or code, a composition
 *              spread over more words than those windows or over several sentences, or a list
 *              whose lines name fewer stages than the threshold one by one
 *   budget     (report only) the push budget vs the p90 of traced pushes IN THE SAME PHASE; a
 *              missing log or too few rows prints a loud skip, never a silent pass
 *
 * The discipline itself is data in scripts/gate-tiers.json (`docs` block + the `docs:check` entry);
 * this file names no sentinel and no version of its own. History files (DECISIONS.md) are skipped
 * by the scripts, sentinels and versions checks (an entry may quote a script or a sentence as it
 * stood when the decision was taken) and read by the paths check (an evidence link that points
 * nowhere proves nothing), the dead-doc, section-pointer and decisions-shape checks.
 *
 * No check reads a date out of prose: a revisit line carrying a date was read as a deadline and was
 * gamed by rewording. Dates are checked only where they are structured data: `quarantine until` on
 * a skipped test (above), `expires` in scripts/audit-allowlist.json (scripts/audit-gate.mjs) and
 * `reviewBy` in scripts/version-holds.json (scripts/check-version-holds.mjs). Every one of these
 * dates is the first red day (UTC): the day before is green, the day itself is red.
 *
 * Usage: node scripts/docs-check.mjs [--weekly] [--root <dir>]
 *   --weekly  the flag the scheduled Docs workflow passes; it runs the same checks, so a quarantine
 *             that expires while nobody pushes still turns the scheduled run red
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { OUTPUT_LIMIT_BYTES } from './child-output.mjs';
import { readPhase } from './gate-trace.mjs';
import { isEntryPoint } from './is-entry-point.mjs';

export const DOC_FILES = [
    'AGENTS.md',
    'README.md',
    'SECURITY_REQUIREMENTS.md',
    '.github/copilot-instructions.md',
    '.github/pull_request_template.md'
];
export const DOC_DIRS = [
    '.cursor/brain',
    '.cursor/rules',
    '.cursor/docs',
    '.cursor/templates',
    '.claude/commands',
    '.cursor/commands',
    'docs'
];
export const HISTORY_FILES = ['.cursor/brain/DECISIONS.md'];
/** Files a platform discovers by name; nothing needs to point at them. */
export const PLATFORM_DISCOVERED = [
    '.github/pull_request_template.md',
    '.github/copilot-instructions.md',
    'CLAUDE.md',
    'AGENTS.md',
    'README.md'
];
export const SHIM_DIR = '.cursor/commands';
const DOC_EXTENSIONS = new Set(['.md', '.mdc']);
const OUTPUT_DIRS = new Set(['dist', 'build', 'coverage', 'node_modules', '.probe', 'reports']);
const TOKEN_PATTERN = /`([^`\n]+)`/g;
/** Relative markdown link targets, `[text](.cursor/brain/MAP.md#anchor)`; URLs and pure anchors are skipped. */
const LINK_PATTERN = /\]\((?!https?:|mailto:|#)([^)\s#]+)(?:#[^)]*)?\)/g;
const VERSION_PATTERN = /\b([A-Za-z][A-Za-z.]*[A-Za-z])\s+v?(\d+)(?:\.(\d+))?(?:\.(\d+))?\b/g;
const DEFAULT_INTERNAL_SCRIPTS = [':inner$', '^(pre|post)?(install|prepare|publish)$', '^_'];

const isRecord = (value) => typeof value === 'object' && value !== null;

export const listDocFiles = (root) => {
    const files = [];
    for (const file of DOC_FILES) {
        if (existsSync(path.join(root, file))) files.push(file);
    }
    for (const dir of DOC_DIRS) {
        const absolute = path.join(root, dir);
        if (!existsSync(absolute)) continue;
        for (const entry of readdirSync(absolute)) {
            if (
                DOC_EXTENSIONS.has(path.extname(entry)) &&
                statSync(path.join(absolute, entry)).isFile()
            ) {
                files.push(`${dir}/${entry}`);
            }
        }
    }
    return files;
};

/** Backticked tokens with their 1-based line numbers, fenced code blocks skipped. */
export const extractTokens = (text) => {
    const tokens = [];
    let fenced = false;
    text.split('\n').forEach((line, index) => {
        if (line.trimStart().startsWith('```')) {
            fenced = !fenced;
            return;
        }
        if (fenced) return;
        for (const match of line.matchAll(TOKEN_PATTERN)) {
            tokens.push({ token: match[1], line: index + 1 });
        }
        for (const match of line.matchAll(LINK_PATTERN)) {
            tokens.push({ token: match[1], line: index + 1 });
        }
    });
    return tokens;
};

/** First segments of the repo's script names: `verify`, `test`, `lint`, ... */
export const scriptFamilies = (scripts) =>
    new Set(Object.keys(scripts).map((name) => name.split(':')[0]));

/**
 * `:12`, `:12-20` or `:12:5` (line and column) closing a path token or the name of a file at the
 * root: a pointer into a file's lines, which move with every edit.
 */
const LINE_POINTER = /:\d+(?:-\d+|:\d+)?$/;

/**
 * Classify one backticked token. A path is judged only when it is anchored in a tracked top-level
 * directory: `src/pages/<Page>/` (placeholder), `/dev/ui` (a route), `msw/node` (a package
 * subpath), `PageName.tsx` (an example) and `dist/x.html` (build output) are all "other".
 */
export const classifyToken = (rawToken, { topDirs, families }) => {
    const token = rawToken
        .replace(/[:,.]+$/, '')
        .replace(LINE_POINTER, '')
        .replace(/^\.\//, '');
    const npmRun = token.match(/^npm run ([a-z][a-z0-9:-]*)(\*)?/);
    if (npmRun && npmRun[2]) return { kind: 'family', value: npmRun[1] };
    if (npmRun) return { kind: 'script', value: npmRun[1] };
    if (/^[a-z][a-z0-9-]*(:[a-z0-9-]+)+$/.test(token) && families.has(token.split(':')[0])) {
        return { kind: 'script', value: token };
    }
    if (/\s|[<>{}*…|$=;()]/.test(token) || !token.includes('/') || token.startsWith('/')) {
        return { kind: 'other', value: token };
    }
    const top = token.split('/')[0];
    if (topDirs.has(top) && !OUTPUT_DIRS.has(top)) return { kind: 'path', value: token };
    return { kind: 'other', value: token };
};

/**
 * Every file git lists in `root`: tracked, or new and not ignored. Null when git cannot answer, so
 * a caller can fall back to the disk. One call serves the whole run.
 */
export const listRepoFiles = (root) => {
    try {
        return new Set(
            execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
                cwd: root,
                encoding: 'utf8',
                stdio: ['ignore', 'pipe', 'pipe'],
                maxBuffer: 64 * 1024 * 1024
            })
                .split('\0')
                .filter(Boolean)
        );
    } catch {
        return null;
    }
};

/** A folder counts while a file git lists lies under it and is still on disk (a deleted file stays listed until the deletion is staged). */
const holdsListedFile = (root, listed, folder) => {
    const prefix = folder.endsWith('/') ? folder : `${folder}/`;
    for (const file of listed) {
        if (file.startsWith(prefix) && existsSync(path.join(root, file))) return true;
    }
    return false;
};

/**
 * A doc may name a module without its extension (`shared/lib/logger`) or a folder by its index. With
 * `listed` (the files git lists, see listRepoFiles) a file resolves only if git lists it AND it is on
 * disk, and a folder only if it holds such a file: the disk alone answers differently on a machine
 * that kept an emptied folder or an ignored file than on a clean checkout. Without `listed`, the
 * disk decides.
 */
const MODULE_EXTENSIONS = ['', '.ts', '.tsx', '.mjs', '.js', '/index.ts', '/index.tsx'];
export const pathExists = (root, value, listed = null) =>
    MODULE_EXTENSIONS.some((ext) => {
        const target = value + ext;
        if (listed === null || listed.has(target)) return existsSync(path.join(root, target));
        return ext === '' && holdsListedFile(root, listed, target);
    });

/**
 * A file at the repository root, the one place a pointer has no directory (`name.ext:12`), so
 * classifyToken never calls it a path. Like pathExists, a file counts when git lists it and it is on
 * disk, and without a file list the disk alone decides. A name with a slash is no root file, and a
 * folder is no file: a host with a port (`server:3000`) stays alone even where a `server/` folder
 * exists. One stat, never an existence check first: that two-step form is a file-system race.
 */
const isRootFile = (root, name, listed) => {
    if (name.includes('/') || (listed !== null && !listed.has(name))) return false;
    try {
        return statSync(path.join(root, name)).isFile();
    } catch {
        return false;
    }
};

export const checkPathsAndScripts = ({
    docs,
    root,
    scripts,
    topDirs,
    listed = null,
    moved = movedTests(root)
}) => {
    const findings = [];
    const families = scriptFamilies(scripts);
    for (const [file, text] of docs) {
        // A history entry may name a script as it stood when the decision was taken; its paths must resolve.
        const history = HISTORY_FILES.includes(file);
        for (const { token, line } of extractTokens(text)) {
            const { kind, value } = classifyToken(token, { topDirs, families });
            const citesLine = LINE_POINTER.test(token.replace(/[:,.]+$/, ''));
            if (
                citesLine &&
                (kind === 'path' || (kind === 'other' && isRootFile(root, value, listed)))
            ) {
                findings.push(
                    `${file}:${line}: \`${token}\` cites a line number — name the symbol instead, a line moves with every edit`
                );
            }
            if (kind === 'path') {
                if (!pathExists(root, value, listed) && !moved.has(value)) {
                    findings.push(`${file}:${line}: \`${token}\` does not exist in the tree`);
                }
            } else if (
                !history &&
                kind === 'family' &&
                !Object.keys(scripts).some((name) => name.startsWith(value))
            ) {
                findings.push(
                    `${file}:${line}: \`${token}\` names a script family that package.json does not have`
                );
            } else if (!history && kind === 'script' && !(value in scripts)) {
                findings.push(
                    `${file}:${line}: \`${token}\` names an npm script that package.json does not have`
                );
            }
        }
    }
    return findings;
};

export const checkSentinels = ({ docs, sentinels, home = 'AGENTS.md' }) => {
    const findings = [];
    for (const [file, text] of docs) {
        if (file === home || file.startsWith(`${SHIM_DIR}/`) || HISTORY_FILES.includes(file))
            continue;
        text.split('\n').forEach((line, index) => {
            for (const sentinel of sentinels) {
                if (line.includes(sentinel)) {
                    findings.push(
                        `${file}:${index + 1}: restates the tier law ("${sentinel}") — point at ${home} § the gate instead`
                    );
                }
            }
        });
    }
    return findings;
};

/* Claude Code expands an `@path` in CLAUDE.md or AGENTS.md into every session, recursively
   (code.claude.com/docs/en/memory § Import additional files). Its scanner changes between releases,
   so this rule does not copy it: it over-approximates on purpose, and a false flag costs one `@`
   removed from a doc line. Every `@` followed by a non-space run, outside fenced blocks, is a
   candidate (inline code spans count: Claude Code also scans raw list-item text). The run loses a
   `#fragment`, escaped spaces are unescaped, and it is cut where link text closes (`]`) and trimmed
   of Markdown and punctuation edges; a leading `.` or `~` is kept, they open `@.cursor/...` and
   `@~/...`. It is flagged when it starts with `~/` (no committed agent file imports from a home
   folder) or names an existing regular file, absolute or relative to the repo root. The pointer
   convention is a backticked path without `@`; the one allowed import is `@AGENTS.md` in CLAUDE.md. */
const MEMORY_FILES = ['CLAUDE.md', 'AGENTS.md'];
const FENCE = /^\s*(`{3,}(?=[^`]*$)|~{3,})/;
const AT_RUN = /@(?=((?:\\ |\S)+))/g;
const LEADING_EDGE = /^[*_[\]()<>"'`,;:!?]+/;
const TRAILING_EDGE = /[*_~[\]()<>"'`.,;:!?]+$/;

/** The lines with fenced code blocks emptied, so line numbers stay. */
const outsideFences = (text) => {
    let open = '';
    return text.split('\n').map((line) => {
        const fence = FENCE.exec(line)?.[1] ?? '';
        if (open) {
            if (fence[0] === open[0] && fence.length >= open.length) open = '';
            return '';
        }
        open = fence;
        return fence ? '' : line;
    });
};

export const checkMemoryImports = (root) => {
    const findings = [];
    for (const file of MEMORY_FILES) {
        if (!existsSync(path.join(root, file))) continue;
        outsideFences(readFileSync(path.join(root, file), 'utf8')).forEach((line, index) => {
            for (const [, run] of line.matchAll(AT_RUN)) {
                const target = run
                    .split('#')[0]
                    .replaceAll('\\ ', ' ')
                    .split(']')[0]
                    .replace(LEADING_EDGE, '')
                    .replace(TRAILING_EDGE, '');
                const resolved = path.resolve(root, target);
                const imported =
                    target.startsWith('~/') ||
                    (existsSync(resolved) && statSync(resolved).isFile());
                if (!imported || (file === 'CLAUDE.md' && target === 'AGENTS.md')) continue;
                findings.push(
                    `${file}:${index + 1}: "@${target}" is a Claude Code memory import; write the pointer as a path in backticks without "@"`
                );
            }
        });
    }
    return findings;
};

/** Claude Code's memory guidance: a file over 200 lines costs context and lowers adherence. */
export const AGENTS_MAX_LINES = 200;

export const checkAgentsLength = (root) => {
    const file = path.join(root, 'AGENTS.md');
    if (!existsSync(file)) return [];
    const text = readFileSync(file, 'utf8');
    // Lines as an editor shows them, so a person can check the count by hand (`wc -l` misses a last line with no newline).
    const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
    return count > AGENTS_MAX_LINES
        ? [
              `AGENTS.md: ${String(count)} lines, over the cap of ${String(AGENTS_MAX_LINES)} — move depth to .cursor/brain/ or prune a stale line`
          ]
        : [];
};

const GATELAW_MANIFEST = '.gatelaw.json';
const GATELAW_REMEDY = 'edit it in gatelaw, then run `gatelaw sync --to <this repository>`';
const SHARED_BLOCK = /<!-- shared-harness:begin -->\n([\s\S]*?)<!-- shared-harness:end -->/;
const sha256Of = (data) => createHash('sha256').update(data).digest('hex');

/** The manifest gatelaw sync wrote, or null when there is none or it cannot be read. */
const readGatelawManifest = (root) => {
    try {
        return JSON.parse(readFileSync(path.join(root, GATELAW_MANIFEST), 'utf8'));
    } catch {
        return null;
    }
};

/** The tests gatelaw took over; a doc may keep naming them. The paths check reads it from `root`. */
const movedTests = (root) => new Set(readGatelawManifest(root)?.tests ?? []);

/**
 * The files gatelaw synced here must stay as it wrote them: a hand edit of a copy is lost at the next
 * sync, so it is a finding now, where it is cheap. Returns { findings, notes }.
 */
export const checkGatelaw = (root) => {
    const manifest = readGatelawManifest(root);
    if (manifest === null) {
        // A fork may detach on purpose; a template that lost the manifest has lost its gate.
        return existsSync(path.join(root, '.template-origin.json'))
            ? { findings: [], notes: ['gatelaw: detached (no .gatelaw.json)'] }
            : {
                  findings: [
                      `${GATELAW_MANIFEST} is missing or unreadable: run \`gatelaw sync --to <this repository>\` from a clean gatelaw checkout`
                  ],
                  notes: []
              };
    }
    const findings = [];
    if (manifest.commit === 'dirty')
        findings.push(
            `${GATELAW_MANIFEST} records a dirty gatelaw tree: sync again from a clean gatelaw commit`
        );
    for (const [file, { sha256, mode }] of Object.entries(manifest.files ?? {})) {
        const full = path.join(root, file);
        const actual = existsSync(full) && (statSync(full).mode & 0o111 ? '100755' : '100644');
        if (!actual)
            findings.push(
                `${file} is listed in ${GATELAW_MANIFEST} but missing: ${GATELAW_REMEDY}`
            );
        else if (sha256Of(readFileSync(full)) !== sha256)
            findings.push(`${file} differs from its gatelaw copy: ${GATELAW_REMEDY}`);
        else if (actual !== mode)
            findings.push(
                `${file} has mode ${actual}, gatelaw's copy has ${mode}: ${GATELAW_REMEDY}`
            );
    }
    const agents = existsSync(path.join(root, 'AGENTS.md'))
        ? readFileSync(path.join(root, 'AGENTS.md'), 'utf8')
        : '';
    const block = SHARED_BLOCK.exec(agents)?.[1];
    if (block === undefined)
        findings.push(`AGENTS.md has no shared-harness block: ${GATELAW_REMEDY}`);
    else if (sha256Of(block) !== manifest.block?.sha256)
        findings.push(`AGENTS.md shared block differs from the gatelaw copy: ${GATELAW_REMEDY}`);
    return { findings, notes: [] };
};

export const compareVersion = (docMajor, docMinor, installed) => {
    const [major, minor] = installed.split('.');
    if (docMajor !== major) return false;
    if (docMinor !== undefined && docMinor !== minor) return false;
    return true;
};

export const checkVersions = ({ docs, versions, installed }) => {
    const findings = [];
    const names = Object.keys(versions);
    if (names.length === 0) return findings;
    for (const [file, text] of docs) {
        if (HISTORY_FILES.includes(file)) continue;
        text.split('\n').forEach((line, index) => {
            for (const match of line.matchAll(VERSION_PATTERN)) {
                const [, name, major, minor] = match;
                if (!names.includes(name)) continue;
                const current = installed[versions[name]];
                if (!current) continue;
                if (!compareVersion(major, minor, current)) {
                    findings.push(
                        `${file}:${index + 1}: "${name} ${major}${minor ? `.${minor}` : ''}" but ${versions[name]} is ${current}`
                    );
                }
            }
        });
    }
    return findings;
};

export const checkCommandTable = ({
    homeText,
    scripts,
    internalScripts = DEFAULT_INTERNAL_SCRIPTS
}) => {
    const findings = [];
    const internal = internalScripts.map((pattern) => new RegExp(pattern));
    for (const name of Object.keys(scripts)) {
        if (internal.some((pattern) => pattern.test(name))) continue;
        if (!homeText.includes(`\`${name}\``) && !homeText.includes(`npm run ${name}`)) {
            findings.push(
                `AGENTS.md / README.md: script \`${name}\` is documented in neither command table`
            );
        }
    }
    return findings;
};

/* Command roles. The shared block names what a command is for (the iterate command, the gate command),
   never the command, and defines the role names once: a bullet `- **<role>** - ...` (`(optional)` after
   the name when a repo may have none) in the list that follows its `**Command roles.**` paragraph. The
   repo's command table, the fenced list in AGENTS.md outside the block, tags a command line with its role
   by opening the line's comment with `[<role>]`: `npm run x  # [iterate command] ...`. Two-step: a table
   with no tag at all is not judged and prints one note (a repo that has not written its column yet stays
   green); `docs.roleColumn: "required"` in gate-tiers.json turns that note into a finding. Once one line
   is tagged, every tag must name a defined role and every role that is not optional needs a line. */
const ROLES_HEADING = '**Command roles.**';
const ROLE_ITEM = /^- \*\*([A-Za-z][A-Za-z -]*[A-Za-z])\*\*( \(optional\))? - /;
const ROLE_TAG = /^\[([^\]\n]+)\]/;
const COMMENT_START = /\s#\s/;

/** The roles a block defines, in its order: `{ name, optional }`; none when it has no roles list. */
export const definedRoles = (blockText) => {
    const roles = [];
    let heading = false;
    for (const line of blockText.split('\n')) {
        if (line.startsWith(ROLES_HEADING)) heading = true;
        const item = heading ? ROLE_ITEM.exec(line) : null;
        if (item) roles.push({ name: item[1], optional: item[2] !== undefined });
        else if (roles.length > 0 && line.trim() !== '') break;
    }
    return roles;
};

/** The `[<role>]` tags that open the comment of a fenced command line, with their 1-based lines. */
export const taggedRoles = (text) => {
    const tags = [];
    let open = '';
    text.split('\n').forEach((line, index) => {
        const fence = FENCE.exec(line)?.[1] ?? '';
        if (open) {
            if (fence[0] === open[0] && fence.length >= open.length) open = '';
        } else if (fence) {
            open = fence;
        } else {
            return;
        }
        if (!open) return;
        const cut = COMMENT_START.exec(line);
        if (cut === null || line.startsWith('#')) return;
        const tag = ROLE_TAG.exec(line.slice(cut.index + cut[0].length));
        if (tag) tags.push({ role: tag[1].trim(), line: index + 1 });
    });
    return tags;
};

export const checkCommandRoles = ({ agentsText, required = false }) => {
    const none = { findings: [], notes: [] };
    const block = SHARED_BLOCK.exec(agentsText);
    if (block === null) return none;
    const roles = definedRoles(block[1]);
    if (roles.length === 0) return none;
    // The table is everything outside the block; the block's own lines go blank so line numbers hold.
    const outside =
        agentsText.slice(0, block.index) +
        block[0].replace(/[^\n]+/g, '') +
        agentsText.slice(block.index + block[0].length);
    const tags = taggedRoles(outside);
    if (tags.length === 0) {
        const message =
            'AGENTS.md: the command table has no role column (tag a command line with `# [<role>]`; the roles are in the shared block)';
        return required ? { findings: [message], notes: [] } : { findings: [], notes: [message] };
    }
    const findings = [];
    const known = new Set(roles.map(({ name }) => name));
    for (const { role, line } of tags) {
        if (!known.has(role)) {
            findings.push(
                `AGENTS.md:${line}: the role "${role}" is not one the shared block defines (${[...known].join(', ')})`
            );
        }
    }
    const used = new Set(tags.map(({ role }) => role));
    for (const { name, optional } of roles) {
        if (!optional && !used.has(name)) {
            findings.push(
                `AGENTS.md: the shared block defines the role "${name}" and no command line in the table carries it`
            );
        }
    }
    return { findings, notes: [] };
};

/** A Cursor rule with globs or alwaysApply is attached by the editor, so no doc has to point at it. */
const ATTACHED_RULE = /^(globs:\s*(?!\[\]\s*$)\S|alwaysApply:\s*true)/m;

export const checkDeadDocs = ({ docs, extraText = '' }) => {
    const findings = [];
    const entries = [...docs];
    for (const [file, text] of entries) {
        if (PLATFORM_DISCOVERED.includes(file) || file.startsWith(`${SHIM_DIR}/`)) continue;
        if (file.startsWith('.cursor/rules/') && ATTACHED_RULE.test(text)) continue;
        const basename = path.basename(file);
        const referenced = entries.some(
            ([other, text]) => other !== file && (text.includes(file) || text.includes(basename))
        );
        if (!referenced && !extraText.includes(file) && !extraText.includes(basename)) {
            findings.push(
                `${file}: no other doc, script or workflow points at it (dead, or a pointer is missing)`
            );
        }
    }
    return findings;
};

/* Section pointers. The convention across the agent docs is `<file>` § <Heading>: a path (in
   backticks, as a markdown link target, or a plain file name), the section sign, and the heading it
   names. Nothing else checks the heading half, so a pointer outlives the section it names: a pass
   that renames or removes a heading leaves every pointer to it pointing at nothing, and a reader
   (or an agent) lands on the wrong rule or on none.
   What is judged: every `§` outside fenced blocks that follows a path to a tracked .md/.mdc file;
   a path to anything else (a JSON file, a script) is not judged, and a bare `§ 4.1a` with no path
   before it is not judged either (it points inside its own file or at a file named earlier). A `§`
   chained after a pointer by "and", "or", "&", "," or "/" (`api.mdc § 2 and § 4`) inherits that path;
   a path at the end of one line with the `§` opening the next is joined.
   The heading phrase is compared case-insensitively with markdown formatting, quotes and one
   trailing parenthetical removed. A heading answers to its whole text and to its parts: the number
   alone (`4.1a`), the title without the number, and each side of " / ", " - " or ": " (`the gate`
   for `Commands / the gate`). The phrase ends at the first of `;`, `, `, `. `, a dash, an
   unmatched `)` or the line end; a quoted phrase ends at the closing quote; prose that follows a
   whole heading name without punctuation is tolerated (`§ the gate and none of ...`). A
   `A › B` chain needs A to be a heading and B to be a heading under it or a name that appears in
   A's section (a bold lead-in such as `Content variance` is not a heading). A target that is
   named by a bare file name resolves by basename; several matches mean any of them may answer. */
const HEADING_LINE = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const DATE_PREFIX = /^\[\d{4}-\d{2}(?:-\d{2})?\]\s*/;
const NUMBER_PREFIX = /^(\d+(?:\.\d+)*[a-z]?)(?:[.):])?(?=\s|$)/;
const CONNECTOR_END = /(?:\band|\bor|&|,|\/)\s*$/i;
/** The character after a matched name: not the middle of a word or of a number such as 4.1a. */
const NAME_END = /^(?![A-Za-z0-9]|\.[A-Za-z0-9])/;

/** Removes HTML tags until none is left: taking out an inner tag can complete an outer one (`<scr<b>ipt>`). */
const stripTags = (text) => {
    let previous;
    let out = text;
    do {
        previous = out;
        out = out.replace(/<[^<>]*>/g, '');
    } while (out !== previous);
    return out;
};

/** Plain lower-case words: markdown, quotes and dash styles flattened, nothing else removed. */
const flatten = (raw) =>
    stripTags(raw.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'))
        // A tag that never closes (`A <b B`) leaves its `<`: no angle bracket survives.
        .replace(/[<>]/g, '')
        .replace(/[`*~]/g, '')
        .replace(/(?<![A-Za-z0-9])_|_(?![A-Za-z0-9])/g, '')
        .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
        .replace(/[“”"]/g, '')
        .replace(/[‘’]/g, "'")
        .replace(/\s+[–—-]+\s+/g, ' - ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();

/** A heading or pointer phrase as the comparison sees it: flattened, one trailing parenthetical and end punctuation gone. */
export const normalizeHeading = (raw) =>
    flatten(raw)
        .replace(/[.:;,!?]+$/, '')
        .replace(/\s*\([^()]*\)$/, '')
        .replace(/[.:;,]+$/, '')
        .trim();

/** Every name a heading answers to. */
const headingKeys = (flattened) => {
    const normalized = normalizeHeading(flattened);
    const keys = new Set([normalized]);
    const parenthetical = /\(([^()]+)\)\s*[.:;,]*$/.exec(flattened.replace(/[.:;,!?]+$/, ''));
    if (parenthetical) keys.add(normalizeHeading(parenthetical[1]));
    const undated = normalized.replace(DATE_PREFIX, '');
    const numbered = NUMBER_PREFIX.exec(undated);
    const title = numbered ? undated.slice(numbered[0].length).trim() : undated;
    keys.add(undated);
    if (numbered) {
        keys.add(numbered[1]);
        if (title) keys.add(title);
    }
    for (const part of title.split(/ \/ | - |: |; /)) {
        if (part.trim()) keys.add(part.trim());
    }
    return keys;
};

/** Headings outside fenced blocks and front matter, each with its section's line range. */
const collectHeadings = (lines) => {
    const headings = [];
    let inFrontMatter = lines[0]?.trim() === '---';
    lines.forEach((line, index) => {
        if (inFrontMatter) {
            if (index > 0 && line.trim() === '---') inFrontMatter = false;
            return;
        }
        const match = HEADING_LINE.exec(line);
        if (!match) return;
        const keys = headingKeys(flatten(match[2]));
        if (keys.has('')) return;
        headings.push({ level: match[1].length, line: index, end: lines.length, keys });
    });
    headings.forEach((heading, position) => {
        const next = headings.slice(position + 1).find((other) => other.level <= heading.level);
        if (next) heading.end = next.line;
    });
    return headings;
};

/** Cut a pointer phrase where the sentence around it takes over. */
const cutPhrase = (raw) => {
    const text = raw.trimStart();
    const quoted = /^["“]([^"”]+)["”]/.exec(text);
    if (quoted) return quoted[1];
    let depth = 0;
    for (let index = 0; index < text.length; index += 1) {
        const char = text[index];
        const after = text[index + 1] ?? '';
        if (char === '`') {
            const close = text.indexOf('`', index + 1);
            if (close === -1) break;
            index = close;
        } else if (char === '(' || char === '[') {
            depth += 1;
        } else if (char === ')' || char === ']') {
            if (depth === 0) return text.slice(0, index);
            depth -= 1;
        } else if (
            char === ';' ||
            (char === '.' && /\s|^$/.test(after)) ||
            (char === ',' && /\s/.test(after))
        ) {
            return text.slice(0, index);
        } else if (/\s/.test(char) && /^(?:[—–]|--)\s/.test(text.slice(index + 1))) {
            return text.slice(0, index);
        }
    }
    return text;
};

const stripConnector = (phrase) => phrase.replace(CONNECTOR_END, '');

/** The file a pointer's path token names: a list of tracked markdown files, none, or "not judged". */
const resolveTarget = (token, source, files) => {
    const clean = token
        .trim()
        .replace(/^\.\//, '')
        .replace(/[:,]+$/, '');
    if (!clean || /[<>*{}$\s]/.test(clean)) return { skip: true };
    const markdown = /\.mdc?$/.test(clean);
    for (const candidate of [clean, path.posix.join(path.posix.dirname(source), clean)]) {
        const normalized = path.posix.normalize(candidate);
        if (files.has(normalized)) return { files: [normalized] };
    }
    if (!clean.includes('/')) {
        const named = [...files].filter((file) => {
            const base = path.posix.basename(file);
            return base === clean || (!markdown && base.replace(/\.mdc?$/, '') === clean);
        });
        if (named.length > 0) return { files: named };
    }
    return markdown ? { missing: clean } : { skip: true };
};

/** The path token written just before a `§`, with how it was written. */
const pathBefore = (before) => {
    const link = /\[[^\]]*\]\(([^)\s#]+)(?:#[^)]*)?\)[*_]*\s*$/.exec(before);
    if (link) return { token: link[1], form: 'link' };
    const ticks = /`([^`\n]+)`[*_)\]]*\s*$/.exec(before);
    if (ticks) return { token: ticks[1], form: 'ticks' };
    const plain = /(?:^|[\s([])([\w./-]+)\s*$/.exec(before);
    if (plain) return { token: plain[1], form: 'plain' };
    return null;
};

const startsWithName = (text, key) => text.startsWith(key) && NAME_END.test(text.slice(key.length));

/** A heading answers to a name that opens one of its keys (`Cross-engine coverage` for `Cross-engine coverage is opt-in`) or that one of its keys opens (a name followed by prose). */
const answers = (heading, name) =>
    name !== '' &&
    [...heading.keys].some((key) => startsWithName(key, name) || startsWithName(name, key));

/** Does one phrase (and the prose it may carry) resolve to a heading of this file? */
const phraseResolves = ({ headings, lines }, phrase, running) => {
    const [first, ...rest] = flatten(stripConnector(phrase)).split(' › ').map(normalizeHeading);
    if (!first) return true;
    const resolved = headings
        .filter((heading) => answers(heading, first))
        .some((heading) => {
            const section = flatten(lines.slice(heading.line + 1, heading.end).join(' '));
            return rest.every(
                (name) =>
                    headings.some(
                        (other) =>
                            other.line > heading.line &&
                            other.line < heading.end &&
                            answers(other, name)
                    ) || section.includes(name)
            );
        });
    if (resolved || rest.length > 0) return resolved;
    const prose = flatten(running);
    return headings.some((heading) => [...heading.keys].some((key) => startsWithName(prose, key)));
};

export const checkSectionPointers = ({ docs }) => {
    const findings = [];
    const files = new Set(docs.map(([file]) => file));
    const texts = new Map(docs);
    const index = new Map();
    const targetOf = (file) => {
        if (!index.has(file)) {
            const lines = outsideFences(texts.get(file));
            index.set(file, { headings: collectHeadings(lines), lines });
        }
        return index.get(file);
    };
    for (const [file, text] of docs) {
        const lines = outsideFences(text);
        lines.forEach((line, row) => {
            if (!line.includes('§')) return;
            const parts = line.split('§');
            let inherited = null;
            for (let part = 1; part < parts.length; part += 1) {
                const before = parts.slice(0, part).join('§');
                const next = lines[row + 1]?.trim() ?? '';
                const local = parts[part];
                const lineEnds = part === parts.length - 1;
                const extended = lineEnds && next ? `${local} ${next}`.split('§')[0] : local;
                let written = pathBefore(before);
                if (!written && before.trim() === '' && row > 0) {
                    written = pathBefore(lines[row - 1].trimEnd());
                }
                if (written?.form === 'plain' && !/\.mdc?$/.test(written.token)) {
                    if (resolveTarget(written.token, file, files).skip) written = null;
                }
                if (!written && inherited) written = inherited;
                inherited = CONNECTOR_END.test(local.trim()) ? written : null;
                if (!written) continue;
                const target = resolveTarget(written.token, file, files);
                const phrase = cutPhrase(local).trim();
                const shown = stripConnector(phrase).slice(0, 80);
                if (target.skip || (!phrase && !extended.trim())) continue;
                const where = `${file}:${row + 1}`;
                if (target.missing) {
                    if (!target.missing.includes('/') || HISTORY_FILES.includes(file)) {
                        findings.push(
                            `${where}: "${target.missing} § ${shown}" — ${target.missing} is not a tracked markdown file`
                        );
                    }
                    continue;
                }
                const candidates = [
                    [phrase, local],
                    [cutPhrase(extended).trim(), extended]
                ];
                const answered = target.files.some((name) =>
                    candidates.some(([cut, running]) =>
                        phraseResolves(targetOf(name), cut, running)
                    )
                );
                if (!answered) {
                    findings.push(
                        `${where}: "${written.token} § ${shown}" — no heading in ${target.files.join(' or ')} matches`
                    );
                }
            }
        });
    }
    return findings;
};

/**
 * The shape of DECISIONS.md, the file that holds only the decisions true today. Its index is a
 * markdown table before the first entry (under a heading named Index, or none): one row per entry
 * heading and one heading per row, compared as the row repeats it, without the `[YYYY-MM]` prefix
 * and with the words spaced once. An entry is the lines from its `##` heading to the next `##`
 * heading, and holds at most DECISION_ENTRY_MAX_LINES lines after the heading, trailing blank lines
 * not counted. Without the cap an entry grows into the log the file says it is not; without the row
 * check the index stops being the one place that lists what is decided.
 */
export const DECISION_ENTRY_MAX_LINES = 30;
const TABLE_RULE = /^:?-+:?$/;
const entryTitle = (raw) => raw.replace(DATE_PREFIX, '').replace(/\s+/g, ' ').trim();
const isIndexHeading = ({ title }) => title.toLowerCase() === 'index';

/** The data rows of the markdown tables above line `end`: the first cell, its line, header and rule rows left out. */
const indexRows = (lines, end) => {
    const rows = [];
    let inTable = false;
    for (let index = 0; index < end; index += 1) {
        const row = lines[index].trim();
        if (!row.startsWith('|')) {
            inTable = false;
            continue;
        }
        const cells = row
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split(/(?<!\\)\|/)
            .map((cell) => cell.trim());
        if (!inTable) {
            inTable = true;
        } else if (!cells.every((cell) => TABLE_RULE.test(cell))) {
            rows.push({ title: entryTitle(cells[0].replaceAll('\\|', '|')), line: index });
        }
    }
    return rows;
};

export const checkDecisionShape = ({ docs }) => {
    const findings = [];
    for (const [file, text] of docs) {
        if (!HISTORY_FILES.includes(file)) continue;
        const raw = text.split('\n');
        const lines = outsideFences(text);
        const headings = [];
        lines.forEach((line, index) => {
            const match = HEADING_LINE.exec(line);
            if (match?.[1].length === 2)
                headings.push({ line: index, title: entryTitle(match[2]) });
        });
        const found = [];
        headings.forEach((heading, position) => {
            if (isIndexHeading(heading)) return;
            let last = (headings[position + 1]?.line ?? raw.length) - 1;
            while (last > heading.line && raw[last].trim() === '') last -= 1;
            const length = last - heading.line;
            if (length > DECISION_ENTRY_MAX_LINES) {
                found.push({
                    line: heading.line,
                    message: `entry "${heading.title}" runs ${String(length)} lines after its heading, over the cap of ${String(DECISION_ENTRY_MAX_LINES)} — keep what is true today and point at the evidence for the rest`
                });
            }
        });
        const entries = headings.filter((heading) => !isIndexHeading(heading));
        const unmatched = indexRows(lines, entries[0]?.line ?? lines.length);
        for (const entry of entries) {
            const row = unmatched.findIndex(({ title }) => title === entry.title);
            if (row === -1) {
                found.push({
                    line: entry.line,
                    message: `entry "${entry.title}" has no row in the index table — add one that repeats the heading without its [YYYY-MM] prefix`
                });
            } else {
                unmatched.splice(row, 1);
            }
        }
        for (const row of unmatched) {
            found.push({
                line: row.line,
                message: `index row "${row.title}" names no entry — a row repeats an entry heading without its [YYYY-MM] prefix; fix or drop it`
            });
        }
        found.sort((a, b) => a.line - b.line);
        findings.push(
            ...found.map(({ line, message }) => `${file}:${String(line + 1)}: ${message}`)
        );
    }
    return findings;
};

/** Every tracked (or about-to-be-tracked) .md/.mdc file, for the pointer check; the doc lists when git is absent. */
export const listMarkdownFiles = (root, listed = listRepoFiles(root)) => {
    if (listed === null) return listDocFiles(root);
    return [...listed].filter((file) => {
        if (!DOC_EXTENSIONS.has(path.extname(file))) return false;
        const absolute = path.join(root, file);
        return existsSync(absolute) && statSync(absolute).isFile();
    });
};

/** True when a workflow's `on:` trigger includes `pull_request:` (checked before its `jobs:` key). */
export const isPullRequestTriggered = (text) => {
    const jobsAt = text.search(/^jobs:/m);
    const head = jobsAt === -1 ? text : text.slice(0, jobsAt);
    return /^\s*pull_request:/m.test(head);
};

const RUN_LINE = /^(\s*(?:-\s+)?)run:\s*(.+?)\s*$/;
/** A block-scalar header: `run: |`, `run: >`, with an optional chomping/indent indicator. */
const BLOCK_SCALAR = /^[|>][+-]?\d*$/;
const unquote = (value) => value.replace(/^(['"])(.*)\1$/, '$2');
/** The text before a `${{ ... }}` expression, or the whole string when it has none. */
const staticPrefix = (value) => value.split('${{')[0];

/**
 * Every `run:` step in a workflow, with its OWN 1-based line number. A single-line step is one
 * entry; a block scalar (`run: |`/`run: >`) is read line by line — everything indented deeper
 * than the `run:` key itself, stopping at the first blank-trimmed line that is not, or at EOF —
 * because a check added inside a multi-line step is exactly as capable of bypassing the gate as
 * one added as its own step, and a block scalar is the more common way to write a multi-line one.
 */
export const extractRunSteps = (text) => {
    const lines = text.split('\n');
    const steps = [];
    for (let index = 0; index < lines.length; index++) {
        const match = RUN_LINE.exec(lines[index]);
        if (!match) continue;
        const [, indent, value] = match;
        const command = unquote(value);
        if (!BLOCK_SCALAR.test(command)) {
            steps.push({ command, line: index + 1 });
            continue;
        }
        let cursor = index + 1;
        while (cursor < lines.length) {
            const line = lines[cursor];
            if (line.trim() === '') {
                cursor++;
                continue;
            }
            if (line.length - line.trimStart().length <= indent.length) break;
            steps.push({ command: line.trim(), line: cursor + 1 });
            cursor++;
        }
        index = cursor - 1;
    }
    return steps;
};

/**
 * A check that runs only in CI stops a green `verify` from predicting a green pipeline (the gate
 * lied, 2026-07-28, fb36cde). Every `run:` step (single-line or inside a block scalar) in a
 * PR-triggered workflow must be declared in gate-tiers.json § ci.allowedRunSteps (install/tooling
 * steps, and the CI-only lanes the tier law names on purpose), each with a reason; anything else
 * is a check that bypassed the gate.
 */
export const checkCiRunSteps = ({ workflows, allowedRunSteps }) => {
    const findings = [];
    const allowed = new Set(
        allowedRunSteps.map((entry) => (typeof entry === 'string' ? entry : entry.run))
    );
    for (const [file, text] of workflows) {
        if (!isPullRequestTriggered(text)) continue;
        for (const { command, line } of extractRunSteps(text)) {
            if (allowed.has(command)) continue;
            findings.push(
                `${file}:${line}: CI runs "${command}" outside the gate. Put it into verify, or list it in scripts/gate-tiers.json ci.allowedRunSteps with a reason.`
            );
        }
    }
    return findings;
};

const indentOf = (line) => line.length - line.trimStart().length;

/**
 * Whether the `permissions:` key at `index` grants `pull-requests` read or write: the block form
 * (`pull-requests: read|write` one level down) or the blanket `read-all` / `write-all`.
 */
const grantsPullRequestRead = (lines, index) => {
    const value = lines[index]
        .split(':')
        .slice(1)
        .join(':')
        .replace(/\s#.*$/, '')
        .trim();
    if (value === 'read-all' || value === 'write-all') return true;
    for (let cursor = index + 1; cursor < lines.length; cursor++) {
        if (lines[cursor].trim() === '') continue;
        if (indentOf(lines[cursor]) <= indentOf(lines[index])) break;
        if (/^\s*pull-requests:\s*(read|write)\b/.test(lines[cursor])) return true;
    }
    return false;
};

/** The index of a `permissions:` key at exactly `indent` in lines[from, to), or -1. */
const findPermissions = (lines, from, to, indent) => {
    for (let cursor = from; cursor < to; cursor++) {
        if (indentOf(lines[cursor]) === indent && /^\s*permissions:/.test(lines[cursor])) {
            return cursor;
        }
    }
    return -1;
};

const JOBS_KEY = /^jobs:\s*$/;
const FIRST_JOB = /^(\s+)[A-Za-z0-9_-]+:\s*$/;

/**
 * The first job line after the `jobs:` key at `jobsIndex`, as `{ index, indent }`, or null. Blank
 * and comment lines are skipped: a comment between `jobs:` and the first job is normal YAML, and
 * stopping at it made the scans below see no job at all (a gitleaks job without its scope passed).
 */
const firstJobLine = (lines, jobsIndex) => {
    let index = jobsIndex + 1;
    while (
        index < lines.length &&
        (lines[index].trim() === '' || lines[index].trim().startsWith('#'))
    ) {
        index++;
    }
    const match = FIRST_JOB.exec(lines[index] ?? '');
    return match ? { index, indent: match[1].length } : null;
};

/** Every job under the `jobs:` key at `jobsIndex`, as `{ id, index }` (0-based line), in file order. */
const jobStarts = (lines, jobsIndex) => {
    const first = firstJobLine(lines, jobsIndex);
    if (first === null) return [];
    const jobId = new RegExp(`^ {${String(first.indent)}}([A-Za-z0-9_-]+):\\s*$`);
    const starts = [];
    for (let index = jobsIndex + 1; index < lines.length; index++) {
        const match = jobId.exec(lines[index]);
        if (match) starts.push({ id: match[1], index });
    }
    return starts;
};

/** The job ids of one workflow's text: names the composition rule must not read as scripts. */
const workflowJobIds = (text) => {
    const lines = text.split('\n');
    const jobsIndex = lines.findIndex((line) => JOBS_KEY.test(line));
    return jobsIndex === -1 ? [] : jobStarts(lines, jobsIndex).map(({ id }) => id);
};

const GITLEAKS_ACTION = /^\s*(?:-\s*)?uses:\s*gitleaks\/gitleaks-action@/;

/**
 * On a pull request, gitleaks lists the PR's commits through the GitHub API (`pulls/<n>/commits`),
 * which needs `pull-requests: read`. A public repository answers that call without the scope; a
 * private fork does not, so a job can be green in the public template and fail 403 on a fork's
 * first pull request. Every job that runs the action in a PR-triggered workflow must be granted
 * the scope: on the job when it has a `permissions:` block (which replaces the workflow-level one
 * entirely, as GitHub reads it), else on the workflow.
 */
export const checkPullRequestReadPermission = ({ workflows }) => {
    const findings = [];
    for (const [file, text] of workflows) {
        if (!isPullRequestTriggered(text)) continue;
        const lines = text.split('\n');
        const jobsIndex = lines.findIndex((line) => JOBS_KEY.test(line));
        if (jobsIndex === -1) continue;
        const workflowGrant = findPermissions(lines, 0, jobsIndex, 0);
        const workflowGrants = workflowGrant !== -1 && grantsPullRequestRead(lines, workflowGrant);

        const starts = jobStarts(lines, jobsIndex);
        starts.forEach(({ id, index }, position) => {
            const end = starts[position + 1]?.index ?? lines.length;
            const uses = lines.findIndex(
                (line, at) => at > index && at < end && GITLEAKS_ACTION.test(line)
            );
            if (uses === -1) return;
            /* The job's own keys sit at the indent of its first content line, whatever the file's
               indent width is. */
            const first = lines.findIndex(
                (line, at) => at > index && line.trim() !== '' && !line.trim().startsWith('#')
            );
            const own = findPermissions(lines, index + 1, end, indentOf(lines[first]));
            const granted = own === -1 ? workflowGrants : grantsPullRequestRead(lines, own);
            if (granted) return;
            findings.push(
                `${file}:${uses + 1}: job "${id}" runs gitleaks-action on a pull_request trigger without \`pull-requests: read\`; the action lists the pull request's commits through the API and fails 403 in a private fork. Add the scope to that job's permissions.`
            );
        });
    }
    return findings;
};

/**
 * A workflow job's required-status-check context: its `name:` (falling back to the job id) plus
 * " (<matrix values>)" for a matrix job — GitHub's own naming convention. Indentation-based on
 * purpose, dependency-free like the rest of this file: inline `key: [a, b]` and block-list
 * (`key:` then `- value` lines) matrices are both read. Two shapes are deliberately NOT resolved,
 * because GitHub renders them only at runtime: a matrix `include:`/`exclude:` key (the exact
 * combination set depends on how it merges with the rest of the matrix) and a job `name:`
 * carrying a `${{ }}` expression. Both land in `undecidable` instead of `contexts`, with the
 * static part of the name as `base` — the caller exempts any ruleset context that starts with
 * it, rather than only the part that can be rendered without running the workflow.
 */
export const deriveWorkflowContexts = (text) => {
    const lines = text.split('\n');
    const jobsIndex = lines.findIndex((line) => JOBS_KEY.test(line));
    if (jobsIndex === -1) return { contexts: [], undecidable: [] };

    const firstJob = firstJobLine(lines, jobsIndex);
    if (!firstJob) return { contexts: [], undecidable: [] };
    const cursor = firstJob.index;
    const jobIndent = firstJob.indent;
    const fieldDepth = jobIndent + 4;
    const matrixKeyDepth = jobIndent + 12;
    const matrixValueDepth = jobIndent + 16;
    const jobIdPattern = new RegExp(`^ {${String(jobIndent)}}([A-Za-z0-9_-]+):\\s*$`);

    const contexts = [];
    const undecidable = [];
    let job = null;
    let matrixKey = null;

    const flush = () => {
        if (!job) return;
        const rawBase = job.name ?? job.id;
        const base = staticPrefix(rawBase);
        if (job.dynamicMatrix || base !== rawBase) {
            undecidable.push({
                line: job.line,
                id: job.id,
                base,
                reason: base !== rawBase ? 'job name uses an expression' : 'matrix include/exclude'
            });
            return;
        }
        const axes = Object.values(job.matrix);
        if (axes.length === 0) {
            contexts.push(base);
            return;
        }
        const combos = axes.reduce(
            (acc, values) => acc.flatMap((prefix) => values.map((value) => [...prefix, value])),
            [[]]
        );
        contexts.push(...combos.map((combo) => `${base} (${combo.join(', ')})`));
    };

    for (let i = cursor; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim() === '') continue;
        const indent = line.length - line.trimStart().length;
        if (indent < jobIndent) break;

        const jobId = jobIdPattern.exec(line);
        if (jobId) {
            flush();
            job = { id: jobId[1], name: null, matrix: {}, dynamicMatrix: false, line: i + 1 };
            matrixKey = null;
            continue;
        }
        if (!job) continue;
        const content = line.slice(indent);

        if (indent === fieldDepth) {
            const nameField = /^name:\s*(.+?)\s*$/.exec(content);
            if (nameField) job.name = unquote(nameField[1]);
        } else if (indent === matrixKeyDepth) {
            const inline = /^([A-Za-z0-9_-]+):\s*\[(.+)\]\s*$/.exec(content);
            const blockHead = /^([A-Za-z0-9_-]+):\s*$/.exec(content);
            const key = (inline ?? blockHead)?.[1];
            if (key === 'include' || key === 'exclude') {
                job.dynamicMatrix = true;
                matrixKey = null;
            } else if (inline) {
                job.matrix[key] = inline[2].split(',').map((value) => unquote(value.trim()));
                matrixKey = null;
            } else if (blockHead) {
                matrixKey = key;
                job.matrix[key] = [];
            } else {
                matrixKey = null;
            }
            continue;
        } else if (indent === matrixValueDepth && matrixKey) {
            const item = /^-\s+(.+?)\s*$/.exec(content);
            if (item) {
                job.matrix[matrixKey].push(unquote(item[1]));
                continue;
            }
        }
        if (indent <= matrixKeyDepth) matrixKey = null;
    }
    flush();

    return { contexts, undecidable };
};

/**
 * A required status check no workflow produces is Pending forever (6e47f3d, #70: a fork that
 * deletes the CodeQL job, or renames any CI job, gets every pull request blocked with no error).
 * Every `required_status_checks[].context` in .github/ruleset.json must equal a context a workflow
 * job actually produces, or be named in gate-tiers.json § ci.rulesetContextAllowlist with a reason
 * (a check produced by an external app, not this repo's own workflows).
 *
 * A job whose exact context GitHub only renders at runtime (an `include:`/`exclude:` matrix, a
 * `${{ }}` job name) is reported once, loudly, in `notes` — never added to `findings`, because
 * neither a red nor a green here would be grounded in anything this script actually read. Every
 * OTHER context still has to resolve exactly; only the ones that start with that job's own static
 * base name are exempted from the strict comparison.
 */
export const checkRulesetContexts = ({ rulesetText, workflows, allowlist = [] }) => {
    if (!rulesetText) return { findings: [], notes: [] };
    const ruleset = JSON.parse(rulesetText);
    const derived = workflows.map(([file, text]) => [file, deriveWorkflowContexts(text)]);
    const produced = new Set(derived.flatMap(([, { contexts }]) => contexts));
    const undecidable = derived.flatMap(([file, { undecidable: jobs }]) =>
        jobs.map((job) => ({ ...job, file }))
    );
    const allowed = new Set(
        allowlist.map((entry) => (typeof entry === 'string' ? entry : entry.context))
    );
    const statusCheckRule = (ruleset.rules ?? []).find(
        (rule) => rule.type === 'required_status_checks'
    );
    const contexts = (statusCheckRule?.parameters?.required_status_checks ?? []).map(
        (entry) => entry.context
    );
    const lines = rulesetText.split('\n');

    const notes = undecidable.map(
        ({ file, line, id, reason }) =>
            `docs:check: cannot derive the status-check names of ${file}:${line} job ${id} (${reason}) — ruleset contexts for it are not verified`
    );

    const findings = [];
    for (const context of contexts) {
        if (produced.has(context) || allowed.has(context)) continue;
        if (undecidable.some((job) => context.startsWith(job.base))) continue;
        const lineIndex = lines.findIndex((line) => line.includes(`"context": "${context}"`));
        const line = lineIndex === -1 ? 1 : lineIndex + 1;
        findings.push(
            `.github/ruleset.json:${String(line)}: required context "${context}" is produced by no workflow job. Rename the job back, or list the context in scripts/gate-tiers.json ci.rulesetContextAllowlist with a reason.`
        );
    }
    return { findings, notes };
};

/** Test files (`*.test.*`, `*.spec.*`) outside dependencies and build output. */
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;
const SKIPPED_DIRS = new Set([
    'node_modules',
    'dist',
    'build',
    'coverage',
    '.next',
    '.expo',
    '.git',
    '.probe',
    '.atlas',
    '.atlas-android',
    'playwright-report',
    'test-results'
]);
const listFilesRecursively = (dir) => {
    const found = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!SKIPPED_DIRS.has(entry.name)) found.push(...listFilesRecursively(full));
        } else {
            found.push(full);
        }
    }
    return found;
};

export const listTestFiles = (root) => {
    const found = [];
    const walk = (dir) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            if (entry.isDirectory()) {
                if (!SKIPPED_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
            } else if (TEST_FILE.test(entry.name)) {
                found.push(path.relative(root, path.join(dir, entry.name)));
            }
        }
    };
    walk(root);
    return found.sort();
};

/*
 * What a test file switches off. A test is turned off, or turned into one that passes only while it
 * fails, by a modifier on the call that declares it, by a key of its options object, or by a call
 * inside its body. The spellings listed here are read, so none of them is a way round the quarantine
 * rule; what is not read is named after them, and a spelling in neither place is a gap to close:
 *   vitest      .skip .todo .fails .skipIf(c) .runIf(c); { skip, todo, fails, only } in the options
 *   Jest        .skip .todo .failing xit xtest xdescribe, and a table (.each) of each; fit fdescribe
 *   Playwright  .skip .fixme .fail with a title, with no argument or with a constant condition;
 *               test.step.skip; testInfo.skip, fixme and fail; { annotation: { type: 'skip' } } (also
 *               'fixme' and 'fail') in the details of a test or of a describe
 *   node:test   .skip .todo .expectFailure; { skip, todo, expectFailure, only }; t.skip, t.todo
 * A Jest name the file declares for itself (`function fit(`, `const fit =`) is its own helper and is
 * not read; one it imports or destructures still is, because it may be the Jest global.
 * A `.todo` with a title alone is a placeholder for a test nobody wrote and hides no body, so it is
 * not a switch; with a body, on the test context or as an option it is one. In `skip(a, b)` a second
 * argument that is not a string says `a` is a title and `b` its body, whatever `a` looks like.
 * Not read, because no text tells them from ordinary code: a modifier reached through an alias, an
 * options object held in a variable, the skip taken from the test context (a bare `skip()` or
 * `skip(cond, 'note')`, and the `({ skip })` it comes from: whether it switches a test off for good
 * depends on the code around the call, so this check asks for no quarantine date for it), a subtest
 * declared through the test context (node:test's `t.test(name, { skip: true }, fn)`, and the same
 * with `todo` or `expectFailure`: the receiver is a parameter its author named, and `.test(` is also
 * the RegExp method, so only a `test`, `it`, `describe` or `suite` that is not a member of another
 * object declares a test), and the configs (`exclude`, `grep`, `testIgnore`,
 * `--test-skip-pattern`), which are gate files that scripts/check-gate-integrity.mjs lists.
 * That script's label rule is wider than this check: in a test path it lists the context skip too
 * (a bare call, a `{ skip }` binding), so there it reaches a pull request as a labelled decision.
 */

/**
 * Receivers that are surely a test declaration, so `.only`, `.fails`, `.failing` and `.expectFailure`
 * mean what they mean in a runner. A `.todo` on one of them declares a test; on any other receiver
 * (`t`, `ctx`) it marks the test that is running.
 */
const TEST_RECEIVERS = new Set(['test', 'it', 'describe', 'suite']);
/** `.fail` is Playwright's alone: on any other receiver it is an assertion that throws. */
const FAIL_RECEIVERS = new Set(['test', 'testInfo']);
/**
 * The modifiers read, and the receivers each is read on (null: any receiver, because the name means
 * nothing else in a test file).
 */
const MODIFIERS = {
    skip: null,
    todo: null,
    fixme: null,
    skipIf: null,
    runIf: null,
    fail: FAIL_RECEIVERS,
    fails: TEST_RECEIVERS,
    failing: TEST_RECEIVERS,
    expectFailure: TEST_RECEIVERS,
    only: TEST_RECEIVERS
};
/** These never take a condition, so they switch the test off whatever they are given. */
const ALWAYS_OFF = new Set(['fails', 'failing', 'expectFailure']);

const MODIFIER_CALL = new RegExp(String.raw`\.\s*(${Object.keys(MODIFIERS).join('|')})\b`, 'g');
/**
 * What may stand between a modifier and the parenthesis that opens its call: `.each`, `.concurrent`,
 * a second modifier. A backtick opens the call only after `.each` or `.for` (a table written as a
 * template); anywhere else it closes a code span in a comment.
 */
const CHAIN_TAIL = /((?:\.[A-Za-z_$][\w$]*)*)\s*([(`])/y;
const TABLE_CHAIN = /(?:^|\.)(?:each|for)$/;
/** The Jest names that carry the modifier themselves: `xit`, `fdescribe` and a table of either. */
const PREFIXED_CALL = /(?<![\w$.])(xit|xtest|xdescribe|fit|fdescribe)(?=\(|\.(?:each|failing)\b)/g;
/**
 * A Jest name the file declares for itself (`function fit(`, `const fit =`) is that file's helper, not
 * the Jest global, so neither its declaration nor its calls are test declarations. An import or a
 * destructured binding is not read as a declaration: it may be the Jest global, so it stays reported.
 */
const OWN_PREFIXED_NAME =
    /\b(?:function|const|let|var|class)\s+(xit|xtest|xdescribe|fit|fdescribe)\b/g;
/** A call that declares a test or a suite, with the modifiers written before its parenthesis. */
const DECLARATION = /(?<![\w$.])(?:test|it|describe|suite)((?:\.[A-Za-z_$][\w$]*)*)\s*\(/g;
const OPTION_KEY = /(?<![\w$.])(skip|todo|fails|expectFailure|only)\s*:([^,}]*)/g;
const ANNOTATION_KEY = /(?<![\w$.])annotation\s*:\s*/g;
const ANNOTATION_TYPE = /\btype\s*:\s*(['"`])(skip|fixme|fail)\1/;
const QUARANTINE_PATTERN = /quarantined? until (20\d\d-\d\d-\d\d)/i;

const CLOSERS = { '(': ')', '[': ']', '{': '}' };
const COMMENT = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
const TRUTHY_CONSTANT = /^(?:true|1)$/;
const FALSY_CONSTANT = /^(?:false|0|null|undefined)$/;
const STARTS_QUOTED = /^['"`]/;

/**
 * The index just past the token that starts at `start`: a string, a comment, a bracket group with
 * everything nested in it (strings, template literals with their `${}`, comments), or one character.
 */
const endOfToken = (text, start) => {
    const expected = [];
    let index = start;
    while (index < text.length) {
        const char = text[index];
        if (expected.at(-1) === '`') {
            if (char === '\\') index += 1;
            else if (char === '`') expected.pop();
            else if (char === '$' && text[index + 1] === '{') {
                expected.push('}');
                index += 1;
            }
        } else if (char === "'" || char === '"') {
            index += 1;
            while (index < text.length && text[index] !== char && text[index] !== '\n') {
                index += text[index] === '\\' ? 2 : 1;
            }
        } else if (char === '/' && (text[index + 1] === '/' || text[index + 1] === '*')) {
            const line = text[index + 1] === '/';
            const found = text.indexOf(line ? '\n' : '*/', index + 2);
            index = found === -1 ? text.length : found + (line ? 0 : 1);
        } else if (char === '`') {
            expected.push('`');
        } else if (char in CLOSERS) {
            expected.push(CLOSERS[char]);
        } else if (char === expected.at(-1)) {
            expected.pop();
        }
        index += 1;
        if (expected.length === 0) break;
    }
    return Math.min(index, text.length);
};

/** The index past any whitespace and comments that start at `from`. */
const skipTrivia = (text, from) => {
    let index = from;
    while (index < text.length) {
        const comment = text[index] === '/' && (text[index + 1] === '/' || text[index + 1] === '*');
        if (!comment && !/\s/.test(text[index])) break;
        index = comment ? endOfToken(text, index) : index + 1;
    }
    return index;
};

/** The index of the `,` or `)` that ends the argument starting at `from`. */
const endOfArgument = (text, from) => {
    let index = from;
    while (index < text.length && text[index] !== ',' && text[index] !== ')') {
        index = endOfToken(text, index);
    }
    return index;
};

/** The first argument of the call whose parenthesis is at `open`, as source with its comments removed. */
const firstArgument = (text, open) =>
    text
        .slice(open + 1, endOfArgument(text, open + 1))
        .replaceAll(COMMENT, ' ')
        .trim();

/**
 * Whether the call whose parenthesis is at `open` passes, after its first argument, anything but a
 * note. `skip(condition, note)` takes a string; `skip(title, body)` takes a function or a reference
 * to one, so a second argument that is not a string says the first is a title.
 */
const hasBodySecond = (text, open) => {
    const comma = endOfArgument(text, open + 1);
    if (text[comma] !== ',') return false;
    const start = skipTrivia(text, comma + 1);
    const second = text.slice(start, endOfArgument(text, start)).trim();
    return second !== '' && !STARTS_QUOTED.test(second) && second !== 'undefined';
};

/** The identifiers, joined by dots, that stand right before the dot at `dot` (`test.describe`). */
const receiverBefore = (text, dot) => {
    let end = dot;
    while (end > 0 && /\s/.test(text[end - 1])) end -= 1;
    if (text[end - 1] === '?') end -= 1;
    if (text.slice(Math.max(0, end - 11), end) === 'test.info()') return 'test.info';
    let start = end;
    while (start > 0 && /[\w$.]/.test(text[start - 1])) start -= 1;
    return text.slice(start, end).replace(/^\.+/, '');
};

/** Whether `name(argument)` switches the test off for good, rather than when an environment says so. */
const isUnconditional = ({ name, chain, receiver }, text, open) => {
    if (ALWAYS_OFF.has(name)) return true;
    // A chain behind the name (`.each`, `.concurrent`) declares a switched-off test.
    if (chain !== '') return true;
    if (name === 'todo') {
        // A declaration with a title alone is a placeholder for a test nobody wrote and hides no body;
        // with a body, or called on the test context, it lets a failure through.
        return !TEST_RECEIVERS.has(receiver.split('.')[0]) || hasBodySecond(text, open);
    }
    const argument = firstArgument(text, open);
    if (name === 'skipIf') return TRUTHY_CONSTANT.test(argument);
    if (name === 'runIf') return FALSY_CONSTANT.test(argument);
    // A title, no argument or a constant true switches this test off outright; so does any first
    // argument followed by a body, because that is a title.
    return (
        argument === '' ||
        STARTS_QUOTED.test(argument) ||
        TRUTHY_CONSTANT.test(argument) ||
        hasBodySecond(text, open)
    );
};

/** The hit for one `.modifier`, or null when it is a property read, an alias or another object's method. */
const modifierHit = (text, match) => {
    const [dotted, name] = match;
    const receiver = receiverBefore(text, match.index);
    const allowed = MODIFIERS[name];
    if (receiver === '' || (allowed !== null && !allowed.has(receiver.split('.')[0]))) return null;
    CHAIN_TAIL.lastIndex = match.index + dotted.length;
    const tail = CHAIN_TAIL.exec(text);
    if (tail === null || (tail[2] === '`' && !TABLE_CHAIN.test(tail[1]))) return null;
    const label = `.${name}${tail[1]}`;
    if (name === 'only') return { index: match.index, label, focused: true };
    const open = CHAIN_TAIL.lastIndex - 1;
    const unconditional = isUnconditional({ name, chain: tail[1], receiver }, text, open);
    return { index: match.index, label, unconditional };
};

/** An option value that switches the test: a constant true, a reason, a regular expression or an object. */
const optionIsOn = (value) => {
    const clean = value.replaceAll(COMMENT, ' ').trim();
    return TRUTHY_CONSTANT.test(clean) || STARTS_QUOTED.test(clean) || /^[/{]/.test(clean);
};

/** The hits inside one options object: a switching key, and a Playwright annotation of that kind. */
const optionHits = (text, { start, end }) => {
    const source = text.slice(start, end);
    const hits = [];
    for (const match of source.matchAll(OPTION_KEY)) {
        const [, key, value] = match;
        if (!optionIsOn(value)) continue;
        const hit = { index: start + match.index, label: `${key} option` };
        hits.push(key === 'only' ? { ...hit, focused: true } : { ...hit, unconditional: true });
    }
    for (const match of source.matchAll(ANNOTATION_KEY)) {
        const from = match.index + match[0].length;
        if (source[from] !== '{' && source[from] !== '[') continue;
        const type = ANNOTATION_TYPE.exec(source.slice(from, endOfToken(source, from)));
        if (type !== null) {
            hits.push({
                index: start + from + type.index,
                label: `annotation type ${type[2]}`,
                unconditional: true
            });
        }
    }
    return hits;
};

/** The object literals among the first two arguments of the declaring call whose parenthesis is at `open`. */
const optionObjects = (text, open) => {
    const objects = [];
    let index = skipTrivia(text, open + 1);
    for (let position = 0; position < 2; position += 1) {
        if (text[index] === '{') {
            const end = endOfToken(text, index);
            objects.push({ start: index, end });
            index = end;
        } else if (position === 0) {
            index = endOfArgument(text, index);
        } else {
            break;
        }
        index = skipTrivia(text, index);
        if (text[index] !== ',') break;
        index = skipTrivia(text, index + 1);
    }
    return objects;
};

/**
 * Every place a test file switches a test off or focuses one, in source order: `{ index, label,
 * unconditional }` for a switch (unconditional unless an environment decides), `{ index, label,
 * focused: true }` for a focus.
 */
export const findSwitchedOff = (text) => {
    const hits = [];
    for (const match of text.matchAll(MODIFIER_CALL)) {
        const hit = modifierHit(text, match);
        if (hit !== null) hits.push(hit);
    }
    const ownNames = new Set();
    for (const match of text.matchAll(OWN_PREFIXED_NAME)) ownNames.add(match[1]);
    for (const match of text.matchAll(PREFIXED_CALL)) {
        if (ownNames.has(match[1])) continue;
        const hit = { index: match.index, label: match[1] };
        hits.push(
            match[1].startsWith('f') ? { ...hit, focused: true } : { ...hit, unconditional: true }
        );
    }
    for (const match of text.matchAll(DECLARATION)) {
        let open = match.index + match[0].length - 1;
        if (TABLE_CHAIN.test(match[1])) {
            // A table: the cases come first, and the options belong to the call that follows them.
            const next = endOfToken(text, open);
            if (text[next] === '(') open = next;
        }
        for (const object of optionObjects(text, open)) hits.push(...optionHits(text, object));
    }
    return hits.sort((first, second) => first.index - second.index);
};

/** The furthest a quarantine date may sit from today: a quarantine is a short loan, not a parking spot. */
export const QUARANTINE_MAX_DAYS = 30;
const DAY_MS = 86_400_000;
const addDays = (isoDate, days) =>
    new Date(Date.parse(`${isoDate}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * Flaky tests are fixed or quarantined, never silently skipped: an unconditional skip names its
 * reason and an expiry (`quarantine until YYYY-MM-DD`) on the line or the two above; a focused test
 * never lands, because `.only` shrinks the suite for every later run.
 *
 * The date is the first RED day (UTC): the day before is green, the day itself is red. It is also
 * capped: a date more than QUARANTINE_MAX_DAYS (30) days after `today` is red, so a quarantine
 * cannot be parked far out of sight (`until 2099-12-31` passed every layer before the cap).
 */
export const checkQuarantine = ({ tests, today }) => {
    const findings = [];
    const latest = addDays(today, QUARANTINE_MAX_DAYS);
    for (const [file, text] of tests) {
        const lines = text.split('\n');
        for (const hit of findSwitchedOff(text)) {
            const index = text.slice(0, hit.index).split('\n').length - 1;
            const where = `${file}:${index + 1}`;
            if (hit.focused) {
                findings.push(
                    `${where}: a focused test (\`${hit.label}\`) shrinks the suite for everyone — remove it`
                );
                continue;
            }
            if (!hit.unconditional) continue;
            const window = lines.slice(Math.max(0, index - 2), index + 1).join('\n');
            const quarantine = window.match(QUARANTINE_PATTERN);
            if (!quarantine) {
                findings.push(
                    `${where}: an unconditional \`${hit.label}\` needs "quarantine until YYYY-MM-DD" plus the reason (flaky tests are fixed or quarantined, never silently skipped)`
                );
            } else if (quarantine[1] <= today) {
                findings.push(
                    `${where}: quarantine until ${quarantine[1]} has expired (a quarantine date is red ON the date, UTC) — fix the test or re-date it with the reason, at most ${String(QUARANTINE_MAX_DAYS)} days out`
                );
            } else if (quarantine[1] > latest) {
                findings.push(
                    `${where}: quarantine until ${quarantine[1]} is more than ${String(QUARANTINE_MAX_DAYS)} days away (the cap is ${String(QUARANTINE_MAX_DAYS)} days from today, so ${latest} at the latest) — fix the test, or pick an earlier date and re-date it when it falls due`
                );
            }
        }
    }
    return findings;
};

const TEST_CALL = /(?<![.\w])(?:test|it)\s*\(/g;
/** A string literal (kept whole, so a `//` inside a URL stays code) or a line or block comment. */
const STRING_OR_COMMENT =
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;
/** The calls of `test(` and `it(` in the code of a file: a call spelled inside a comment is not one. */
const countTestCalls = (source) =>
    source.replace(STRING_OR_COMMENT, (_match, string) => string ?? ' ').match(TEST_CALL)?.length ??
    0;

/**
 * Ceilings on the browser suite, from `gate-tiers.json` § suites. The suite is counted in invariants,
 * not screens (AGENTS.md § the gate), so it grows slowly by design and a ceiling is how that intent
 * becomes checkable: a suite over its ceiling is a finding, and so is a ceiling more than twice the
 * measurement, because a ceiling that far above the number stops flagging anything.
 */
const SUITE_COUNTS = ['files', 'tests'];

const isNonEmptyString = (value) => typeof value === 'string' && value !== '';

const isValidPattern = (value) => {
    try {
        return isNonEmptyString(value) && new RegExp(value) instanceof RegExp;
    } catch {
        return false;
    }
};

/**
 * What stops a suite from being measured against its ceiling: a comparison with an absent, NaN or
 * string `max` is false both ways, so such a suite would pass for ever without a word.
 */
const suiteShapeProblems = (suite) => {
    if (!isRecord(suite) || Array.isArray(suite)) return ['it is not an object'];
    const problems = [];
    if (!isNonEmptyString(suite.dir)) problems.push('`dir` must be a non-empty folder path');
    if (!isValidPattern(suite.match)) problems.push('`match` must be a valid regular expression');
    if (!SUITE_COUNTS.includes(suite.count)) {
        problems.push(`\`count\` must be one of ${SUITE_COUNTS.join(', ')}`);
    }
    if (!Number.isInteger(suite.max) || suite.max <= 0) {
        problems.push(
            `\`max\` must be a positive integer, got ${JSON.stringify(suite.max) ?? 'nothing'}`
        );
    }
    return problems;
};

const measureSuite = (root, suite) => {
    const dir = path.join(root, suite.dir);
    if (!existsSync(dir)) return null;
    const pattern = new RegExp(suite.match);
    const files = listFilesRecursively(dir).filter((file) => pattern.test(file));
    if (suite.count === 'files') return { measured: files.length, unit: 'file(s)' };
    const calls = files.reduce(
        (total, file) => total + countTestCalls(readFileSync(file, 'utf8')),
        0
    );
    return { measured: calls, unit: 'test(s)' };
};

/** What each suite measures against its ceiling, one line a run (`suites.e2e: 9 test(s) of 10`), so the number is read here and never typed into gate-tiers.json. */
export const suiteNotes = ({ root, suites }) =>
    Object.entries(suites).flatMap(([label, suite]) => {
        if (label.startsWith('_') || suiteShapeProblems(suite).length > 0) return [];
        const result = measureSuite(root, suite);
        if (result === null) return [];
        return [
            `suites.${label}: ${String(result.measured)} ${result.unit} of ${String(suite.max)}`
        ];
    });

export const checkSuiteBudgets = ({ root, suites }) => {
    const findings = [];
    for (const [label, suite] of Object.entries(suites)) {
        if (label.startsWith('_')) continue;
        const problems = suiteShapeProblems(suite);
        if (problems.length > 0) {
            findings.push(
                ...problems.map((problem) => `gate-tiers.json § suites.${label}: ${problem}`)
            );
            continue;
        }
        if ('_measured' in suite) {
            findings.push(
                `gate-tiers.json § suites.${label}._measured: a hand-written measurement goes stale unseen — delete the key; docs:check prints the measurement on every run`
            );
        }
        const result = measureSuite(root, suite);
        if (result === null) {
            findings.push(`gate-tiers.json § suites.${label}: \`${suite.dir}\` does not exist`);
            continue;
        }
        const { measured, unit } = result;
        if (measured > suite.max) {
            findings.push(
                `gate-tiers.json § suites.${label}: ${String(measured)} ${unit} in \`${suite.dir}\` over the ceiling of ${String(suite.max)} — fold the new case into an existing invariant, or raise the ceiling with a measurement and a DECISIONS.md line`
            );
        } else if (suite.max > measured * 2 && measured > 0) {
            findings.push(
                `gate-tiers.json § suites.${label}: the ceiling ${String(suite.max)} is more than twice the ${String(measured)} ${unit} measured in \`${suite.dir}\` — a ceiling that high flags nothing; lower it`
            );
        }
    }
    return findings;
};

export const percentile90 = (values) => {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.ceil(0.9 * sorted.length) - 1)];
};

/** Rows of the tracer log: 8 legacy fields, 9 with the phase column, or 11 with the head and the failed step too. */
export const parseTraceRows = (text) =>
    text
        .split('\n')
        .filter((line) => line.length > 0)
        .map((line) => line.split('\t'))
        .filter((fields) => [8, 9, 11].includes(fields.length))
        .map(([timestamp, label, durationMs, exitCode, , , , , phase, head, failedStep]) => ({
            timestamp,
            label,
            durationMs: Number(durationMs),
            exitCode,
            phase: phase ?? '',
            head: head ?? '',
            failedStep: failedStep ?? ''
        }));

/**
 * THE GATE'S COST IS MEASURED AGAINST ITSELF, NEVER AGAINST A NUMBER SOMEONE ELSE MEASURED.
 *
 * This used to compare p90 with a fixed number of seconds committed in `gate-tiers.json`. That is
 * the wrong shape for a template above all: the number described ONE machine, nothing in the file
 * said which, and every fork inherited a ceiling it might be unable to meet - red from its third
 * push onward, with only two remedies, raise the number or stop looking. The hardware spread is not
 * small: the same two suites measured 5.6x and 10.5x slower on a two-core runner than on the
 * workstation that set these numbers.
 *
 * So there are no seconds in git any more. The gate calibrates a baseline from its OWN first runs,
 * per phase, keeps it in a gitignored file beside the tracer log it already writes, and reports
 * DRIFT against it. What is committed is a ratio and a sample size, which mean the same thing on
 * every machine.
 *
 * The baseline ratchets DOWN by itself, the same shape a lint or type baseline uses: a gate that
 * gets genuinely faster lowers the bar it will be held to next time, with no edit and no decision.
 * It rises only when someone deletes the file, which is the honest way to say "this is the new
 * normal and I mean it".
 *
 * Pure by design: it reads no file and writes none. The caller passes the stored baseline and
 * persists the one this returns, so the arithmetic stays testable without a filesystem.
 */
/** Reads a JSON file that may be absent or half-written; either way the answer is "nothing stored". */
const readJsonOrEmpty = (file) => {
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
        return {};
    }
};

const greenRuns = (rows, label, phase) =>
    rows.filter((row) => row.label === label && row.exitCode === '0' && row.phase === phase);

export const budgetReport = ({
    rows,
    label,
    phase,
    budgetWindow = 0,
    driftRatio = 1.3,
    minRuns = 8,
    baselineMs = null
}) => {
    const successful = greenRuns(rows, label, phase).map((row) => row.durationMs);
    const durations = budgetWindow > 0 ? successful.slice(-budgetWindow) : successful;
    const scope =
        budgetWindow > 0 && successful.length > durations.length
            ? `the last ${String(durations.length)} of ${String(successful.length)} runs`
            : `${String(durations.length)} runs`;

    if (successful.length < minRuns) {
        return {
            kind: 'skip',
            baselineMs,
            message: `budget: CALIBRATING — ${successful.length} of ${minRuns} traced "${label}" runs in phase ${phase} needed before this machine has a baseline of its own`
        };
    }

    const p90 = percentile90(durations);
    const seconds = (p90 / 1000).toFixed(1);

    if (baselineMs === null) {
        return {
            kind: 'ok',
            baselineMs: p90,
            message: `budget: "${label}" calibrated to THIS machine at ${seconds}s in phase ${phase}, from ${scope}. Drift above ${String(driftRatio)}x that is a finding from now on.`
        };
    }

    if (p90 < baselineMs) {
        return {
            kind: 'ok',
            baselineMs: p90,
            message: `budget: "${label}" is faster in phase ${phase} — p90 ${seconds}s over ${scope}, under the ${(baselineMs / 1000).toFixed(1)}s baseline, which now moves down to match`
        };
    }

    if (p90 > baselineMs * driftRatio) {
        return {
            kind: 'warn',
            baselineMs,
            message: `ACT budget: "${label}" p90 is ${seconds}s in phase ${phase} over ${scope}, ${(p90 / baselineMs).toFixed(2)}x this machine's ${(baselineMs / 1000).toFixed(1)}s baseline and past the ${String(driftRatio)}x line — find what grew, or delete .gate-budget.json to accept this as the new normal`
        };
    }

    return {
        kind: 'ok',
        baselineMs,
        message: `budget: "${label}" p90 ${seconds}s in phase ${phase} over ${scope}, ${(p90 / baselineMs).toFixed(2)}x this machine's ${(baselineMs / 1000).toFixed(1)}s baseline`
    };
};

/*
 * The gate chain lives in ONE readable place, `checks.<name>.chain` in scripts/gate-tiers.json, and
 * package.json stays the only definition of what runs. The chain is derived from the script, never
 * typed from memory, and compared; every other file names a script and points at that view. The same
 * steps give the retelling check its stage vocabulary, so the docs are policed against the very
 * chain the gate runs.
 */
const TIERS_FILE = 'scripts/gate-tiers.json';
const GATE_TRACER = /^node scripts\/gate-trace\.mjs\s+\S+\s+--\s+(.+)$/;
const NPM_ALIAS = /^npm run (\S+)$/;
const NPM_STEP = /^npm run (\S+)(?:\s+(.+))?$/;
const NODE_STEP = /^node (?:\S*\/)?([^\s/]+?)\.[cm]?js(?:\s+(.+))?$/;
const ENV_ASSIGNMENTS = /^(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)+/;
const MAX_ALIAS_HOPS = 8;
const CHAIN_ARROW = ' -> ';
/** Fewer stages than this on one line is a mention; this many is a retelling (measured: DECISIONS.md, "The gate chain has one readable home"). */
export const RETELLING_MIN_STAGES = 3;
/** Words that may sit between two parts of one script and still read as "a then b", "a + b", "a behind the b" (measured: DECISIONS.md, "The gate chain has one readable home"). */
export const COMPOSITION_PAIR_GAP_WORDS = 2;
/** Words that may sit between a script and one of its own steps and still read as "x = a && b", "x runs a first" (measured: same entry). */
export const COMPOSITION_PART_GAP_WORDS = 4;

/**
 * The commands a package.json script runs, in order. The tracer wrapper is unwrapped, an
 * `npm run <inner>` hop is followed unless <inner> has an entry of its own in gate-tiers.json (a
 * script that only aliases a registered check stays one step: the target has the chain), and `&&`
 * splits. A script that does not exist has no steps.
 */
export const scriptSteps = ({ scripts, name, registered = new Set() }) => {
    let command = scripts[name];
    for (let hop = 0; typeof command === 'string' && hop < MAX_ALIAS_HOPS; hop += 1) {
        const traced = GATE_TRACER.exec(command);
        const alias = NPM_ALIAS.exec(command);
        if (traced) {
            command = traced[1];
        } else if (alias && !registered.has(alias[1]) && typeof scripts[alias[1]] === 'string') {
            command = scripts[alias[1]];
        } else {
            break;
        }
    }
    return typeof command === 'string'
        ? command
              .split(/\s+&&\s+/)
              .map((step) => step.trim())
              .filter((step) => step.length > 0)
        : [];
};

/** A step as the chain view writes it: a script by its name, a node script by its file stem, else as typed. */
export const stepLabel = (command) => {
    const node = NODE_STEP.exec(command);
    if (node) return node[2] ? `${node[1]} ${node[2]}` : node[1];
    const npm = NPM_STEP.exec(command);
    if (npm) return npm[2] ? `${npm[1]} ${npm[2]}` : npm[1];
    return command;
};

/** The stage a step is: its script, its node script's file stem, or the tool a raw command starts with. */
export const stageName = (command) => {
    const node = NODE_STEP.exec(command);
    if (node) return node[1];
    const npm = NPM_STEP.exec(command);
    if (npm) return npm[1];
    return command.replace(ENV_ASSIGNMENTS, '').split(/\s+/)[0];
};

/** The chain of a script, `a -> b -> c`, or null when it runs fewer than two steps. */
export const deriveChain = (args) => {
    const steps = scriptSteps(args);
    return steps.length >= 2 ? steps.map(stepLabel).join(CHAIN_ARROW) : null;
};

/** `checks.<name>.chain` must equal what package.json runs; a chain script without one, or a chain for a script that is not one, is a finding. */
export const checkGateChains = ({ checks, scripts }) => {
    const registered = new Set(Object.keys(checks));
    const findings = [];
    for (const [name, entry] of Object.entries(checks)) {
        const derived = deriveChain({ scripts, name, registered });
        const written = isRecord(entry) ? entry.chain : undefined;
        if (derived === null && written !== undefined) {
            findings.push(
                `${TIERS_FILE}: checks.${name}.chain is written, but "${name}" in package.json is not a chain of two or more steps — drop it`
            );
        } else if (derived !== null && written === undefined) {
            findings.push(
                `${TIERS_FILE}: checks.${name} runs a chain in package.json but has no chain — add "chain": "${derived}"`
            );
        } else if (derived !== null && written !== derived) {
            findings.push(
                `${TIERS_FILE}: checks.${name}.chain differs from package.json — expected "${derived}"`
            );
        }
    }
    return findings;
};

/** `gate-trace.mjs <label> --`: a command the tracer wraps, in a package.json script or a hook. */
const TRACED_LABEL = /gate-trace\.mjs\s+(\S+)\s+--(?:\s|$)/g;

/**
 * Every label the gate traces (package.json scripts, hook files) is an `expected` or a `forbidden`
 * label of some moment in gate-tiers.json: the report judges a run by the moment that names its
 * label, so a label no moment names is never judged, whatever it costs or when it runs.
 */
export const checkMomentLabels = ({ moments, scripts, hooks }) => {
    const listed = new Set(
        Object.values(moments).flatMap((moment) =>
            isRecord(moment) ? [...(moment.expected ?? []), ...(moment.forbidden ?? [])] : []
        )
    );
    const places = [
        ...Object.entries(scripts).map(([name, command]) => [
            `package.json § scripts.${name}`,
            command
        ]),
        ...hooks.map(([file, text]) => [file, text.replace(/^\s*#.*$/gm, '')])
    ];
    return places.flatMap(([where, text]) =>
        [...String(text).matchAll(TRACED_LABEL)]
            .filter(([, label]) => !listed.has(label))
            .map(
                ([, label]) =>
                    `${TIERS_FILE}: no moment lists "${label}", traced by ${where} — add it to the expected or forbidden list of the moment it belongs to`
            )
    );
};

/** The words of a command; a quoted stretch stays inside its word, so `-t "a b"` and `NAME="a b"` are two words. */
const COMMAND_WORD = /(?:[^\s"']|"(?:[^"\\]|\\.)*"|'[^']*')+/g;
/** What ends a command inside a script: `&&`, `||`, `;` or a newline, but not the same characters inside quotes. */
const COMMAND_END = /"(?:[^"\\]|\\.)*"|'[^']*'|(?<end>&&|\|\||[;\n])/g;
const ASSIGNMENT_WORD = /^[A-Za-z_][A-Za-z0-9_]*=/;
/** Commands that only start another one: `cross-env A=1 vitest`, `env A=1 vitest`, `npx vitest`. */
const LAUNCHERS = new Set(['cross-env', 'env', 'npx']);
/** The verbs of `npm run x` and `npm test` in the spellings npm documents (npm-run, npm-test). */
const NPM_RUN_VERBS = new Set(['run', 'run-script', 'rum', 'urn']);
const NPM_TEST_VERBS = new Set(['test', 'tst', 't']);

/** The commands of one script line, each ended where the shell would end it. */
const splitCommands = (line) => {
    const commands = [];
    let start = 0;
    for (const match of line.matchAll(COMMAND_END)) {
        if (match.groups.end === undefined) continue;
        commands.push(line.slice(start, match.index));
        start = match.index + match[0].length;
    }
    commands.push(line.slice(start));
    return commands.map((command) => command.trim()).filter((command) => command.length > 0);
};

/** The words of a command with what only launches it taken off: `NAME=value` words, then `cross-env`, `env` or `npx` with its flags, as often as they stack. */
const lookThrough = (command) => {
    const words = command.match(COMMAND_WORD) ?? [];
    for (;;) {
        while (ASSIGNMENT_WORD.test(words[0] ?? '')) words.shift();
        if (!LAUNCHERS.has(path.posix.basename(words[0] ?? ''))) return words;
        words.shift();
        while (words[0]?.startsWith('-')) words.shift();
    }
};

/**
 * The script an npm step runs (`npm run x`, `npm run-script x`, `npm test`, `npm t`; npm's own flags
 * such as `--silent` are skipped) and the arguments it hands to that script: the words after its
 * `--`. A flag before the `--` is npm's own and never reaches the script. Null for any other command.
 */
const npmHop = (command) => {
    const words = lookThrough(command);
    if (words[0] !== 'npm') return null;
    const dash = words.indexOf('--');
    const own = (dash === -1 ? words : words.slice(0, dash)).slice(1);
    const [verb, script] = own.filter((word) => !word.startsWith('-'));
    let target;
    if (NPM_TEST_VERBS.has(verb)) target = 'test';
    else if (NPM_RUN_VERBS.has(verb)) target = script;
    if (target === undefined) return null;
    return { script: target, passed: dash === -1 ? [] : words.slice(dash + 1) };
};

/**
 * The commands the gate scripts run, each with the package.json script that holds it and the
 * checks that reach it. Every script counts as registered here, so `scriptSteps` only unwraps the
 * tracer and splits on `&&`; a command also ends at `||`, `;` and a newline (`splitCommands`).
 * Each `npm run` step is followed to its script, and the arguments it passes after its own `--`
 * land where npm puts them, on the end of that script's LAST command (the line npm builds is
 * `<script> <arguments>`, so in `a && b` only `b` takes them). That command is judged as it runs
 * (`judged`) and reported on the step that passes the arguments (`holder`, `command`), the line
 * the reader has to change.
 */
const gateCommands = ({ checks, scripts }) => {
    const literal = new Set(Object.keys(scripts));
    const found = new Map();
    const record = (holder, command, judged, check) => {
        const key = `${holder}\0${command}\0${judged}`;
        if (!found.has(key)) found.set(key, { holder, command, judged, from: new Set() });
        found.get(key).from.add(check);
    };
    for (const check of Object.keys(checks)) {
        const seen = new Set();
        /* `carry` is what the step that led here handed over: the arguments, and that step's script
           and text; null when it handed over none. */
        const visit = (name, carry, depth) => {
            const visited = `${name}\0${carry?.args.join(' ') ?? ''}`;
            if (typeof scripts[name] !== 'string' || seen.has(visited) || depth > MAX_ALIAS_HOPS) {
                return;
            }
            seen.add(visited);
            const steps = scriptSteps({ scripts, name, registered: literal }).flatMap(
                splitCommands
            );
            steps.forEach((step, index) => {
                const takesArgs = carry && index === steps.length - 1;
                const judged = takesArgs ? [step, ...carry.args].join(' ') : step;
                const hop = npmHop(judged);
                if (hop) {
                    const next = { args: hop.passed, holder: name, command: judged };
                    visit(hop.script, hop.passed.length > 0 ? next : null, depth + 1);
                } else if (takesArgs) {
                    record(carry.holder, carry.command, judged, check);
                } else {
                    record(name, step, step, check);
                }
            });
        };
        visit(check, null, 0);
    }
    return [...found.values()];
};

/** The tool a command runs and its arguments; what only launches it (see lookThrough) and the path to a binary are looked through. */
const toolOf = (command) => {
    const words = lookThrough(command);
    return { tool: path.posix.basename(words[0] ?? ''), args: words.slice(1) };
};

/** What a flag ends on, as `--flag=v` or `--flag v` (a tool reads the last one); null when the flag is absent, '' when nothing follows it. */
const lastValue = (args, flag) => {
    let value = null;
    args.forEach((arg, index) => {
        if (arg === flag) value = args[index + 1] ?? '';
        else if (arg.startsWith(`${flag}=`)) value = arg.slice(flag.length + 1);
    });
    return value;
};

const WATCH_FLAG = /^--watch(?:All)?(?:=true)?$/;
const ESLINT_CACHE_FLAG = /^--cache(?:-location|-strategy)?(?:=(?!false$)|$)/;
// vitest reads the variable after its flag; `judged` is read whole because `toolOf` drops an env prefix.
const VITEST_WORKERS_FLAG = /^--(?:maxWorkers|max-workers)(?:=|$)/;
const VITEST_WORKERS_PREFIX = /(?:^|\s)VITEST_MAX_WORKERS=/;
/** Per tool, what a gate command must carry; each rule answers with the problem, or null. */
const STRICT_FLAGS = new Map([
    [
        'eslint',
        (args) => {
            const value = lastValue(args, '--max-warnings');
            if (value === '0') return null;
            return value
                ? `uses --max-warnings ${value} (the last one counts), so a lint warning passes the gate`
                : 'lacks --max-warnings 0, so a lint warning passes the gate';
        }
    ],
    [
        'oxlint',
        (args) =>
            args.includes('--deny-warnings')
                ? null
                : 'lacks --deny-warnings, so a lint warning passes the gate'
    ],
    [
        'vitest',
        (args) =>
            args.includes('run') || args.includes('--run')
                ? null
                : 'is not run-once (`vitest run`), so the gate would start watch mode'
    ],
    [
        'jest',
        (args) =>
            args.some((arg) => WATCH_FLAG.test(arg))
                ? 'runs in watch mode, so the gate would never finish'
                : null
    ]
]);

/**
 * The strict flags of the gate. `checks.<name>.chain` compares package.json with a view derived
 * from package.json, so a flag dropped from the script is dropped from the view the same way and
 * both equality checks pass. This reads the commands themselves: every command of a script that is
 * a gate check, or that an `npm run` step reaches from one, keeps the flags of STRICT_FLAGS, and
 * `--passWithNoTests`, which turns "no test found" into a pass, stays inside the iterate chain
 * (`iterate` is that check's name), and so does an eslint cache (`--cache`, `--cache-location`,
 * `--cache-strategy`): type-aware lint reads other files than the one it judges, so a cached run
 * can replay an old verdict. A vitest worker flag carries a `VITEST_MAX_WORKERS=` prefix in the same step, or an
 * inherited variable beats it. A formatter's cache stays legal; its key holds what its verdict reads. What a `node scripts/*.mjs` step spawns is not read.
 */
export const checkGateFlags = ({ checks, scripts, iterate = 'verify:iter' }) => {
    const findings = [];
    for (const { holder, command, judged, from } of gateCommands({ checks, scripts })) {
        const { tool, args } = toolOf(judged);
        const problems = [STRICT_FLAGS.get(tool)?.(args) ?? null];
        if (args.includes('--passWithNoTests') && [...from].some((check) => check !== iterate)) {
            problems.push(
                `carries --passWithNoTests outside the iterate chain (${iterate}), so a gate that finds no test passes`
            );
        }
        if (
            tool === 'vitest' &&
            args.some((arg) => VITEST_WORKERS_FLAG.test(arg)) &&
            !VITEST_WORKERS_PREFIX.test(judged)
        ) {
            problems.push(
                'carries a worker flag that VITEST_MAX_WORKERS overrides; prefix the step with VITEST_MAX_WORKERS=<n>'
            );
        }
        if (
            tool === 'eslint' &&
            args.some((arg) => ESLINT_CACHE_FLAG.test(arg)) &&
            [...from].some((check) => check !== iterate)
        ) {
            problems.push(
                `carries an eslint cache flag outside the iterate chain (${iterate}), so a gate could replay an old lint verdict`
            );
        }
        for (const problem of problems.filter(Boolean)) {
            findings.push(`package.json § scripts.${holder}: \`${command}\` ${problem}`);
        }
    }
    return findings;
};

/** The traced script a name leads to through `npm run` aliases (`verify` where it only aliases `verify:enterprise` is that one), else null. */
const tracedScript = (scripts, name) => {
    let current = name;
    for (let hop = 0; hop < MAX_ALIAS_HOPS; hop += 1) {
        const command = scripts[current];
        if (typeof command !== 'string') return null;
        if (GATE_TRACER.test(command)) return current;
        const alias = NPM_ALIAS.exec(command);
        if (!alias) return null;
        current = alias[1];
    }
    return null;
};

/** A traced script is a moment's entry point (`verify`, `verify:ci`), not a stage of the gate. */
const isMomentEntry = (scripts, name) => tracedScript(scripts, name) !== null;

/** The stages of the gate: the steps of every `verify*` chain, less the entry points those chains call. */
export const gateStages = ({ checks, scripts }) => {
    const registered = new Set(Object.keys(checks));
    const stages = new Set();
    for (const name of registered) {
        if (!name.startsWith('verify')) continue;
        const steps = scriptSteps({ scripts, name, registered });
        if (steps.length < 2) continue;
        for (const step of steps) {
            const stage = stageName(step);
            if (!isMomentEntry(scripts, stage)) stages.add(stage);
        }
    }
    return stages;
};

/** Words listed under a name that is not a stage would rot silently, so they are findings. */
export const checkStageWords = ({ stages, stageWords }) =>
    Object.keys(stageWords)
        .filter((stage) => !stages.has(stage))
        .map(
            (stage) =>
                `${TIERS_FILE}: docs.stageWords.${stage} names no stage of the verify chains in package.json — rename or drop it`
        );

const normalizePhrase = (text) =>
    text
        .toLowerCase()
        .split(/[\s_:-]+/)
        .filter((word) => word.length > 0)
        .join(' ');
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The phrase as a line spells it: its words joined by any separator, not inside a longer word, a hyphenated compound, another script name, a member (`scripts.build`) or a file name (`smoke.spec.ts`). */
const phrasePattern = (phrase, flags = 'i') =>
    new RegExp(
        `(?<![\\w-]|\\w[:.])${phrase.split(' ').map(escapeRegExp).join('[\\s_:-]+')}(?![\\w-]|:\\w|\\.\\w)`,
        flags
    );

/**
 * What the docs call a stage: each stage's own name (derived from package.json) and the words
 * `docs.stageWords` files under it. The stage names come first, so a listed word never shadows one.
 */
export const gateVocabulary = ({ stages, stageWords = {} }) => {
    const entries = new Map();
    const add = (word, stage) => {
        const phrase = normalizePhrase(word);
        if (phrase.length > 0 && !entries.has(phrase)) {
            entries.set(phrase, { phrase, stage, pattern: phrasePattern(phrase) });
        }
    };
    for (const stage of stages) add(stage, stage);
    for (const [stage, words] of Object.entries(stageWords)) {
        if (!stages.has(stage) || !Array.isArray(words)) continue;
        for (const word of words) add(word, stage);
    }
    return [...entries.values()];
};

/** The distinct stages a text names, however many of their spellings it uses. */
export const stagesNamed = (text, vocabulary) => {
    const named = new Set();
    for (const { stage, pattern } of vocabulary) {
        if (pattern.test(text)) named.add(stage);
    }
    return named;
};

/*
 * Two parts of one script close together are its chain retold, whatever the count: "a then b",
 * "a + b", "a -> b", "x = a && b", "x runs a first". The names are every multi-step script of
 * package.json and each of its steps (build and lint included, not only the stages), plus the
 * words `docs.stageWords` files under a stage. A script's parts are its steps and, for a step that
 * is a traced entry point, that entry's own steps: `verify:ci` brings `verify` and what `verify`
 * runs. A script that runs nothing but a registered check has no steps of its own, and a check no
 * script contains relates to nothing, so neither needs a name of its own. A bare script or step name
 * (`build`, `eslint`) is an ordinary word unless the doc puts it in code or chains it to its sibling
 * with `&&` or an arrow; a word the docs file under a stage is strong only when no script or step
 * spells it, and it never stands for a script on the script side of a script-and-part pair.
 */

/** Every multi-step script of package.json, by name, with the stage each step is: the scripts a doc can compose. */
export const scriptChains = ({ checks, scripts }) => {
    const registered = new Set(Object.keys(checks));
    const chains = new Map();
    for (const name of Object.keys(scripts)) {
        const steps = scriptSteps({ scripts, name, registered });
        if (steps.length >= 2) chains.set(name, steps.map(stageName));
    }
    return chains;
};

/** What each script in `chains` is made of: its steps, and those of every traced entry point among them, as deep as that goes. */
export const chainParts = ({ chains, scripts }) => {
    const reach = (name, seen) => {
        const parts = new Set();
        for (const stage of chains.get(name) ?? []) {
            parts.add(stage);
            const traced = tracedScript(scripts, stage);
            if (traced !== null && !seen.has(traced)) {
                seen.add(traced);
                for (const inner of reach(traced, seen)) parts.add(inner);
            }
        }
        return parts;
    };
    return new Map([...chains.keys()].map((name) => [name, reach(name, new Set())]));
};

/**
 * The names a doc can compose, as `{ phrase, names, own, strong, pattern }` per spelling, and the
 * parts of each script. `names` is every name a spelling can stand for; `own` only those it is by
 * its own right (a script's or a step's own name), so a word the docs file under a stage is in
 * `names` alone. A spelling is strong when it has a separator (`verify:ci`) or is a filed word no
 * script or step spells; a bare script or step name (`build`, `eslint`) is an ordinary word until
 * the doc puts it in code, and a listed word never changes that: the own names come first.
 * `jobIds` are the job ids of the repository's workflows: a workflow names its jobs `build` and
 * `verify` too, and "the `verify` job" is the job, not the script (see isJobMention).
 */
export const compositionModel = ({ checks, scripts, stages, stageWords = {}, jobIds = [] }) => {
    const chains = scriptChains({ checks, scripts });
    const entries = new Map();
    const add = (word, name, declared) => {
        const phrase = normalizePhrase(word);
        if (phrase.length === 0) return;
        let entry = entries.get(phrase);
        if (entry === undefined) {
            entry = {
                phrase,
                names: new Set(),
                own: new Set(),
                strong: declared || phrase.includes(' '),
                pattern: phrasePattern(phrase, 'gi')
            };
            entries.set(phrase, entry);
        }
        entry.names.add(name);
        if (!declared) entry.own.add(name);
    };
    for (const name of chains.keys()) add(name, name, false);
    for (const steps of chains.values()) {
        for (const stage of steps) add(stage, stage, false);
    }
    for (const [stage, words] of Object.entries(stageWords)) {
        if (!stages.has(stage) || !Array.isArray(words)) continue;
        for (const word of words) add(word, stage, true);
    }
    return {
        parts: chainParts({ chains, scripts }),
        vocabulary: [...entries.values()],
        jobIds: new Set(jobIds.map((id) => id.toLowerCase()))
    };
};

const WORD = /[\p{L}\p{N}]+/gu;
const SENTENCE_BREAK = /[.;?!]\s/g;
const NPM_RUN_BEFORE = /npm run\s+$/i;
/** What a doc writes between two parts to chain them: the `&&` package.json composes with, and an arrow like the chain view's. */
const COMPOSING_OPERATOR = /&&|->|→/;
const JOB_WORD_BEFORE = /(?<![\p{L}\p{N}])jobs?[\s`'"*_()-]*$/iu;
const JOB_WORD_AFTER = /^[\s`'"*_()-]*jobs?(?![\p{L}\p{N}])/iu;
const wordsIn = (text) => (text.match(WORD) ?? []).length;

/** The `[from, to)` spans between paired backticks. */
const codeSpans = (text) => {
    const spans = [];
    let open = -1;
    for (let index = 0; index < text.length; index += 1) {
        if (text[index] !== '`') continue;
        if (open === -1) {
            open = index;
        } else {
            spans.push([open, index + 1]);
            open = -1;
        }
    }
    return spans;
};
const inSpans = (spans, position) => spans.some(([from, to]) => position >= from && position < to);

/**
 * A mention spelled as a job id of a workflow, with the word `job` or `jobs` right next to it (one
 * word either side, inside the sentence): the job, not a script of the same name.
 */
const isJobMention = (text, start, end, jobIds) =>
    jobIds.has(text.slice(start, end).toLowerCase()) &&
    (JOB_WORD_BEFORE.test(text.slice(0, start)) || JOB_WORD_AFTER.test(text.slice(end)));

/**
 * The names a text mentions, left to right, the longest spelling where two overlap. Names with
 * nothing but whitespace between them are one unit (`vite build`, `coverage audit`); a unit is
 * strong when any of its names is, and has the own names of all.
 */
const compositionUnits = (text, spans, vocabulary, jobIds) => {
    const found = [];
    for (const { pattern, names, own, strong } of vocabulary) {
        for (const match of text.matchAll(pattern)) {
            const start = match.index;
            if (isJobMention(text, start, start + match[0].length, jobIds)) continue;
            found.push({
                start,
                end: start + match[0].length,
                names,
                own,
                strong: strong || inSpans(spans, start) || NPM_RUN_BEFORE.test(text.slice(0, start))
            });
        }
    }
    found.sort((a, b) => a.start - b.start || b.end - a.end);
    const units = [];
    for (const mention of found) {
        const last = units.at(-1);
        if (last !== undefined && mention.start < last.end) continue;
        if (last !== undefined && text.slice(last.end, mention.start).trim() === '') {
            last.end = mention.end;
            last.names = new Set([...last.names, ...mention.names]);
            last.own = new Set([...last.own, ...mention.own]);
            last.strong = last.strong || mention.strong;
        } else {
            units.push({ ...mention });
        }
    }
    return units;
};

/**
 * A script (strong in the text) and one of its own parts, named by another unit. The script is read
 * by its own name only: a word filed under it never stands for it here. A part is never the script.
 */
const isScriptWithPart = (script, other, parts) =>
    script.strong &&
    [...script.own].some(
        (name) =>
            parts.has(name) &&
            [...other.names].some((part) => part !== name && parts.get(name).has(part))
    );

/** Two units with no name in common that are parts of one script. */
const areSiblingParts = (first, second, parts) =>
    ![...first.names].some((name) => second.names.has(name)) &&
    [...parts.values()].some(
        (members) =>
            [...first.names].some((name) => members.has(name)) &&
            [...second.names].some((name) => members.has(name))
    );

/**
 * The first composition in a text, as the two units it names, or null: two parts of one script at
 * most COMPOSITION_PAIR_GAP_WORDS apart (one of them strong, or chained by an operator), or a strong
 * script and one of its own parts at most COMPOSITION_PART_GAP_WORDS apart, inside one sentence.
 */
export const findComposition = (text, { parts, vocabulary, jobIds = new Set() }) => {
    const spans = codeSpans(text);
    const units = compositionUnits(text, spans, vocabulary, jobIds);
    const breaks = [...text.matchAll(SENTENCE_BREAK)]
        .map((match) => match.index)
        .filter((position) => !inSpans(spans, position));
    const sentenceOf = (unit) => breaks.filter((position) => position < unit.start).length;
    for (let first = 0; first < units.length; first += 1) {
        for (let second = first + 1; second < units.length; second += 1) {
            const a = units[first];
            const b = units[second];
            if (sentenceOf(a) !== sentenceOf(b)) break;
            const gap = wordsIn(text.slice(a.end, b.start));
            if (gap > COMPOSITION_PART_GAP_WORDS) break;
            const paired =
                gap <= COMPOSITION_PAIR_GAP_WORDS &&
                (a.strong || b.strong || COMPOSING_OPERATOR.test(text.slice(a.end, b.start))) &&
                areSiblingParts(a, b, parts);
            if (paired || isScriptWithPart(a, b, parts) || isScriptWithPart(b, a, parts)) {
                return { first: text.slice(a.start, a.end), second: text.slice(b.start, b.end) };
            }
        }
    }
    return null;
};

const CONTINUES_AFTER = /(?:→|->)\s*$/;
const CONTINUES_BEFORE = /^[\s#/*>]*(?:→|->)/;

/**
 * A line, outside the chain view, that names RETELLING_MIN_STAGES or more distinct stages is the
 * gate chain retold by hand, and it goes stale in place; so is one that composes two parts of one
 * script (`composition`, see findComposition). Lines of one chain wrapped at an arrow are read as
 * one, and the finding sits on the first. `sources` is `[{ file, lines: [{ line, text }] }]`.
 */
export const checkChainRetelling = ({
    sources,
    vocabulary,
    composition = null,
    minStages = RETELLING_MIN_STAGES
}) => {
    const findings = [];
    for (const { file, lines } of sources) {
        let group = [];
        const flush = () => {
            if (group.length === 0) return;
            const text = group.map((entry) => entry.text).join(' ');
            const where = `${file}:${group[0].line}`;
            if (stagesNamed(text, vocabulary).size >= minStages) {
                findings.push(`${where}: retells the gate chain — point at ${TIERS_FILE} instead`);
            } else {
                const composed = composition === null ? null : findComposition(text, composition);
                if (composed !== null) {
                    findings.push(
                        `${where}: composes the gate (${composed.first} with ${composed.second}) — point at ${TIERS_FILE} instead`
                    );
                }
            }
            group = [];
        };
        for (const entry of lines) {
            const previous = group.at(-1);
            const joined =
                previous !== undefined &&
                entry.line === previous.line + 1 &&
                (CONTINUES_AFTER.test(previous.text) || CONTINUES_BEFORE.test(entry.text));
            if (!joined) flush();
            group.push(entry);
        }
        flush();
    }
    return findings;
};

const COMMENT_LINE = /^\s*#/;
const WORKFLOW_NAME = /^\s*(?:-\s+)?name:/;
const TIERS_PROSE = /^\s*"(?:_[^"]*|description|reason)":\s*"/;
/** A JSON escape (`\u00b7`, `\"`) is no word of the prose it sits in: read as a space, not as a stray word. */
const JSON_ESCAPE = /\\(?:u[0-9a-fA-F]{4}|.)/g;

/** The lines the retelling check reads, per file: see the header for what is in and what is out. */
export const retellingSources = ({ docs, workflows, hooks, tiersText }) => {
    const numbered = (text) =>
        text.split('\n').map((line, index) => ({ line: index + 1, text: line }));
    const only = (text, test) => numbered(text).filter((entry) => test(entry.text));
    return [
        ...docs.map(([file, text]) => ({ file, lines: numbered(text) })),
        ...workflows.map(([file, text]) => ({
            file,
            lines: only(text, (line) => COMMENT_LINE.test(line) || WORKFLOW_NAME.test(line))
        })),
        ...hooks.map(([file, text]) => ({
            file,
            lines: only(text, (line) => COMMENT_LINE.test(line))
        })),
        {
            file: TIERS_FILE,
            lines: only(tiersText, (line) => TIERS_PROSE.test(line)).map(({ line, text }) => ({
                line,
                text: text.replace(JSON_ESCAPE, ' ')
            }))
        }
    ];
};

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

const installedVersions = (root) => {
    const lock = readJson(path.join(root, 'package-lock.json')).packages ?? {};
    const versions = {};
    for (const [key, entry] of Object.entries(lock)) {
        if (
            key.startsWith('node_modules/') &&
            key.split('node_modules/').length === 2 &&
            entry.version
        ) {
            versions[key.slice('node_modules/'.length)] = entry.version;
        }
    }
    const nvmrc = path.join(root, '.nvmrc');
    if (existsSync(nvmrc)) versions.node = readFileSync(nvmrc, 'utf8').trim().replace(/^v/, '');
    return versions;
};

/**
 * The files git tracks that are on disk. git lists a deleted file until the deletion is staged, and
 * a lane may not stage, so a reader that opens every listed path would crash on ENOENT.
 */
const trackedFiles = (root) => {
    try {
        return execFileSync('git', ['ls-files'], {
            cwd: root,
            encoding: 'utf8',
            maxBuffer: OUTPUT_LIMIT_BYTES,
            stdio: ['ignore', 'pipe', 'pipe']
        })
            .split('\n')
            .filter((line) => line.length > 0 && existsSync(path.join(root, line)));
    } catch {
        return [];
    }
};

export const run = ({ root, today }) => {
    const tiersText = readFileSync(path.join(root, TIERS_FILE), 'utf8');
    const tiers = JSON.parse(tiersText);
    const docsConfig = isRecord(tiers.docs) ? tiers.docs : {};
    const scripts = readJson(path.join(root, 'package.json')).scripts ?? {};
    const docs = listDocFiles(root).map((file) => [
        file,
        readFileSync(path.join(root, file), 'utf8')
    ]);
    const tracked = trackedFiles(root);
    const listed = listRepoFiles(root);
    const topDirs = new Set(
        [...(listed ?? [])].filter((file) => file.includes('/')).map((file) => file.split('/')[0])
    );
    const homeText = docs
        .filter(([file]) => file === 'AGENTS.md' || file === 'README.md')
        .map(([, text]) => text)
        .join('\n');
    const workflowFiles = tracked.filter(
        (file) => file.startsWith('.github/workflows/') && file.endsWith('.yml')
    );
    const workflows = workflowFiles.map((file) => [
        file,
        readFileSync(path.join(root, file), 'utf8')
    ]);
    const rulesetPath = path.join(root, '.github/ruleset.json');
    const rulesetText = existsSync(rulesetPath) ? readFileSync(rulesetPath, 'utf8') : null;
    const workflowText = tracked
        .filter(
            (file) =>
                file.startsWith('.github/workflows/') ||
                file === 'package.json' ||
                file === '.gitignore'
        )
        .map((file) => readFileSync(path.join(root, file), 'utf8'))
        .join('\n');
    const hooks = tracked
        .filter((file) => /^\.husky\/[^/]+$/.test(file))
        .map((file) => [file, readFileSync(path.join(root, file), 'utf8')]);
    const checks = isRecord(tiers.checks) ? tiers.checks : {};
    const stageWords = isRecord(docsConfig.stageWords) ? docsConfig.stageWords : {};
    const stages = gateStages({ checks, scripts });
    const ciConfig = isRecord(tiers.ci) ? tiers.ci : {};
    const rulesetCheck = checkRulesetContexts({
        rulesetText,
        workflows,
        allowlist: ciConfig.rulesetContextAllowlist ?? []
    });
    const roles = checkCommandRoles({
        agentsText: docs.find(([file]) => file === 'AGENTS.md')?.[1] ?? '',
        required: docsConfig.roleColumn === 'required'
    });
    const notes = [...rulesetCheck.notes, ...roles.notes];
    /* Without a file list topDirs is empty, so no token is read as a path and the path and
       line-pointer checks judge nothing, bar a pointer into a file at the root, which the disk
       alone still answers. Say so, and keep the summary from claiming the check; the run does not
       fail on the missing list (CI always has git, a tarball does not). */
    const skipped = listed === null ? ['paths'] : [];
    if (listed === null) {
        notes.unshift(
            'paths: SKIPPED — git could not list the files here (no .git, or a broken repository), so the path checks and line pointers into nested paths did not run; a line pointer into a file at the root is still judged, by what is on disk'
        );
    }

    const findings = [
        ...checkPathsAndScripts({ docs, root, scripts, topDirs, listed }),
        ...checkSentinels({ docs, sentinels: docsConfig.sentinels ?? [] }),
        ...checkMemoryImports(root),
        ...checkAgentsLength(root),
        ...checkVersions({
            docs,
            versions: docsConfig.versions ?? {},
            installed: installedVersions(root)
        }),
        ...checkCommandTable({
            homeText,
            scripts,
            internalScripts: [...DEFAULT_INTERNAL_SCRIPTS, ...(docsConfig.internalScripts ?? [])]
        }),
        ...roles.findings,
        ...checkDeadDocs({ docs, extraText: workflowText }),
        ...checkSectionPointers({
            docs: listMarkdownFiles(root, listed).map((file) => [
                file,
                readFileSync(path.join(root, file), 'utf8')
            ])
        }),
        ...checkDecisionShape({ docs }),
        ...checkCiRunSteps({ workflows, allowedRunSteps: ciConfig.allowedRunSteps ?? [] }),
        ...checkPullRequestReadPermission({ workflows }),
        ...rulesetCheck.findings,
        ...checkGateChains({ checks, scripts }),
        ...checkGateFlags({
            checks,
            scripts,
            iterate: tiers.moments?.iterate?.expected?.[0] ?? 'verify:iter'
        }),
        ...checkStageWords({ stages, stageWords }),
        ...checkChainRetelling({
            sources: retellingSources({ docs, workflows, hooks, tiersText }),
            vocabulary: gateVocabulary({ stages, stageWords }),
            composition: compositionModel({
                checks,
                scripts,
                stages,
                stageWords,
                jobIds: workflows.flatMap(([, text]) => workflowJobIds(text))
            })
        })
    ];
    const tests = listTestFiles(root).map((file) => [
        file,
        readFileSync(path.join(root, file), 'utf8')
    ]);
    findings.push(...checkQuarantine({ tests, today }));
    if (tiers.suites) {
        findings.push(...checkSuiteBudgets({ root, suites: tiers.suites }));
        notes.push(...suiteNotes({ root, suites: tiers.suites }));
    }
    if (isRecord(tiers.moments)) {
        findings.push(...checkMomentLabels({ moments: tiers.moments, scripts, hooks }));
    } else {
        skipped.push('moment labels');
    }

    const pushLabel = tiers.moments?.push?.expected?.[0] ?? 'verify:push';

    const logPath = path.join(root, '.gate-trace.log');
    const rows = existsSync(logPath) ? parseTraceRows(readFileSync(logPath, 'utf8')) : [];
    // The tracer's own rule, so the key matches the phase column the push wrote.
    const phase = readPhase(root);
    /* One baseline cannot serve both phases: phase 0 skips the heavy stages, so its push is a
       different measurement from the full chain. The stored file is keyed by label AND phase. */
    const pushMoment = tiers.moments?.push ?? {};
    const budgetWindow = pushMoment.budgetWindow ?? 0;
    const driftRatio = pushMoment.budgetDriftRatio ?? 1.3;
    const minRuns = pushMoment.budgetBaselineMinRuns ?? 8;
    /* Beside the tracer log it reads, and gitignored for the same reason: what the gate costs is a
       property of THIS machine, not of the template, so a fork calibrates itself instead of
       inheriting a ceiling it may be unable to meet. */
    const baselinePath = path.join(root, '.gate-budget.json');
    /* Read and catch, never check-then-read: the two-step form is a file-system race, and CodeQL
       says so out loud (js/file-system-race, high). It also folds in the case the check never
       handled - a file left half-written by an interrupted run - and both mean the same thing here,
       which is that this machine has no baseline yet. Neither is worth failing a docs check for. */
    const storedBaselines = readJsonOrEmpty(baselinePath);
    const baselineKey = `${pushLabel}@${phase}`;
    const baselineMs = storedBaselines[baselineKey] ?? null;
    const budget =
        rows.length === 0
            ? {
                  kind: 'skip',
                  baselineMs,
                  message:
                      'budget: SKIPPED — no .gate-trace.log here (CI never has one; locally, run a push first)'
              }
            : budgetReport({
                  rows,
                  label: pushLabel,
                  phase,
                  budgetWindow,
                  driftRatio,
                  minRuns,
                  baselineMs
              });

    if (budget.baselineMs !== null && budget.baselineMs !== baselineMs) {
        writeFileSync(
            baselinePath,
            `${JSON.stringify({ ...storedBaselines, [baselineKey]: budget.baselineMs }, null, 4)}\n`
        );
    }

    return { findings, budget, notes, skipped };
};

/** What a run without a finding vouches for, as its summary line names it; `run` lists the ones it skipped. */
const SUMMARY_CHECKS = [
    'paths',
    'scripts',
    'sentinels',
    'versions',
    'command tables',
    'dead docs',
    'section pointers',
    'decisions shape',
    'quarantines',
    'suite ceilings',
    'agent-memory imports',
    'agents length',
    'gate chains',
    'gate flags',
    'moment labels'
];

const main = () => {
    const argv = process.argv.slice(2);
    const rootFlag = argv.indexOf('--root');
    const root = rootFlag === -1 ? process.cwd() : path.resolve(argv[rootFlag + 1]);
    const weekly = argv.includes('--weekly');
    const today = new Date().toISOString().slice(0, 10);
    const { findings, budget, notes, skipped } = run({ root, today });
    const gatelaw = checkGatelaw(root);
    findings.push(...gatelaw.findings);
    notes.push(...gatelaw.notes);

    console.log(`docs:check${weekly ? ' (weekly)' : ''}`);
    // A line that asks a person to act starts at the margin, so a scan for `ACT` finds it.
    console.log(budget.message.startsWith('ACT ') ? budget.message : `  ${budget.message}`);
    for (const note of notes) console.log(`  ${note}`);
    for (const finding of findings) console.log(`  ✖ ${finding}`);
    if (findings.length === 0) {
        const vouched = SUMMARY_CHECKS.filter((check) => !skipped.includes(check));
        console.log(`  ✔ no mechanical drift: ${vouched.join(', ')}`);
        process.exit(0);
    }
    console.log(
        `\n✖ docs:check: ${findings.length} finding(s). Fix the doc, or the code it points at — never the check.`
    );
    process.exit(1);
};

if (isEntryPoint(import.meta.url)) {
    main();
}
