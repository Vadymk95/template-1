# Changelog

## [3.4.0](https://github.com/Vadymk95/template-1/compare/v3.3.7...v3.4.0) (2026-12-17)


### Features

* **ci:** informational mutation check on the lines a pull request changes ([#137](https://github.com/Vadymk95/template-1/issues/137)) ([e3597cb](https://github.com/Vadymk95/template-1/commit/e3597cbd60dad82748ec0d9be8e2231d233e2c50))
* **gate:** a push that changes no harness file leaves out the pure harness tests ([#144](https://github.com/Vadymk95/template-1/issues/144)) ([e33c0e8](https://github.com/Vadymk95/template-1/commit/e33c0e84b00320a7a00ce8251c4e2e10ef88af01))
* **gate:** iterate runs the commit hook's checks; phase 0 names every skipped stage ([#135](https://github.com/Vadymk95/template-1/issues/135)) ([68f17d9](https://github.com/Vadymk95/template-1/commit/68f17d9e8ab67551926c0314443eff695077b094))
* **gate:** list the last pushes in trace:report, guard the moments map ([#158](https://github.com/Vadymk95/template-1/issues/158)) ([493362c](https://github.com/Vadymk95/template-1/commit/493362c5c60813fee2a5ee4c9e27e5aebb822548))
* **gate:** log the commit and the red step in every gate trace row ([#157](https://github.com/Vadymk95/template-1/issues/157)) ([31fa979](https://github.com/Vadymk95/template-1/commit/31fa97965b4a0b83db840ff9e5aa909edf3da45f))
* **gate:** run the push through a step runner, ACT lines, text-summary coverage ([#154](https://github.com/Vadymk95/template-1/issues/154)) ([c677e3a](https://github.com/Vadymk95/template-1/commit/c677e3af009a83e41a20d1ef6c0b3e7fe056e080))
* **gate:** take the harness from gatelaw and keep the repository halves of split tests ([#159](https://github.com/Vadymk95/template-1/issues/159)) ([604a56f](https://github.com/Vadymk95/template-1/commit/604a56f0a131f2e98aea6cc7004663fca2b31b25))
* **gate:** take the process rules, the role column and the engines floor from gatelaw ([#161](https://github.com/Vadymk95/template-1/issues/161)) ([df1a0ce](https://github.com/Vadymk95/template-1/commit/df1a0cef1a2826bc6060a5b0ce39b366d1c7e86b))
* **gate:** take the vendor-neutral law and the test-one and lint-cache guards from gatelaw ([#168](https://github.com/Vadymk95/template-1/issues/168)) ([f4e70c2](https://github.com/Vadymk95/template-1/commit/f4e70c252d2bfe557d19c5631b8ddbeb27e2d4b9))
* **lint:** fail on effects that leak listeners, timers, observers and requests ([#128](https://github.com/Vadymk95/template-1/issues/128)) ([8a2c520](https://github.com/Vadymk95/template-1/commit/8a2c520e6ea0da4e544394c87a768fdbf8e7bc80))
* **scripts:** add fork:init, the local part of fork day in one command ([#136](https://github.com/Vadymk95/template-1/issues/136)) ([5bf353e](https://github.com/Vadymk95/template-1/commit/5bf353eaa3e35acc6f9cd6c2ee89f882d8728216))


### Bug fixes

* **deps:** allow the unfixable picomatch advisory until 2026-12-02 ([#150](https://github.com/Vadymk95/template-1/issues/150)) ([a54204f](https://github.com/Vadymk95/template-1/commit/a54204f4f8c50e3a6b216cfcd890f9224941e68a))
* **deps:** drop the picomatch allowance, GitHub withdrew the advisory ([#152](https://github.com/Vadymk95/template-1/issues/152)) ([39a1a87](https://github.com/Vadymk95/template-1/commit/39a1a8726232ba3020a370dfa668d8797a9b3aa6))
* **deps:** take cross-spawn 7.1.2, which closes three advisories ([#176](https://github.com/Vadymk95/template-1/issues/176)) ([00463f0](https://github.com/Vadymk95/template-1/commit/00463f0ff13b6dc483bffb2534a59a8fe6cb03b9))
* **e2e:** ignore .test.tsx unit tests in both Playwright configs ([#169](https://github.com/Vadymk95/template-1/issues/169)) ([c284c55](https://github.com/Vadymk95/template-1/commit/c284c557064f38c5af06674678ce47d98eae914d))
* **fork-day:** removing samples and seeds costs fewer edits; the stress fixture owns its copy ([#143](https://github.com/Vadymk95/template-1/issues/143)) ([121ef8f](https://github.com/Vadymk95/template-1/commit/121ef8f153142d93444d1f5b9108fdba904e7e69))
* **gate:** read a child's whole output and run the push lint without its cache ([#153](https://github.com/Vadymk95/template-1/issues/153)) ([173aefd](https://github.com/Vadymk95/template-1/commit/173aefdace8fa3e756132edc3944a9f90928a6b6))
* **hooks,ci:** pass commits of linter-ignored files; read gate labels when the job runs ([#131](https://github.com/Vadymk95/template-1/issues/131)) ([977ab78](https://github.com/Vadymk95/template-1/commit/977ab78692ee973ca83b56ec73fd0ce26736dfbd))
* **hooks:** format .mjs, .cjs, .css and .html files at commit, as the push gate checks them ([#130](https://github.com/Vadymk95/template-1/issues/130)) ([21f0e4a](https://github.com/Vadymk95/template-1/commit/21f0e4aab9f6e53bb49f14805558bab2c0c47e15))
* **hooks:** the hooks check refuses when a hook file is missing or not executable ([#148](https://github.com/Vadymk95/template-1/issues/148)) ([39d9110](https://github.com/Vadymk95/template-1/commit/39d911002aa350a47a939498566e052df5b22ac5))
* **mutation:** run Stryker in the forks pool, the pool vitest run uses ([#134](https://github.com/Vadymk95/template-1/issues/134)) ([6c14398](https://github.com/Vadymk95/template-1/commit/6c14398ac2d8a25d0045911a4b6d0555ad5455a4))


### Build and dependencies

* **deps:** move oxlint and eslint-plugin-oxlint together to 1.93.0 ([#146](https://github.com/Vadymk95/template-1/issues/146)) ([0e8f5bd](https://github.com/Vadymk95/template-1/commit/0e8f5bd0115de677d5db4e888be9aed7805dbd0b))


### Maintenance

* **deps:** bump the minor-and-patch group across 1 directory with 13 updates ([#147](https://github.com/Vadymk95/template-1/issues/147)) ([660dfda](https://github.com/Vadymk95/template-1/commit/660dfdaa31f838174db0ac33318b676d64df8a9e))
* **deps:** bump the minor-and-patch group across 1 directory with 25 updates ([#178](https://github.com/Vadymk95/template-1/issues/178)) ([6d64612](https://github.com/Vadymk95/template-1/commit/6d64612bded47de9b93cac550579132903a0eeec))
* **deps:** bump the minor-and-patch group with 15 updates ([#180](https://github.com/Vadymk95/template-1/issues/180)) ([1d9d6b5](https://github.com/Vadymk95/template-1/commit/1d9d6b53f0abd847f1e05f1014ecbda8a113a373))
* **deps:** bump the minor-and-patch group with 16 updates ([#163](https://github.com/Vadymk95/template-1/issues/163)) ([4fd4044](https://github.com/Vadymk95/template-1/commit/4fd4044d357011337e849412e2cd79de5bad215f))
* **deps:** bump the minor-and-patch group with 18 updates ([#155](https://github.com/Vadymk95/template-1/issues/155)) ([8935f64](https://github.com/Vadymk95/template-1/commit/8935f64a09e62168fa8912becba18a21b777b841))
* **review:** run /review in a fresh subagent context ([#151](https://github.com/Vadymk95/template-1/issues/151)) ([a439d7a](https://github.com/Vadymk95/template-1/commit/a439d7a90188512c9d91640e05fc0dba432b8d43))


### Documentation

* **agents:** spec and plan from two slices; one slice carries its criteria in the PR ([#138](https://github.com/Vadymk95/template-1/issues/138)) ([4d4a70c](https://github.com/Vadymk95/template-1/commit/4d4a70c8f433c6fc69da820595991a582b0d1853))
* **rules:** correct Baseline tier labels and state the Tailwind CSS 4 browser floor ([#149](https://github.com/Vadymk95/template-1/issues/149)) ([51c01c4](https://github.com/Vadymk95/template-1/commit/51c01c4e6b73c80362a805c6a3d75ae21cbde8c7))


### Tests

* **fork-init:** derive the rewritten rule files from the pointers they hold before the run ([#160](https://github.com/Vadymk95/template-1/issues/160)) ([ac41c03](https://github.com/Vadymk95/template-1/commit/ac41c03bcf41c98088dac01981fbe24d3b55b648))
* **gate:** take the full chain from the push plan in the repo push test ([#183](https://github.com/Vadymk95/template-1/issues/183)) ([b807c0b](https://github.com/Vadymk95/template-1/commit/b807c0b551647245cc757e27a2bd35660a0b593a))
* **scripts:** give the auto-merge script cases their own time budget ([#145](https://github.com/Vadymk95/template-1/issues/145)) ([a43c42f](https://github.com/Vadymk95/template-1/commit/a43c42ff962ed7151f45b9291d9db772e4a798d7))
* **scripts:** give the slow self-test groups their own time budget ([#142](https://github.com/Vadymk95/template-1/issues/142)) ([2f375ed](https://github.com/Vadymk95/template-1/commit/2f375edd80bdf16363fb0ed89523a2f4c5147490))


### CI

* **cross-browser:** run in the official Playwright image, its tag read from the lock file ([#133](https://github.com/Vadymk95/template-1/issues/133)) ([300261c](https://github.com/Vadymk95/template-1/commit/300261cbe264705d313befddd88fe9c52042b272))
* **cross-browser:** stop the stalled root apt-get before the next install-deps try ([#132](https://github.com/Vadymk95/template-1/issues/132)) ([ef864b8](https://github.com/Vadymk95/template-1/commit/ef864b878aa5a79e49e9daae34d87e4e36bda6a9))
* **deps:** auto-merge Dependabot patch and minor updates after the required checks ([#139](https://github.com/Vadymk95/template-1/issues/139)) ([c15b421](https://github.com/Vadymk95/template-1/commit/c15b421a728a46df1e3882b933ab753559fd75cb))

## [3.3.7](https://github.com/Vadymk95/template-1/compare/v3.3.6...v3.3.7) (2026-11-07)


### Maintenance

* **deps:** bump the minor-and-patch group across 1 directory with 32 updates ([#123](https://github.com/Vadymk95/template-1/issues/123)) ([b95a319](https://github.com/Vadymk95/template-1/commit/b95a31960d83c0aa649c65c67231ee0b744e6bf5))
* **deps:** bump the size-limit group across 1 directory with 2 updates ([#122](https://github.com/Vadymk95/template-1/issues/122)) ([7f49932](https://github.com/Vadymk95/template-1/commit/7f499328fe41a22bee96c7615a4dc77bf894556b))


### CI

* **deps:** bump the actions group across 1 directory with 3 updates ([#113](https://github.com/Vadymk95/template-1/issues/113)) ([5192197](https://github.com/Vadymk95/template-1/commit/51921976ec09d393def23718755623ef8c49d9fa))
* **workflows:** key the Playwright browser cache by the Ubuntu release ([#126](https://github.com/Vadymk95/template-1/issues/126)) ([82b8fcd](https://github.com/Vadymk95/template-1/commit/82b8fcde30aae516ea91f459baf4380c3b5dcec7))

## [3.3.6](https://github.com/Vadymk95/template-1/compare/v3.3.5...v3.3.6) (2026-11-07)


### Bug fixes

* **gate:** audit severity, intent-to-add siblings, CSP on the context, unjudgeable gate inputs ([#124](https://github.com/Vadymk95/template-1/issues/124)) ([e1599b2](https://github.com/Vadymk95/template-1/commit/e1599b2e848c3d4692fe4b54a65a21677cdf4344))

## [3.3.5](https://github.com/Vadymk95/template-1/compare/v3.3.4...v3.3.5) (2026-10-29)


### Bug fixes

* **gate:** lessons from a fork build: mutation, probe stop, docs rules, typed e2e ([#120](https://github.com/Vadymk95/template-1/issues/120)) ([0b3c181](https://github.com/Vadymk95/template-1/commit/0b3c181748b5b9bcb96b2337da1395ea69e69d3f))

## [3.3.4](https://github.com/Vadymk95/template-1/compare/v3.3.3...v3.3.4) (2026-10-24)


### Bug fixes

* **deps:** bump zod and the undici floor for two high advisories ([#115](https://github.com/Vadymk95/template-1/issues/115)) ([03cdf19](https://github.com/Vadymk95/template-1/commit/03cdf199cbf52f9da681f56f26d2a961d299f637))


### Documentation

* name the Actions switch a fork needs for release pull requests ([#117](https://github.com/Vadymk95/template-1/issues/117)) ([08013b8](https://github.com/Vadymk95/template-1/commit/08013b86867d80683bc8b5e7d2d419b661cb4f1c))

## [3.3.3](https://github.com/Vadymk95/template-1/compare/v3.3.2...v3.3.3) (2026-10-17)


### Bug fixes

* **app:** zod set up in one module, font list out of a gate file, AA hover on the button ([#111](https://github.com/Vadymk95/template-1/issues/111)) ([775e350](https://github.com/Vadymk95/template-1/commit/775e3503100d1237746481f4ff4a4a58ded338e6))

## [3.3.2](https://github.com/Vadymk95/template-1/compare/v3.3.1...v3.3.2) (2026-10-16)


### Bug fixes

* **gate:** verify:iter checks git hooks first, so a hookless clone cannot push ungated ([#109](https://github.com/Vadymk95/template-1/issues/109)) ([04f30a5](https://github.com/Vadymk95/template-1/commit/04f30a5d4c3f440bb0c11300b59f48f81550475a))

## [3.3.1](https://github.com/Vadymk95/template-1/compare/v3.3.0...v3.3.1) (2026-10-16)


### Bug fixes

* **api:** stop retrying 4xx through safeFetch; refuse agent-memory imports in docs ([#94](https://github.com/Vadymk95/template-1/issues/94)) ([f895803](https://github.com/Vadymk95/template-1/commit/f895803526da84ed0c6f23c76871417679c2d7a7))
* **ci:** audit workflows with zizmor, fail CI on flaky tests, scan pages with axe ([#92](https://github.com/Vadymk95/template-1/issues/92)) ([dd6c487](https://github.com/Vadymk95/template-1/commit/dd6c487448a8ea4a46880605bfcb34be5150fb3d))
* **ci:** pin actions by SHA, read-only tokens, SECURITY.md, prod error-boundary test ([#91](https://github.com/Vadymk95/template-1/issues/91)) ([717fce9](https://github.com/Vadymk95/template-1/commit/717fce93e07c9036a8ca44e90b1bc313c59dafec))
* **gate:** close audit holes - CI steps, ruleset, size, boundary, safeFetch, shim ([#89](https://github.com/Vadymk95/template-1/issues/89)) ([cb92490](https://github.com/Vadymk95/template-1/commit/cb92490397b79fc5140f79d219a350af8c2de9b8))
* **gate:** enable no-empty and run docs:check when the checker or scripts change ([#90](https://github.com/Vadymk95/template-1/issues/90)) ([ce22788](https://github.com/Vadymk95/template-1/commit/ce227880c1295bc0185a864ced3f45f02c5b171d))
* **gate:** hook edits trigger docs-check at pre-commit ([#105](https://github.com/Vadymk95/template-1/issues/105)) ([3bbb253](https://github.com/Vadymk95/template-1/commit/3bbb25332177555cb8a6d9372e0acfbc704e4d27))
* **harness:** gate edits need a gate-change label; sibling, marker and date guards tightened ([#100](https://github.com/Vadymk95/template-1/issues/100)) ([46df60a](https://github.com/Vadymk95/template-1/commit/46df60ac2fb1001377cac8c1766545aa7c5e1fc5))
* **harness:** lock-age and Node-floor guards, quiet green gate, fork-path fixes ([#99](https://github.com/Vadymk95/template-1/issues/99)) ([a074807](https://github.com/Vadymk95/template-1/commit/a0748077cb2e8011f78467c3402d3fb8a1e85cd1))
* **security:** ship default CSP and headers; suppressions need a reason ([#96](https://github.com/Vadymk95/template-1/issues/96)) ([7785f43](https://github.com/Vadymk95/template-1/commit/7785f435c3d5a98b00d658c6aa1128f462c62893))


### Performance

* **fonts:** preload the Latin Inter woff2 so first paint stops waiting on it ([#98](https://github.com/Vadymk95/template-1/issues/98)) ([c98dc25](https://github.com/Vadymk95/template-1/commit/c98dc2528adb9e4ce8d92df8ca4df847488eb53b))
* **gate:** split the slowest test suite; size-limit stays one PR; README names majors ([#106](https://github.com/Vadymk95/template-1/issues/106)) ([036625e](https://github.com/Vadymk95/template-1/commit/036625e0c1c70e0b47aa0da18efad3cebfb1bec2))


### Maintenance

* **deps:** bump the minor-and-patch group across 1 directory with 3 updates ([#108](https://github.com/Vadymk95/template-1/issues/108)) ([f667e86](https://github.com/Vadymk95/template-1/commit/f667e864be960aa8d9c35fe149503e52cf09fab6))
* **deps:** bump the size-limit group across 1 directory with 2 updates ([#107](https://github.com/Vadymk95/template-1/issues/107)) ([f95b9c0](https://github.com/Vadymk95/template-1/commit/f95b9c0be0d6158b38f7a879ef8768f276720f5c))
* **deps:** newest compatible versions; holds and the cooldown bypass recorded ([#95](https://github.com/Vadymk95/template-1/issues/95)) ([bad0820](https://github.com/Vadymk95/template-1/commit/bad0820f26d202bbdda7a996f02d215da9b72d6c))


### Documentation

* **brain:** integration recipes for the first real API, auth, monitoring and hosting ([#93](https://github.com/Vadymk95/template-1/issues/93)) ([f9a5ce5](https://github.com/Vadymk95/template-1/commit/f9a5ce5b155a455ceddd6df97b3929cdce006151))
* **decisions:** date the next check of the vitest hold lift trigger ([#87](https://github.com/Vadymk95/template-1/issues/87)) ([036ed57](https://github.com/Vadymk95/template-1/commit/036ed57c8d97a1968849014fa13070376b17e28b))
* **harness:** one readable home for the gate chain; docs-check flags retold chains ([#104](https://github.com/Vadymk95/template-1/issues/104)) ([3226958](https://github.com/Vadymk95/template-1/commit/32269581b2db7341cc254f9d488695cd276fd44a))
* **harness:** slim agent docs, enforce version holds, resolve section pointers ([#97](https://github.com/Vadymk95/template-1/issues/97)) ([7a82d8c](https://github.com/Vadymk95/template-1/commit/7a82d8ca40641e0c732feb0ccdb9b8af80c0bab1))


### CI

* **deps:** bump the actions group with 4 updates ([#103](https://github.com/Vadymk95/template-1/issues/103)) ([c137bc2](https://github.com/Vadymk95/template-1/commit/c137bc2475488f81cd1845339a01cbaade134509))

## [3.3.0](https://github.com/Vadymk95/template-1/compare/v3.2.3...v3.3.0) (2026-10-02)


### Features

* **agents:** committed limits deny force pushes, skipped hooks and env reads in every mode ([96e3abb](https://github.com/Vadymk95/template-1/commit/96e3abb48eb2085156814fa6afc049b3342253a2))


### Bug fixes

* **deps:** raise the brace-expansion floor past three new high advisories ([8b982b1](https://github.com/Vadymk95/template-1/commit/8b982b1abfa9198a709096c4ac8cfe3a3b4ff891))
* **test:** hold vitest at 4.1 until the Stryker runner kills mutants under vitest 5 ([e332981](https://github.com/Vadymk95/template-1/commit/e332981b4941ee4a851b57dc01a0af558d293881))


### Maintenance

* **deps:** bump the minor-and-patch group with 14 updates ([#83](https://github.com/Vadymk95/template-1/issues/83)) ([b97a6d7](https://github.com/Vadymk95/template-1/commit/b97a6d717ae3f34c51fbca214f6fa5ace63fc2ac))
* **deps:** size-limit and @size-limit/file 14 together, and one Dependabot group for them ([#86](https://github.com/Vadymk95/template-1/issues/86)) ([f66e98f](https://github.com/Vadymk95/template-1/commit/f66e98fc99436fe5d07ec7cf307b9477712051ae))
* **gate:** cap e2e failures on the gate run and keep one last-run record per suite ([fd5c8ab](https://github.com/Vadymk95/template-1/commit/fd5c8abc7e6d8855f64ea58b1cf6b93760a0a08f))


### CI

* **deps:** one weekly Dependabot PR for minor and patch, so the lock file stops conflicting ([5144da3](https://github.com/Vadymk95/template-1/commit/5144da3add3fbb36303ae2bf3a0d205ff711e4cd))
* **release:** release-please prefers a RELEASE_PLEASE_TOKEN secret when one is set ([c61a1f2](https://github.com/Vadymk95/template-1/commit/c61a1f259071b165fc7aecd035522ae0c88942b3))

## [3.2.3](https://github.com/Vadymk95/template-1/compare/v3.2.2...v3.2.3) (2026-09-27)


### Maintenance

* **deps:** bump the development-dependencies group with 9 updates ([#74](https://github.com/Vadymk95/template-1/issues/74)) ([0ca8a23](https://github.com/Vadymk95/template-1/commit/0ca8a23e759a1c1710b363b81ebd51a2cac27a83))
* **deps:** bump the production-dependencies group with 6 updates ([#73](https://github.com/Vadymk95/template-1/issues/73)) ([97b5bdb](https://github.com/Vadymk95/template-1/commit/97b5bdbcd3dc4e89b27bb469a7d3a3921534a6b3))


### CI

* **deps:** bump googleapis/release-please-action in the actions group ([#72](https://github.com/Vadymk95/template-1/issues/72)) ([8cfc2da](https://github.com/Vadymk95/template-1/commit/8cfc2daa06e6f8faec345a1352c2984167d6ad12))

## [3.2.2](https://github.com/Vadymk95/template-1/compare/v3.2.1...v3.2.2) (2026-09-13)


### Bug fixes

* **ci:** a fork that renames its default branch no longer loses CI and protection ([#70](https://github.com/Vadymk95/template-1/issues/70)) ([6e47f3d](https://github.com/Vadymk95/template-1/commit/6e47f3d94567379e0ed71ad08e3bf8e1ee511d6c))

## [3.2.1](https://github.com/Vadymk95/template-1/compare/v3.2.0...v3.2.1) (2026-09-13)


### Bug fixes

* **gate:** give the push budget a recency window so it can recover ([7f0673c](https://github.com/Vadymk95/template-1/commit/7f0673cecf6d05d7c3ed410e19986b800a06dd65))
* **gate:** let release-please own the changelog format instead of the checker ([151eaaa](https://github.com/Vadymk95/template-1/commit/151eaaa7802f9b608767cd889fb221b3853490a5))
* **gate:** make eslint blind to an agent worktree inside the repository ([bcc58d8](https://github.com/Vadymk95/template-1/commit/bcc58d8a5628cbd4348d6841ca528647b823739d))
* **gate:** the push budget calibrates to the machine it runs on, not to mine ([#69](https://github.com/Vadymk95/template-1/issues/69)) ([ced0239](https://github.com/Vadymk95/template-1/commit/ced02393dae5c25ec8e966a4a63e1d27405780de))

## [3.2.0](https://github.com/Vadymk95/template-1/compare/v3.1.0...v3.2.0) (2026-09-13)


### Features

* **docs-check:** focused tests never land; an unconditional skip carries a dated quarantine ([3b58dfe](https://github.com/Vadymk95/template-1/commit/3b58dfe908c1a8abe9b12f2f906cb0f9ccbd8ffb))
* **gate:** docs:check in a docs class; the tracer records the phase ([bd3d90b](https://github.com/Vadymk95/template-1/commit/bd3d90b8fb6f8d78063b407d313853d895c3013f))
* **gate:** the browser suite has a ceiling in the tier data; push budgets are per phase ([514b388](https://github.com/Vadymk95/template-1/commit/514b38816ff3aa3a3cbf53e1c16b448ac541fc99))
* **home:** the start page shows what is inside, how work flows and the agent commands ([4280bfd](https://github.com/Vadymk95/template-1/commit/4280bfd262b808362987563465acd661423b5616))


### Bug fixes

* **docs-check:** module references, attached rules, script families; verify:* in the law ([85e532d](https://github.com/Vadymk95/template-1/commit/85e532d37582e1d35533006b0acff6ff98a5dcbb))
* **docs-check:** relative markdown link targets are checked like backticked paths ([cec260d](https://github.com/Vadymk95/template-1/commit/cec260d43d26c160f403c142d7e5a361a3eac6b2))
* **home:** code chips keep their own foreground, contrast inside muted copy ([03da6b3](https://github.com/Vadymk95/template-1/commit/03da6b363de8c8ebe338df2d24cc7aac9bc82234))
* **ports:** the probe answers what its callers ask, IPv6 loopback included ([64f6151](https://github.com/Vadymk95/template-1/commit/64f6151759dcb3fab4dd38aa40db8885afa9cecf))
* **release:** the bootstrap sha must be the full 40 chars, or it never matches ([7a6557a](https://github.com/Vadymk95/template-1/commit/7a6557aeccc5a1d3afcde7b378c4dac2168feb3d))
* **theme:** the theme is applied before the first paint; the scrollbar keeps its gutter ([443fba9](https://github.com/Vadymk95/template-1/commit/443fba928f318deaaf4cb38e8b43c391ee4e482d))


### Build and dependencies

* **deps:** size-limit measures files only; the time plugin and its puppeteer tree leave ([77734bd](https://github.com/Vadymk95/template-1/commit/77734bd18e83fda0114531b358bd1197c1c77e8f))


### Maintenance

* **deps:** in-range update; the 3-day cooldown lifted once by operator decision ([f3f1a4c](https://github.com/Vadymk95/template-1/commit/f3f1a4c8f9a172129ebec38c382fc653cfc5e67b))
* **size:** entry budget re-measured after zod 4.6 grew it by 1.5 kB brotli ([9e63269](https://github.com/Vadymk95/template-1/commit/9e632695e7c7a6c150a36001353e49600b22f3cd))


### Documentation

* **readme:** drop three duplicated command rows ([c962b3e](https://github.com/Vadymk95/template-1/commit/c962b3e20dbe2575d1c91c3343da6f1619f5dc60))


### Tests

* **gate:** the port suites bind ephemeral ports; the two flaky cases are deterministic ([669e867](https://github.com/Vadymk95/template-1/commit/669e867fbd1c9f9ce0523e2c977314824003e2d8))


### CI

* **release:** release-please keeps a release PR with the version, changelog and tag ([fd67cd5](https://github.com/Vadymk95/template-1/commit/fd67cd55ebcd3003432dfc177fd1942c1d070da9))
