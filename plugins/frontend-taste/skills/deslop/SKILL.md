---
name: deslop
description: >-
  Remove AI-generated code and UI slop from the current diff without altering
  behavior. Use after writing code or before committing to strip noisy comments,
  redundant defensive checks, unnecessary wrappers, type-escape casts, dead
  code, and visual SVG/CSS decoration tells.
version: 2.0.0
---

# Deslop — Precision Diff Cleanup

Inspect the current branch diff (`git diff main...HEAD` or `git diff`) and strip every trace of AI-generated slop while keeping behavior identical.

## Scope & Guardrails

- Touch **only** lines introduced or modified in the current task/branch.
- Never silently change contracts, delete failing test assertions, or weaken input validation at true external trust boundaries (HTTP handlers, CLI flags, env parsing, DB deserialization).
- Preserve required lint/compiler pragmas only when genuinely unavoidable and justified.

## 1. Comment & Narration Purge

- Delete `//`, `/* */`, `#`, `<!-- -->`, and `--` comments that narrate obvious code (`// increment counter`, `// handle error`, `// render hero section`, `/* styles for card */`).
- Delete stale section-divider banners (`// ==============`), changelog comments (`// Updated by AI`), and commented-out dead code blocks.
- Keep only self-documenting identifier names and narrow helper extractions where logic would otherwise be unreadable.

## 2. Defensive-Boilerplate Purge

- Remove redundant null/undefined/type checks on values already guaranteed by TypeScript/Rust types or validated upstream in trusted internal call paths.
- Remove empty or log-and-swallow `try/catch` blocks (`catch (e) { console.error(e); }`) that hide real failures.
- Collapse one-line single-caller pass-through wrapper functions and premature single-implementation interfaces.
- Remove duplicated fallback ladders that mask bugs instead of failing fast on the single canonical path.

## 3. Type & Import Hygiene

- Remove escape-hatch casts (`as any`, `as unknown as X`, `@ts-ignore`, `# type: ignore`) introduced only to silence a fixable type mismatch.
- Remove unused imports, unused variables, dead feature flags, and debug `console.log` / `print` / `dbg!` statements.

## 4. Frontend, CSS & SVG Slop Purge

- Remove decorative AI-tell white sheen lines, glued-on highlight glints, unrequested pulsing/glowing orbs, redundant `will-change` declarations, and redundant nested wrapper `<div>` elements.
- Replace raw magic-number Tailwind utility chains that repeat identically across siblings with cohesive component structure or existing semantic tokens.
- Collapse boolean prop proliferation (`isPrimary`, `hasBorder`, `isCompact`, `withIcon`) into explicit variants or composable children where introduced in the diff.

## 5. Verification Before Finishing

1. Run `git diff --stat` to confirm cleanup only shrank or clarified touched files.
2. Re-run the project's build, typecheck, linter, or tests after editing to prove behavior is unchanged.
3. Report concisely: files cleaned, categories removed, and verification command exit status.

## Absorbed Simplification, Execution & Verification Protocols
- **Code Simplification (`simplify`):** [`references/absorbed/simplify/GUIDE.md`](references/absorbed/simplify/GUIDE.md)
- **Empirical Verification Gate (`verification-before-completion`):** [`references/absorbed/verification-before-completion/GUIDE.md`](references/absorbed/verification-before-completion/GUIDE.md)
- **Continuous Plan Execution (`executing-plans`):** [`references/absorbed/executing-plans/GUIDE.md`](references/absorbed/executing-plans/GUIDE.md) & `references/absorbed/executing-plans/references/`
