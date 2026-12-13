# Quality gates

Use Node 22, `npm test`, `npm run browser:check` and `npm start`. Browser checks require a locally installed Chrome/Chromium/Edge; set `NEXUS_BROWSER` when auto-discovery cannot find it. The runner uses built-in CDP/WebSocket support and has no npm dependencies. An absent browser is a failure, never a silent skip. CI and the Pages build run both Node and browser checks.

## Verified 2026-12-05

- Baseline: 7/7 Node tests passed before implementation (host Node 26.13.0). The initial sandbox disallowed test subprocess spawning (`EPERM`); the standard runner succeeded with sandbox escalation. No approval rejection occurred.
- Final `npm test`: **62 tests, 62 passed, 0 failed, 0 skipped**, exit 0, **Node 22.23.5**, 1035.8786 ms. Official portable Node archive was SHA-256 checked against nodejs.org before use; it lives only in ignored `.qa-artifacts/node22/`.
- Final browser runner: **20/20 scenarios passed**, exit 0, **Node 22.23.5 + installed Chrome**; 0 unhandled browser exceptions, 0 JavaScript console errors. Report: `.qa-artifacts/browser-report.json`; 26 screenshots (page/dialog across the 12 combinations plus two loaded activity views) are local evidence and excluded from publication.
- Browser matrix: 360px and 1280px × EN/TR/DE × Obsidian/Parchment. Catalogue, search/empty results, language filter, sorting, atlas counts/methodology/filter action, settings after reload, translated assistive and visible labels, minimum control size, skip-link focus, dialog Tab/Shift+Tab wrap, Escape and focus restoration, no page horizontal overflow.
- Hostile README: script/image/SVG/event-handler/iframe markup, JavaScript/data links and image beacons remain inert. UTF-8 text survives. Missing README, HTTP 403/retry, pending-request cancellation and stale-response isolation work. Unit tests additionally bound bytes/lines/nodes, Base64/UTF-8, response bodies and encoded traversal.
- Release catalogue: trusted asset links, tags/prereleases, filename search, empty state, HTTP 403/retry, no automatic downloads. Tests cover public/private/foreign data, unsafe URLs, Unicode/space filenames, exact page boundaries, five-page/asset limits and errors after earlier successful pages.
- Network failures: the actual saved snapshot remains visible with an explicit refresh-failure label; if both snapshot and API fail, the page shows unavailable with no fabricated records. Test fixtures stay inside the harness and never replace the published data.
- Live `npm run sync`: exit 0, **13 public repositories**, **98 followers**, `complete:true`, fetched **2026-12-05T16:37:01.561Z**. Forced HTTP 403: exit 1 and saved snapshot SHA-256 unchanged. Separate live project API smoke: `Alekrythae-Core` returned README.md (62,454 characters), 4 releases and 4 uploaded assets, complete; no binaries downloaded.
- Local `npm start`: successful on 127.0.0.1:4173. Index, CSS, app/project/README/release/activity modules, social PNG/SVG and JSON returned 200 with expected MIME types. Traversal probes, `.env`, `.git/config` and root `PROJECT.md` returned 404.
- Public activity: on-demand retrieval, keyboard load, owner/current-catalogue/public/actor filtering, unique event counts, explicit date ranges and EN/TR/DE labels. Empty response and HTTP 403/retry pass. Twelve unit cases additionally cover 300-event/three-page and 1 MiB limits, the 30-day window, malformed dates, duplicates, unknown types and cancellation. Live read-only smoke returned 25 accepted events (20 pushes, 2 releases, 3 other), always `complete:false`; these are not commit or full contribution counts.
- Roadmap: five translated milestones derive from the supplied development plan; a unit test compares availability against TASKS.md. No invented dates or nonfunctional action controls; the browser matrix checks milestone/status/locale and contrast.
- Metadata: eight unit cases cover explicit root/project Pages paths, escaping, invalid URLs, idempotence, preservation and conflicting owner metadata. The build consumes the real `configure-pages` base URL. The CLI was also run twice in an ignored preview copy using a representative project URL: idempotent output, correct relative sitemap/image paths and no staging files retained. No unverified production canonical URL was written into the source checkout.
- Social card: visually inspected SVG-derived PNG, 1200×630, SHA-256 `602982299f89dfd0550eead82dcb25eb669c7d4bdada664fc2ad6f4e9759ccde`. Reuses provisional art and canonical spelling; no new glyph rules.
- Artifact inspection: upload path is still only `site/`. Test fixtures, browser profiles, downloaded Node tools, skills and docs are outside it. A scan for unsafe HTML insertion/evaluation and common private-key/token patterns found no matches in published source.

