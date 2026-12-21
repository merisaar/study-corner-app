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

## New versions

Run the same build command again and share the new link. Bump `version` in `app.json`
for releases testers should be able to tell apart. Test data stays on the device
between installs of the same app, unless the tester uninstalls it.

## Before sharing

- Lint, typecheck, Jest and the Maestro flows pass on the commit being built.
- The app is offline-only and has no analytics, so testers' cards never leave
  their phone. Feedback comes from them directly.

See Expo's guide: https://docs.expo.dev/tutorial/eas/internal-distribution-builds/
