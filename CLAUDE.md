# CLAUDE.md: SnakeSim

SnakeSim is a browser-based 3D space game (three.js, plain ES modules, no build step, no dependencies). The playable prototype is in `space/`. This is a PUBLIC repo (fork of kevinAlbs/SphericalSnake, MIT): never commit secrets, private notes or anything from the owner's employer, and never link private repos.

## Read first
- `docs/vault/Code-Notes.md`: how the code works and known gaps.
- `docs/vault/Roadmap.md` and `docs/vault/Backlog.md`: the plan and the to-do list. Update them in the same change when the plan changes.
- `space/CONTROLS.md`: the controls the owner has decided. Do not change, remove or "simplify" any without his explicit yes. `space/tests/controls.test.js` enforces them.
- `docs/vault/Orbit-Menu-Spec.md`: the right-click orbit menu (built).
- The game is moving beyond one star system (owner, 2026-12-13). `docs/vault/README.md` indexes the documents.
- Canon, when the work touches it: `docs/vault/Generation-Rules.md`, `Factions.md`, `Anomaly-Spec.md`. Only what is marked **Decided** may be built.
- `docs/vault/Process.md`: every idea the owner raises goes into the Backlog the same day, sized S, M or L.

## First step in every fresh clone
Run `git config core.hooksPath .githooks`. It turns on the pre-commit guard that blocks any commit while a test fails or `space/vendor/` is touched. Never use `--no-verify`.

## Guardrails (enforced, not just advice)
- `space/tests/architecture.test.js`: layering (core imports only core; only render imports three.js), core purity, folder structure, vendored three.js hash, no skipped or removed tests, no network loads in the HTML shell.
- `space/tests/controls.test.js` and the golden generator test: decided behaviour. Fix the code, never the test. A rule that really must change needs the owner's yes first, then update the test and `space/CONTROLS.md` together.
- `.claude/settings.json`: vendor edits denied; edits to CONTROLS.md, the guard tests, CLAUDE.md, hooks and settings, plus deletions, ask first; force-push and `--no-verify` denied.
- If a change needs a new folder, layer or dependency, that is a design decision: ask first, then update the architecture test and `docs/vault/Code-Notes.md` in the same commit.

## Rules
- Test: `node --test` inside `space/` (Node 22; `node --test tests/` does not work). Run it before every commit. All tests must pass.
- `space/core/` stays pure: no three.js, no DOM, same seed + same inputs = same result. One master seed, a separate derived stream per subsystem.
- Every tunable number lives in `space/core/config.js`. The system generator is frozen once saves exist (golden test in `tests/sim.test.js`).
- Do not edit `space/vendor/` (three.js r160, byte-identical to the official npm build).
- Commit and push to `master` directly. No force-push, no history rewrites. Deleting files or branches needs the owner's yes.
- Verify facts before stating them. Label guesses.
- **Science rule (owner, 2026-12-12): every aspect of this game must rely on actual scientific principles and studies.** Research before designing, cite the source next to the number or in `docs/vault/`, and say what is simplified. Log every study used in `docs/vault/Credits.md`, looked up (arXiv or Crossref), never from memory. A deliberate departure (compressed distances, an invented thing such as the Utopia world) needs the owner's yes and is recorded as one.

## Reviews and checks
- After each feature: run `/code-review` on the change and fix the real findings before calling it done.
- Any change the player can see: check it in a real browser too. If that is not possible, say it was not checked.
- At the end of each roadmap phase: run `/security-review`, and re-read `docs/vault/Science-Audit.md` against the code.
- After a push: confirm the `tests` workflow on GitHub passed.

## Keeping token use low
- Start a new session for each feature. The plan and state live in `docs/vault/`, not in the chat.
- Tests: `node --test --test-reporter=dot`. Run a single failing file alone to see its errors.
- Find the place with Code-Notes and search, then read only that part. Never read or search `space/vendor/`.
- Code review at `low`; use `medium` only when flight, orbit or generator logic in `core/` changed.
- Browser checks: one batched check per feature, half-size screenshots.

## Working style
The owner is a QA engineer: technical, but overwhelmed by long instruction lists. Give one small step at a time. He uses Windows (Command Prompt, not PowerShell). Be direct, no padding, disagree plainly when something is a bad idea.