## Contrast and keyboard audit scope (NEX-106)

Computed style samples across both themes, all locales and the main/dialog states:

| Sample | Count | Lowest measured contrast | Threshold |
|---|---:|---:|---:|
| Normal text / placeholder | 2,481 | 5.940:1 | 4.5:1 |
| Large text | 285 | 5.592:1 | 3:1 |
| Interactive borders | 364 | 3.899:1 | 3:1 |
| Focus indicators | 13 | 6.863:1 | 3:1 |

The audit found and fixed insufficient control-border contrast, untranslated assistive labels, an unnamed visible release-search field, placeholder contrast, skip-link focus and dialog focus escape. Representative mobile/desktop pages and dialogs were visually inspected. This is a scoped contrast/keyboard audit, **not a complete WCAG 2.2 conformance assessment**. Screen-reader combinations and all zoom/browser/platform states remain outside this evidence.

## Release status and remaining content

The original package had no Git history or deployment authorization on 2026-12-05. Owner authorized creation/push/publication of the prepared version on 2026-12-06. The repository, protected main branch, restricted Pages environment and actual HTTPS site are now verified; see the publication evidence below. Existing copy and provisional geometry were preserved under that authorization. Full canonical glyph rules are still unavailable.

Remaining inputs: approved multilingual CV/contact scope, verified article content, approved sandbox demo sources and canonical glyph files/rules. No qualifications, private contact data, article dates or glyph canon were invented. Search indexing/social-platform cache refresh and a complete WCAG conformance assessment are outside the verified release evidence.
## Changed files in this delivery

