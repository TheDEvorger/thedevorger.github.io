# Obsidian / Parchment
Engineering archive, restrained gothic geometry, original vector astrolabe, serif headings and system sans body. No ornamental overload or illegible fake runes.
| Token | Dark | Light |
|---|---|---|
| Background | #0c1017 | #f4efe5 |
| Panel | #141a24 | #fffaf0 |
| Text | #eee9df | #25242a |
| Secondary | #aeb7c5 | #54535c |
| Gold | #d4bd88 | #72521e |
Max content 1160px; breakpoints 850/580; 3/2/1-column grids. Focus-visible, semantic controls, reduced motion, text expansion. Temporary sigil is not canonical alphabet. Test both themes.

Interactive borders use `--control-border` (#7e899a dark / #85755d light), separate from decorative `--line`. Form placeholders use `--muted` at full opacity. Controls retain visible gold focus outlines; compact header/detail controls have at least 32px height. Decorative rules are not used as the sole boundary of controls.

Project details use a labeled native dialog, metadata definition list and readable Markdown with keyboard-scrollable code blocks. Tab/Shift+Tab stays inside the dialog; Escape restores focus to its opening project or the search field if that card no longer exists. A native release disclosure and visible search label avoid custom tab widgets. The technology atlas uses an accessible table with language buttons, repository counts and shares; long language labels wrap.

All user-facing labels, assistive labels, loading/errors and recovery controls have EN/TR/DE keys. Repository descriptions, README text and release/file names stay in their source language. New content does not imply personal credentials or canonical glyph rules. The social card reuses provisional geometry and existing identity; publication of the current prepared version was authorized under NEX-008 on 2026-12-06; canonical glyph assets remain NEX-206.

The activity observatory uses semantic definition lists and a chronological list, with translated category names and observed dates. Empty/error states never imply zero private contributions. No heatmap suggests activity outside the fetched public window.

Roadmap cards are noninteractive list items with explicit translated status text. They distinguish available features from planned/content-dependent milestones and contain no promised delivery dates or decorative buttons.

## Nexus 2.0

Keep existing colors/type and provisional art. Add semantic aliases for raised surface, focus, status, spacing/radius/motion. Desktop header has six anchors on a separate row; below 850px a labeled expanded-state menu uses Enter/Escape and focus return. No-JavaScript navigation remains visible. The hero artwork has reserved dimensions and is hidden on small screens to prioritize identity/CTA. Hero/section spacing is reduced without changing approved identity claims.

Featured/archive use the same card renderer. Three evidence branches use native disclosures, project buttons and explicit language-filter actions; empty evidence is disclosed, not visualized as skill. Forge uses visible form labels and textual progress/partial/error/cooldown. Palette uses a native dialog, visible trigger, bounded command buttons and explicit one-Escape close even inside a search input.

Approved-content mounts remain hidden until records exist. Timeline has chronological list markup, CV has print-only scope, articles hydrate on disclosure, canonical images reserve dimensions/lazy-load and demo iframes are created on request. Long labels/checksums wrap; reduced motion suppresses transitions/animation. Standalone noindex 404 shares tokens/settings and offers real recovery links.

Automated viewport/contrast/focus evidence and limits are recorded in QA.md. Viewport/DPR emulation and 200% text resizing are scoped reflow checks, not proof of every browser's zoom or full WCAG conformance.

The refinement adds visible origin/archive filter labels, a clear action, shown/total count and keyboard-accessible load-more in forty-card pages. Shared URLs have explicit copy controls and a named read-only manual fallback. Project dialogs restore opener focus after history traversal completes. Source-backed briefs reuse muted text, existing surfaces and underlined pinned documentation links; technology nodes distinguish API-language labels from documentation evidence. Search and theme changes preserve unrelated DOM/disclosure state.

## Atmosphere · 2026-12-13

Owner direction replaces the earlier "no ornamental overload" restraint with a richer, still legible atmosphere. Layers, back to front: `atmosphere.webp` (horizon, 1px blur, night-graded so its brightest pixel stays under L 0.049) under theme auras and a `--veil` (obsidian: none; parchment rgba(244,239,229,.9) with auras, plus sepia .3), a static margin-weighted starfield (obsidian only, hidden below 580px), then content. Cards, telemetry and roadmap use `--glass` with an explicit background colour, a sheen gradient and a gold/blue top hairline; hover lifts 3px. The header is frosted glass. The hero orrery places the moon inside the astrolabe's inner ring with two orbiting light points and a breathing halo. Connection frames the horizon panorama behind a `--glass-strong` card. Primary buttons use a gold gradient with a hover sheen.

Continuous motion is limited to the two thin orbits; the moon, astrolabe, halo, stars and panorama stay still because animating blended, masked, backdrop-blurred or full-viewport layers repaints every frame without a GPU. Hover lift and sheen remain. All motion stops under reduced motion; reduced transparency makes glass opaque and removes stars; forced colours remove decorative layers; print hides them.
