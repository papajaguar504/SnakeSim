---
description: Spec a feature against the vault rules before any code is written
argument-hint: <feature name>
---

Spec this feature: $ARGUMENTS

Do not create or modify any file during this command. Spec only; wait for approval before writing code.

1. Read: `CLAUDE.md`, `space/tests/architecture.test.js`, `docs/vault/Roadmap.md`, `docs/vault/Generation-Rules.md`, `docs/vault/Code-Notes.md`. Read other vault files (Factions.md, Anomaly-Spec.md, Backlog.md) only if the feature touches them.
2. List what the vault marks **Decided** for this feature, and what is **Open**, **Proposed** or "not doing for now". Quote the file for each. Flag any part of the request that falls under Open or out of scope.
3. If any Open design question must be answered before coding, stop here and list those questions, one at a time, with a recommendation for each. Do not guess an answer and do not build around it.
4. Only when nothing blocking is Open, propose for approval:
   - Pure, deterministic data schemas (plain data, one master seed, a derived stream per subsystem, no `Math.random`, clock or DOM in `core/`).
   - File placement, checked against the architecture test (layers, allowed folders). A new folder, layer or dependency is a design decision: say so and ask.
   - Where numbers go in `space/core/config.js`.
   - The unit tests, and how they stay deterministic.
   - Which `docs/vault/` files change in the same commit (Code-Notes.md, Backlog.md, Roadmap.md, Credits.md for any study used).
   - What a real-browser check would cover, if the player can see the change.
5. Keep the generated system record (`generateSystem` output) read-only. Player or faction changes go in separate maps keyed by id. Player actions go through pure state-transition functions in `core/`, not through `ui/` writing to `sim`.
6. End with the exact approval question, in a paragraph of its own.
