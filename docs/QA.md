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
