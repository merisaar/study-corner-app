## Summary

<!-- 1–3 plain-English sentences: what changed and why. -->

**Phase / Spec reference:** <!-- e.g., Phase 1 — Add/edit cards (SPEC.md §3) -->

## What Changed

-
-
-

## How to Test on Phone / Emulator

1. Run `npx expo start` and open in Expo Go (or Android emulator).
2.
3. **Expected result:**

## Screenshots / Recording

<!-- Add before/after screenshots if the UI changed (include light & dark mode). Otherwise write "No UI changes." -->

## Checks

- [ ] `npm run lint` passed
- [ ] `npx tsc --noEmit` passed
- [ ] `npm test` passed _(note coverage if `src/domain/` or `src/db/` changed)_
- [ ] Maestro E2E flows passed _(or explain why skipped)_
- [ ] Works in both light and dark mode _(if UI changed)_
- [ ] Still runs in Expo Go (no unapproved dev-build dependencies)
- [ ] Parameterized SQL only; no secrets, raw logs, or unvalidated imports
- [ ] `SPEC.md` updated _(if scope or behavior changed)_

## Risks / Notes for Reviewer

<!-- Anything fragile, deferred to a later phase, or worth double-checking. Write "None" if straightforward. -->
