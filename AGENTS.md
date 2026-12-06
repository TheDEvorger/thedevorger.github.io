# Nexus engineering contract
Read PROJECT.md, TASKS.md and docs/ before editing. Inspect git state, preserve user changes. Start with highest-priority unchecked task; work in small vertical slices: contract, implementation, tests, docs. Never push or deploy without owner authorization.
- Native ESM, Node 22, no dependencies for v0.1. React/TypeScript migration requires ADR and parity tests.
- Use safe textContent, trusted URLs, no unsanitized HTML, no client tokens, no invented data.
- Update EN/TR/DE, both themes, responsive and keyboard behavior. Follow design tokens.
- Run npm test and browser checks; report exact outcomes, update TASKS and DECISIONS. Verify official docs for external API/action changes.
- Role guidance: .claude/agents; reusable Codex skills: .agents/skills. Dispatch subagents only if supported. Never claim autonomous staff exists if not launched.
- Final report: changed files, evidence, blockers, next actions. Do not claim deployment without verification.
