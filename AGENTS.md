# AGENTS.md

StudyCorner is an offline-first Android (later iOS) app for language study. Read SPEC.md before starting any work; it is the source of truth for scope, phases and stack.

## Commands

- `npx expo start`: run in Expo Go on the phone
- `npm test`: unit and component tests with coverage
- `npm run lint` and `npx tsc --noEmit`: lint and typecheck
- `maestro test .maestro`: end-to-end flows on an Android emulator; run `npm run build:android` first (they need the built app, not Expo Go)

## Layout

- `app/`: Expo Router routes only; keep screens thin
- `src/db/`: schema, migrations, repositories; the only place that contains SQL
- `src/domain/`: pure logic (scheduling, import parsing); no React or Expo imports
- `src/features/<feature>/`: components and hooks for one feature; `src/ui/`: shared components and theme tokens
- `docs/`: any extra agent docs go here, linked from this file (sharing test builds: `docs/TESTER_BUILDS.md`); keep this file under 60 lines

## Security (non-negotiable)

1. **NO SECRETS — EVER.** No keys/tokens/passwords/cookies in code, logs, screenshots, issues, PRs, fixtures, examples.
2. **NO SECURITY REGRESSIONS.** If unsure, choose the safer option, reduce scope, add tests, and explain tradeoffs.
3. **LEAST PRIVILEGE ALWAYS.** Default-deny, minimal scopes, minimal permissions, minimal blast radius.
4. **ASSUME ALL INPUTS ARE HOSTILE.** Includes user input, files, webhooks, environment vars, DB content, and **LLM outputs**.
5. **SAFE TOOL USE.** Don’t run destructive commands or risky actions without explicit human approval.
6. **SUPPLY-CHAIN FIRST.** Pin dependencies, pin CI actions, verify provenance, and ship reproducibly.

## Agent conduct

- **MUST** keep diffs minimal and reviewable.
- **MUST** prefer secure defaults; avoid “temporary” shortcuts.
- **MUST** document security-relevant decisions in the PR description.
- **MUST** suggest companion changes (tests/docs/config) rather than leaving gaps.
- **MUST NOT** claim security compliance without evidence (tests, checks, reasoning).
- **MUST NOT** hide risky changes in refactors or large formatting-only commits.

## Testing and CI

- Run lint, typecheck and tests before calling a task done.
- Coverage: Jest enforces at least 80% (statements, branches, functions, lines); never lower the threshold or exclude files to pass. Every domain function and repository gets unit tests; every user flow in SPEC.md gets a Maestro flow.
- CI runs lint, typecheck and Jest with coverage on every PR; nothing merges while a check is red or skipped. Maestro is not required on every PR: run the flows locally before merging when a change could affect a user flow, and say in the PR whether they were run.
- Never wait a fixed time in tests; wait for visible state or a retrying assertion.
- Before merging to main, go through `docs/SECURITY_CHECKLIST.md` and state the result in the PR. If the change touches an area listed in section 0 of `docs/THREAT_MODEL.md`, fill in its template in the PR too.
- PRs: use `.github/pull_request_template.md`. Keep the summary in plain English, paste actual test/check results (leave unrun boxes unchecked with a short note), and flag anything outside the current SPEC.md phase.

## Dependencies

- Keep them to a minimum. Ask before adding anything outside the stack in SPEC.md or anything that needs a development build; the app must keep running in Expo Go.
- Pin exact versions, commit the lockfile and use `npm ci` in CI. Install Expo packages with `npx expo install` so they match the SDK. Keep them up to date through automated update PRs. A PR must not add new high or critical `npm audit` findings. Generate SBOMs once builds are distributed.

## Rules

- Build only the current phase in SPEC.md; do not start later phases unasked. Update SPEC.md when a scope or behaviour decision changes; no change logs.
- Offline only: no network calls, analytics or accounts. Keep cloud save and a web build possible (SPEC.md section 5).
- Schema changes go in a new numbered migration (`PRAGMA user_version`); never edit a migration that has already shipped. Multi-row writes run in a single transaction.
- All ts-fsrs calls go through `src/domain/scheduling`. Pass the current time in as an argument; do not call `Date.now()` inside domain code.
- Never hard-code a language; use the deck's language tags. Use theme tokens, not literal colours; every screen must work in light and dark.
- Logging: never log card text, file contents, raw rows or raw exceptions.
