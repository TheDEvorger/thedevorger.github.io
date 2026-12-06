# Architecture
```mermaid
flowchart TD
 A[GitHub public API] --> B[Node snapshot sync in Actions]
 B --> C[site/data/github.json]
 C --> D[GitHub Pages static artifact]
 D --> E[Browser ESM UI]
 A -. stale snapshot .-> E
 E --> F[Model validation and filters]
 F --> G[Safe DOM rendering]
```
- index.html: semantic shell; assets: tokens, SVG.
- model.mjs: pure normalization, trusted URLs, filtering and ordering.
- github.mjs: timeout, bounded pagination (20 pages), public owner restriction.
- i18n.mjs: locale dictionary; app.mjs: UI state, render, local settings.
- sync.mjs: atomic snapshot; serve.mjs: local loopback preview only.
Contract: {kind, fetchedAt, complete, profile:{public_repos,followers}, repos:[{name,description,language,stargazers_count,forks_count,updated_at,archived,fork,private}]}. Unknown counts aren't zero. Aggregate stars only for complete catalogue. Render snapshot, try live if missing/stale (>24h); retain snapshot on error. CI sync failure stops deploy, keeps prior successful site. Extract feature modules as complexity increases. No runtime backend.

## Project details and releases

- `project-api.mjs`: verifies public repository ownership before bounded, unauthenticated README or release requests. Metadata must name TheDEvorger and the requested repository; redirects and credentials are disabled. A shared 10-second deadline and caller cancellation cover each operation.
- `project-panel.mjs`: native modal dialog with translated metadata, loading/missing/error states, retry, Escape close, explicit Tab/Shift+Tab wrapping and focus restoration. Pending requests cannot overwrite a different or closed project. README cache holds at most eight entries.
- `markdown.mjs`: a documented Markdown subset rendered with DOM creation and text nodes. Supports headings, paragraphs, lists, blockquotes, fenced/inline code, emphasis and trusted links. HTML remains literal text. Images become labels or manually opened GitHub links. No image loading, HTML parser or `innerHTML`. Limits: 512 KiB UTF-8, 4,000 lines, 10,000 DOM nodes. Unsupported syntax remains text.
- `releases.mjs` / `release-panel.mjs`: loads published releases only when the native disclosure opens. Tag/name/filename search, explicit prerelease labels, byte sizes and manual download links. Fetches at most five pages of 100 releases, 100 files per release and 2,000 files total. Rejected records and limits set `complete:false`; failures discard partial network results. Four-entry in-memory cache, refresh and cancellation; no binary fetches.
- `atlas.mjs`: counts the primary language of every loaded repository once, including forks/archives and unclassified records. Percentages use loaded repository count; this is neither language byte volume nor a proficiency measure. Selecting a language filters the project catalogue.

Snapshot parsing whitelists profile counts, normalizes dates, rejects unsafe/private/foreign records and removes duplicate names. Dropped records, starter data and a mismatch with `public_repos` prevent completeness. Invalid/future timestamps cannot suppress live refresh. Language/theme alone persist in localStorage; project data caches are memory-only.

## Build and metadata

`scripts/metadata.mjs` consumes `NEXUS_SITE_URL` from `actions/configure-pages`'s actual `base_url`. It stages canonical/Open Graph/Twitter/WebSite metadata, one-URL sitemap and robots files before artifact upload. No guessed deployment URL, person credentials, fabricated dates or language routes. Root and project Pages paths are supported; custom domains require an explicit policy update. Existing owner metadata outside managed markers causes a reviewable build failure. `share-card.svg` and its 1200×630 PNG use the existing provisional geometry; `npm run share:card` regenerates the raster with Chrome/Edge.

The independent CDP browser runner has no package dependencies, uses an isolated temporary profile, serves local fixtures and intercepts external traffic. Fixtures and screenshots remain outside `site/`. CI runs Node and browser checks; only the deploy job gets Pages write/OIDC permissions, and only `site/` is uploaded. Actual authorized CI and Pages execution was verified on 2026-12-06; release evidence is recorded in docs/QA.md.

## Public activity sample (NEX-204)

`activity.mjs` reads `/users/TheDEvorger/events/public` only on explicit request, with a required allowlist from the validated catalogue. It validates public visibility, actor, owner/repository, ID, type and strict timestamp, drops raw payloads, deduplicates IDs and counts events once. Each response is limited to 1 MiB, three pages/300 events and a shared 10-second deadline; events older than 30 days or in the future are excluded. `complete` is always false because even an exhausted endpoint is not a full contribution history. `activity-panel.mjs` renders five event categories, observed dates and at most 20 recent matching records through safe DOM nodes. No activity data or token is persisted; empty/errors are explicit. Methodology excludes private, foreign and unlisted repositories and discloses GitHub delays up to six hours.

## Curated roadmap (NEX-203)

`roadmap.mjs` keeps five product milestones derived from the supplied TASKS plan. It renders translated available/content-needed/planned/assets-needed states without dates or action buttons. Unit tests compare available/unfinished status against the independent task board so later completion requires updating the public roadmap. The product shows capability-level milestones rather than internal repository/permission tasks. Missing content/assets are described without creating invented articles or glyphs.
