# Sharing test builds

Testers get a real app installed from a link, built in the cloud by EAS Build with
the `preview` profile in `eas.json` (internal distribution). Expo Go is not needed.
Builds are not in any store, and only people with the link can install them.

## One-time setup (project owner)

1. Create a free Expo account at expo.dev and sign in: `npx eas-cli@latest login`.
2. Link the project: `npx eas-cli@latest init`. This adds the project id to `app.json`
   (`extra.eas.projectId` and `owner`); commit that change. The id is not a secret.

## Android: share an APK

1. `npx eas-cli@latest build --platform android --profile preview`
2. The first build asks to generate an Android keystore: let EAS create and store it.
   Never download it into the repo (`*.jks`, `*.keystore` and `credentials.json` are
   ignored for that reason).
3. When the build finishes, the terminal and expo.dev show a link and a QR code.
   Send the link; testers open it on their phone, download the APK and allow
   "Install unknown apps" for their browser when Android asks.

## iOS: needs an Apple Developer account

Internal iOS builds only install on registered devices, and need a paid Apple
Developer Program membership.

1. Register each tester's iPhone: `npx eas-cli@latest device:create`, then send them
   the link it prints. They open it on the iPhone and install the profile.
2. `npx eas-cli@latest build --platform ios --profile preview` and sign in with the
   Apple account when asked. EAS creates the certificates and profile.
3. Share the build link as for Android. A device registered later needs a new build.

## Releases

Releases come straight from `main`, which PRs and CI keep shippable. There is no
release branch yet; add `release/x.y` only when a shipped version needs a fix while
`main` already has unfinished work.

1. On an up-to-date `main`, bump `version` in `app.json` (`0.1.0` → `0.2.0` for new
   features, `0.1.1` for fixes) and merge that as a small PR.
2. Tag the merge commit and push the tag:
   `git tag -a v0.2.0 -m "v0.2.0"` then `git push origin v0.2.0`.
3. Build from that tag, not from a working copy with local changes:
   `git switch --detach v0.2.0`, run the build command above, then `git switch main`.
4. Share the new link with a few lines on what changed. Testers install it over the
   old version; their cards stay on the phone unless they uninstall the app.

Then a tester's version (shown on the build page on expo.dev) always maps to a tag,
so a bug report can be checked against the exact code they have.

## Release checklist

- [ ] Lint, typecheck, Jest and all Maestro flows pass on the commit being tagged.
- [ ] `docs/SECURITY_CHECKLIST.md` gone through for anything new since the last release.
- [ ] Tried on a phone in light and dark mode.
- [ ] `version` in `app.json` bumped, merged, and the tag pushed.
- [ ] Build made from the tag; link shared with a short note of what changed.

## Privacy

The app is offline-only and has no analytics, so testers' cards never leave their
phone. Feedback comes from them directly.

See Expo's guide: https://docs.expo.dev/tutorial/eas/internal-distribution-builds/