- UI and data: `site/index.html`, `site/src/app.mjs`, `site/src/i18n.mjs`, `site/src/model.mjs`, `site/src/github.mjs`, `site/src/project-api.mjs`, `site/src/project-panel.mjs`, `site/src/markdown.mjs`, `site/src/releases.mjs`, `site/src/release-panel.mjs`, `site/src/atlas.mjs`, `site/src/activity.mjs`, `site/src/activity-panel.mjs`, `site/src/roadmap.mjs`, `site/data/github.json`.
- Design: `site/assets/nexus.css`, `site/assets/share-card.svg`, `site/assets/share-card.png`. Original sigil/astrolabe files were preserved.
- Tooling: `scripts/browser-check.mjs`, `scripts/metadata.mjs`, `scripts/share-card.mjs`, `scripts/serve.mjs`, `package.json`, `.gitignore`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`.
- Tests: `tests/model.test.mjs`, `tests/github.test.mjs`, `tests/project-api.test.mjs`, `tests/markdown.test.mjs`, `tests/releases.test.mjs`, `tests/atlas.test.mjs`, `tests/metadata.test.mjs`, `tests/activity.test.mjs`, `tests/roadmap.test.mjs`.
- Documentation: `README.md`, `TASKS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/DESIGN_SYSTEM.md`, `docs/SECURITY.md`, `docs/QA.md`. Engineering entry points, role/skill contracts, PROJECT.md and the original launcher were preserved.

The original delivery inventory above predates Git initialization. Publication established main/origin with a GitHub noreply commit identity; `.gitattributes` additionally normalizes text in Git and preserves Windows launcher line endings. Local reports/tools/auth scratch files remain ignored.



## Publication preflight · 2026-12-06

Owner authorized repository creation, push and publication. Release checks on Node 22.23.5: npm test 62/62 passed (931.873 ms); browser matrix 20/20 passed, zero console errors/exceptions, 26 screenshots in ignored `.qa-artifacts/release-2026-12-06/`. Both workflows passed actionlint 1.7.12. A separate security scan of all 68 candidate public files found no real credential material, personal email, phone numbers, machine user paths or symlinks; PNG contains only IHDR/IDAT/IEND chunks. Negative test fixtures remain outside the Pages artifact.

All five Actions are pinned to verified official release commits; transitive upload-artifact is also pinned. Runner fixed to ubuntu-24.04 with installed Chrome, job timeouts, disabled credential persistence/caching and one-day visible-only site artifact. The approved new repository and Pages workflow source exist; initial live deployment evidence will be recorded after remote completion. The earlier no-Git/no-authorization statements above describe the original package state, not the current authorized release.

## Actual publication evidence · 2026-12-06

- Repository: https://github.com/TheDEvorger/thedevorger.github.io ; actual site: https://thedevorger.github.io/ . Created empty under the verified owner, with no overwrite of an existing repository or any other account/repository settings.
- Released source commit: `6c5a4c7085523410dd04c224b56a3f3297751602`, author/committer GitHub noreply. Only 69 reviewed project paths were committed; `.qa-artifacts`, env files and credentials are absent from Git.
- Remote [CI run 47611684912](https://github.com/TheDEvorger/thedevorger.github.io/actions/runs/47611684912): success. Remote [Deploy Nexus run 47611684860](https://github.com/TheDEvorger/thedevorger.github.io/actions/runs/47611684860): build and deploy success. Node tests, installed Chrome, 20-scenario browser gate, public sync, configured metadata generation and artifact upload all passed on GitHub's Ubuntu 24.04 runner.
- Actual Pages artifact `github-pages` ID 15971333329, ZIP 174,500 bytes, SHA-256 `7da8af67a02b0f0133f0c7348a5258aaf8984e7265390270f369c45d11f6c5df`. Download bytes matched GitHub's artifact digest. TAR contains exactly 22 approved site files, no symlinks/hardlinks or unexpected paths. All 18 unchanged static files match reviewed Git bytes; generated index/sitemap/robots match the local generator output for the actual Pages URL.
- Published snapshot is complete and public-only: 14 repositories, fetched `2026-12-06T05:10:12.233Z`, SHA-256 `0602ad311b9cb42468be53d3d3518d7b1bacb9f418b62a5ee30b4abe483d5a15`. Raw schema/profile/repository fields were checked against explicit allowlists.
- Real production Chrome checks: **16/16 passed**, Node 22.23.5, tested 2026-12-06T05:12:04Z–05:12:16Z, with zero browser exceptions/console errors. No mocks, auth headers or release-binary downloads. All 12 responsive/theme/locale combinations pass; real Core README renders, 4 releases/4 assets load, and limited public activity is retrieved. Live canonical/OpenGraph/WebSite JSON-LD, sitemap, robots and 1200×630 PNG match the public URL. Three actual production captures were visually inspected.
- HTTP root redirects 301 to HTTPS; HTTPS root returns 200 and HSTS `max-age=31556952`. Pages API confirms `https_enforced:true`. Site/JSON/PNG/sitemap/robots return expected MIME types. `/AGENTS.md`, `/docs/QA.md`, `/.git/config`, `/.env`, and the local auth scratch path all return 404 on Pages. GitHub source remains intentionally public.
- Repository policies were read back after applying: secret scanning and push protection enabled; Actions require full SHA pinning and allow GitHub-owned actions only; default job token read-only and cannot approve PRs; all external contributor runs require approval; main-only Pages environment; main protected against force-push/deletion including admins. No long-lived PAT was added to Actions, source, Git config remote URL or site.
- Local evidence: ignored `.qa-artifacts/release-2026-12-06/browser-report.json`, `live-browser-report.json`, `artifact-report.json`, 26 fixture screenshots and three actual production screenshots. Reports are local verification artifacts, not published site content.

Documentation-only follow-up commits do not change the verified runtime; their own resulting CI/deploy status must also be checked before reporting final completion. A scheduled successful sync will naturally change the published JSON timestamp/hash; the hashes above identify the inspected first release, not all future builds.

## Nexus 2.0 local verification · 2026-12-06

The records above describe the previous authorized release. This section records fresh local work on main, starting with only the owner's untracked master brief. The brief was read/preserved; no reset/clean, staging, commit, push, deployment, repository/secret setting change or new live-site verification was performed.

Three actual specialists worked on GitHub/Forge, approved content/localization and QA/security. Coordinator handled product/UX/frontend/architecture/integration/docs. Used repository skills: feature-delivery, github-sync, content-localization and design-review; role guidance was read. Full gap/dependency audit: NEXUS_2_PLAN.md.

| Gate | Fresh baseline | Final local result |
|---|---|---|
| Node | Node 22.23.5; `npm test` 62/62, 0 failed/skipped, exit 0; 913.9219 ms | `npm test` 105/105, 0 failed/skipped, exit 0; final 2428.0787 ms, output `.qa-artifacts/nexus2-node-tests.txt` |
| Chrome | `npm run browser:check` 20/20, 0 console errors/exceptions; 26 captures in `.qa-artifacts/nexus2-before/` | Same command 75/75, exit 0, 0 console errors/exceptions; report and 107 PNGs in `.qa-artifacts/nexus2-final/` |
| Runtime | Default host Node 26.13.0; portable Node 22.23.5 already present locally | Validation prepended ignored portable Node 22 to PATH; no packages/dependencies installed |
| Workflows | Existing pinned CI/Pages definitions | actionlint 1.7.12 passed both workflows; only extra build command generates static snapshot HTML after sync |
| Metadata | Existing canonical/sitemap/social regression | CLI executed twice each for root/project URLs in isolated `.qa-artifacts/nexus2-build/`; idempotent index/404 base/sitemap/robots, 31 build files |
| Preview | Existing loopback server | `npm start` on 127.0.0.1:4173 succeeded; site/modules/CSS/JSON correct 200 MIME; deep missing/tool/private paths styled HTTP 404; HEAD/POST/path cases tested |
| Artifact | Historical release is separate | Current local site has 29 files; generated build adds sitemap/robots. Conservative HTML+CSS+all ESM total 160,095 bytes (156.34 KiB), below 300 KiB; hash inventory `.qa-artifacts/nexus2-artifact-report.json` |

Sandbox subprocess creation returned EPERM for Node's runner/Chrome. Test commands succeeded with escalation; no automatic approval rejection occurred. This is an execution-environment restriction, not a failing product test. Routine line endings follow the repository policy; final `git diff --check` passes.

### Current browser scope

- 42 full combinations: 320/360/390/768/1024/1280/1440 CSS pixels × EN/TR/DE × Obsidian/Parchment. Archive filtering/sorting/empty state, locale persistence, labels, six resolving navigation anchors, mobile Enter/Escape/focus, featured shared cards, technology evidence/filter actions, seven real roadmap states and no horizontal page overflow.
- Six EN/TR/DE × theme cases: 200% text resizing, 1280→640 CSS-pixel reflow at DPR 2 and emulated reduced motion. This is **not** a test of actual browser toolbar zoom. Long German labels and current/source content remain usable in this scope.
- Palette: visible trigger, Ctrl+K/Cmd+K handling without interrupting editing fields, local query/empty result, ArrowUp/Down, Enter, Tab wrap, one Escape and settled focus restoration; section and project commands navigate correctly. Chrome initially consumed Escape to clear search instead of close: fixed and regression-tested. Harness also waits for native close/focus events rather than assuming synchronous delivery.
- Forge: no startup release requests, multiple current repositories, trusted manual asset links, tag/file/repository search, empty, 403 recovery, partial/cancel/progress and late-response isolation. 429 with Retry-After blocks reopening README/releases, public events and catalogue **without additional API transport requests**. Shared cooldown expires/isolates test adapters in Node tests.
- Existing hostile README, missing/error/retry, project modal Tab/Shift+Tab/Escape/focus and stale-response tests remain. Delayed initial snapshot disables manual refresh until it resolves, preventing startup/live races. Saved snapshot survives remote failure; unavailable data never fabricates dynamic records.
- Test-only approved article/CV integration: safe Markdown, explicit source-language fallback, HTML inertness, hidden absent mounts and print action/styles. Synthetic records remain in the harness/tests. No real CV, demo, article or glyph content is published; unit tests cover their strict approval/source/date/locale/asset/sandbox contracts.
- JavaScript disabled: all 14 actual saved public repository links render from generated static HTML, with timestamp/direct GitHub access and no API requests. Twelve 320/1280 × locale/theme 404 cases verify noindex, settings, usable Home/Projects and no overflow. Root/project/deep recovery bases are independently validated by metadata tests.

### Sampled contrast

| Sample | Count | Minimum | Required threshold |
|---|---:|---:|---:|
| Normal text / placeholders | 13,326 | 5.940:1 | 4.5:1 |
| Large text | 1,430 | 5.592:1 | 3:1 |
| Interactive borders | 2,657 | 3.899:1 | 3:1 |
| Focus indicators | 50 | 6.863:1 | 3:1 |

Representative mobile Obsidian, desktop German Parchment and reflow captures were visually reviewed. Lighthouse, real toolbar zoom, screen readers and every browser/platform/assistive combination were not measured. These gates support a scoped accessibility assessment, not full WCAG conformance or a Lighthouse score.

### Public API and source evidence

Read-only, unauthenticated live smoke 2026-12-06T11:02:15.585Z–11:02:19.595Z (14:02 Istanbul), Node 22.23.5: complete 14-repository catalogue, 102 followers at that instant; Core central Forge returned 4 releases/4 assets with 4 strictly valid API-provided SHA-256 digests. No binary download/token. Saved snapshot SHA-256 before/after remained `557d266190bc14398941b2aa1dc91b65b3bb619401915bf35e611b4c34e81314`. Report `.qa-artifacts/nexus2-api-report.json`; this smoke does not replace the published/saved snapshot or establish executable safety.

[JOA Light Obsidian](https://github.com/TheDEvorger/Alekrythae-JOA-Light-Obsidian) exists as a public non-fork JavaScript repository (README 13,064 characters). [EduPulse](https://github.com/TheDEvorger/Itogram_edupulse_tdvg) is a fork with no reported primary language and a 638-character starter README. Neither fact establishes a personal contribution narrative or a new release status. The transparent ranking uses current catalogue metadata; curated case studies/assets remain optional owner input. Current scope is recorded separately from the previous live release.

### Security, changed files and blockers

Seven automated security gates pass: no unapproved file types/symlinks, credentials or fixture leakage in the artifact; no unsafe HTML execution sinks/remote scripts; snapshot field whitelist; source-size budget; locale marker/key parity; local acyclic imports; pinned/site-only least-privilege workflow. Metadata/source links reject unsafe schemes/hosts/identity/path escapes; rate-limit metadata never displays raw response text. No new persistent tracking or tokens.

Changed runtime: `site/index.html`, `site/404.html`, `site/assets/nexus.css`, `site/src/{app,i18n,nexus-i18n,portfolio,palette,forge,forge-panel,content,content-panel,not-found,github,project-api,project-panel,release-panel,releases,activity,activity-panel,roadmap}.mjs`. Existing art and real JSON snapshot are unchanged.

Changed tooling/tests: `package.json`, `.github/workflows/deploy.yml`, `scripts/{browser-check,metadata,serve,static-snapshot}.mjs`, new `tests/{content,forge,portfolio,security,serve,static-snapshot}.test.mjs` and extended GitHub/project/release tests. Updated README/PROJECT/TASKS and architecture/design/security/decisions/QA docs; added CONTENT/NEXUS_2_PLAN/CHANGELOG. Owner's master brief remains unmodified/untracked. Screenshots/tools/reports stay ignored outside `site/`.

All feasible P0 work and content-independent P1/P2 work is implemented. NX2-040/050/080 remain partial only for real approved CV/career/contact, articles/demos and canonical assets. Empty infrastructure is hidden. NX2-120 PWA is explicitly deferred by ADR-015. Highest-value next input is verified EN/TR/DE CV/publication scope, followed by optional curated case studies and real article/demo/glyph sources. Separate authorization remains required before publishing Nexus 2.0.

## Further local refinement · 2026-12-06

Fresh baseline before this slice: Node 22.23.5 `npm test` **105/105**, exit 0, 3815.3732 ms; browser **75/75**, zero exceptions/console errors, 107 captures in `.qa-artifacts/nexus2-polish-before/`. Existing uncommitted changes and the owner's master brief were preserved. Specialist source/audit work was reused; final integration and verification were completed by the coordinator without launching further agents after the usage-limit steering.

Implemented and regression-tested:

- Three real EN/TR/DE technical briefs for Core, Vector and WorldBuilder, with current-catalogue identity and immutable README commit sources. Nine documented technologies retain source provenance in atlas nodes. No personal roles, performance figures, owner selection, screenshots or qualifications were invented. Raw review evidence is ignored under `.qa-artifacts/nexus2-polish-evidence/`.
- Bounded allowlisted filter/project URLs, exact public identity checks before requests, original/fork and archive-state filtering, clear/reset, clipboard/manual fallback and direct project links. Unknown projects trigger no API access; shared links exclude unrelated query values/fragments. Close/Back/Forward preserve modal lifecycle and focus after history's anchor restoration.
- A 95-repository browser fixture proves forty/eighty/ninety-five card pages, retained earlier DOM, combined filters and load-more/reset focus. Search does not rebuild the atlas or its open disclosures; theme changes preserve existing cards. No new persistent storage; filters and project names can appear in page URLs, as disclosed in the UI.
- Read-only `content:check` validates public/source/editorial schemas, duplicate JSON keys, approval/locale/identity, private paths, hard/symbolic links, local media signatures, missing/orphan assets and obvious active media. Candidate documents are not copied or logged. Gate passes for the real 36-file site with three project briefs and zero personal/article/demo/glyph records, and for the 38-file generated artifact. Both workflows pass actionlint 1.7.12; pinned actions/permissions remain unchanged.

Final Node result: **132/132**, zero failures/skips, exit 0, **1594.5358 ms**. Output `.qa-artifacts/nexus2-polish-tests.txt`. New public-content audit cases initially used filenames forbidden by their own fixture-leak policy; corrected those test-only filenames while preserving the rejection assertions. Browser testing found a real history/anchor focus conflict and a mobile first-paint menu shift; both were corrected and covered by focused checks. Earlier failure evidence remains ignored outside the final capture directory.

The existing full responsive/locale/theme, hostile Markdown, release/activity, rate-limit, no-JavaScript, print/fallback and 404 gates remain. Added discovery/source flows and genuine browser PerformanceObserver/Navigation/ResourceTiming samples. Conditions: headless installed Chrome, localhost, three-repository fixture, cache disabled, no CPU/network throttling, EN/Obsidian, catalogue-ready plus 500 ms without interaction. Initial layout shift uses the maximum 1-second-gap/5-second session and excludes recent input. These are scoped lab samples, not field measurements or Lighthouse scores. Real toolbar zoom and screen-reader combinations remain unmeasured.

The mobile header originally changed navigation geometry when app modules finished loading. Mobile-first collapsed CSS plus a no-JavaScript navigation override removed that initial shift; one matched 360px lab comparison changed initial CLS from 0.1266 to 0.0034. Full final metrics/counts are recorded below. No external startup API calls were observed with the fresh fixture.

New/refined files: `site/src/{archive-panel,catalogue-state,project-navigation,share-link,refinement-i18n,project-evidence,app,project-panel,portfolio,i18n}.mjs`, `site/data/project-evidence.json`, index/CSS, `scripts/validate-content.mjs`, extended browser runner, new catalogue/evidence/audit tests, package/workflows and current documentation. Existing real snapshot and artwork remain unchanged. Native ESM, Node 22, no dependencies/backend/service worker, no commit/push/deploy. Owner-approved CV/career/contact, articles/demos and canonical glyph sources are still missing; PWA remains deliberately deferred.


Final refinement evidence: `npm run browser:check` **79/79 passed**, exit 0, zero browser exceptions/console errors, **108 PNGs** and report in `.qa-artifacts/nexus2-polish-final/`. Conservative runtime source: **193300 bytes (188.77 KiB)**, below 300 KiB. Root/project metadata remained idempotent and the final generated artifact passed its 38-file content audit.
- 360px EN/Obsidian local initial sample: FCP 80 ms, LCP 80 ms, initial CLS 0.0034, external startup requests 0.
- 1280px EN/Obsidian local initial sample: FCP 72 ms, LCP 80 ms, initial CLS 0.0015, external startup requests 0.
Contrast samples: normal 13,946 / min 5.940:1; large 1,460 / 5.592:1; borders 3,074 / 3.899:1; focus 50 / 6.863:1. Source-pinned project dialog visually reviewed. Lab conditions and unmeasured accessibility/platform areas above apply. No deployment or zero-risk claim.

## Atmosphere and ranking · 2026-12-13

Local Windows, Node 26.13.0, Chrome stable: 134/134 Node tests, content audit passed (41 files), 79/79 browser scenarios with zero browser exceptions and zero console errors. Sampled computed contrast minimum 6.23:1 normal/large text, 3.90:1 control borders, 6.86:1 focus indicators. Initial lab sample: 360px FCP/LCP 112 ms, CLS 0.0033; 1280px FCP/LCP 264 ms (was ~60 ms before image decode), CLS 0.0008; zero external startup requests.

The browser contrast probe composites computed background colours and cannot see image pixels. Image-backed worst cases were therefore computed from pixels decoded from the published WebP: the night-graded atmosphere's brightest pixel (L 0.0456) gives muted 5.43:1, gold 5.98:1, control borders 3.10:1 with no obsidian veil; the parchment veil over its darkest pixel gives muted 5.33:1, gold 5.01:1, borders 3.14:1 before the lightening sepia. The Connection card over the panorama's brightest/darkest pixel keeps muted ≥5.38:1 and borders ≥3.08:1. Stars are a decorative texture weighted to the margins; a star under a glyph is not counted.

Viewport screenshots (1440×900 both themes, 390×844 obsidian) were inspected for the hero, featured cards and Connection. Deploy run 49140938422 failed in the pre-publication browser step while CI for the same commit passed; for the next commit CI run 49146350289 failed in the same step while Deploy passed and published. The browser gate is therefore intermittent on GitHub-hosted runners; logs need authentication and were not read, so the root cause is unconfirmed.

### Browser gate under runner-like load · 2026-12-13

`NEXUS_CPU_THROTTLE=4|6 npm run browser:check` emulates slower CPUs through CDP. Before the fixes: 6× failed with a 23 px overflow at 768px (rotated orbit boxes), then with `CDP timeout`; 4× failed with `CDP timeout: Input.dispatchKeyEvent`; disabling all animation made 4× and 6× pass, isolating the cost to continuous animation. After the fixes a navigation race surfaced (`null.classList` while the next document was loading) and was fixed. Final: 79/79 scenarios at 1×, 4× and 6× with zero browser exceptions and zero console errors; 134/134 Node tests; content audit passed.

With all fonts forced to Verdana (a wide proxy for Linux fallbacks) the gate failed at 320px German: About's single grid track grew to fit "Ingenieurdisziplin." in the quote. After `minmax(0,1fr)` and word breaking, 79/79 passed with wide fonts too. Hosted runs of 6e5cb73 still failed, so this is a candidate, not a confirmed cause.

The public annotation on Deploy 49155652238 (615d36a; CI 49155652250 passed) read: "No browser harness protocol errors", actual `[{"code":-32602,"message":"Invalid InterceptionId."}]`. After routing every `Fetch.fulfillRequest` through a helper that tolerates only that abandoned-request case: 79/79 at 1× and 4× throttling, 134/134 Node tests.
