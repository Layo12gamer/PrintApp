# Windows distribution

## Packaging design

Print App uses Electron to package the existing Vite/React renderer as a Windows NSIS installer. The browser build remains separate. Electron uses a sandboxed renderer, context isolation, disabled Node integration, and a narrow preload bridge.

The installer is configured for per-user installation, Start Menu and desktop shortcuts, and preservation of application data on uninstall. Electron serves the packaged Vite output through a temporary loopback-only HTTP server. This preserves the app's existing root-relative asset URLs and avoids changing the normal web build.

## First release

1. Merge the desktop distribution pull request into `main`.
2. Confirm the GitHub Actions workflow has permission to create releases.
3. Open **Actions → Release Windows installer → Run workflow** on the `main` branch for the first release. The version is read from `package.json` (currently `1.0.0`). Alternatively, push a matching semantic version tag such as `v1.0.0`.
4. The workflow builds the app on Windows and publishes the NSIS installer to this repository's GitHub Release.
5. Verify the release contains `Print-App-Setup-1.0.0-x64.exe` and `latest.yml`.

Download page: https://github.com/Layo12gamer/PrintApp/releases/latest

## Subsequent updates

Push a new version tag after updating `package.json` (for example, version `1.0.1` with tag `v1.0.1`). The workflow publishes a new installer and updater metadata. Packaged desktop installations check GitHub Releases on startup, download available updates automatically, and install them when the app exits.

The preload exposes a manual update-check method for a future in-app settings control. Users can also update manually by downloading and running the newest installer from Releases. Verify a real update from one packaged version to the next before describing automatic updates as production-verified.

## Development

- Web development: `bun run dev`
- Web build: `bun run build`
- Desktop asset build: `bun run build:desktop`
- Local Windows installer: `bun run desktop:dist`

The first dependency install resolves Electron, electron-builder, and electron-updater from `package.json` and updates Bun's lockfile. Commit the updated `bun.lock` after running `bun install` locally.

## Signing and SmartScreen

The initial installer is unsigned unless an Authenticode certificate is configured in CI. Windows may show an unknown-publisher or SmartScreen warning. Do not bypass security warnings. Configure a trusted code-signing certificate through protected GitHub Actions secrets before broad distribution.
