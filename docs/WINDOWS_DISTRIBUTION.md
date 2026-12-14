# Windows distribution

## Current implementation

Print App uses Electron to package the existing Vite/React application as a Windows NSIS installer. The web build remains separate. Electron uses a sandboxed renderer with context isolation and a narrow preload API.

The installer is configured for per-user installation, Start Menu and desktop shortcuts, and preservation of application data on uninstall. The app's IndexedDB data remains in the user's Electron profile, not in the installation directory.

## First release

1. Merge the desktop distribution branch into `main`.
2. Confirm GitHub Actions has permission to create releases.
3. Create and push a semantic version tag, for example `v1.0.0`.
4. The `Release Windows installer` workflow builds the desktop assets and publishes the NSIS installer to the same repository's GitHub Release.
5. Verify the release contains the `.exe` installer and `latest.yml`.

Download page: https://github.com/Layo12gamer/PrintApp/releases/latest

## Subsequent updates

Push a new version tag (for example `v1.0.1`). The workflow publishes the new installer and updater metadata. Packaged desktop installations check GitHub Releases on startup, download available updates automatically, and install them when the app exits.

The updater must be validated with two real packaged versions before automatic updates are advertised as production-ready.

## Development

- Web development: `bun run dev`
- Web build: `bun run build`
- Desktop asset build: `bun run build:desktop`
- Windows installer: `bunx electron-builder --win nsis --x64 --publish never`

For a local installer build, install the desktop dependencies first with `bun add -d electron electron-builder` and `bun add electron-updater`. Keep `bun.lock` in sync and commit it.

## Signing and SmartScreen

The initial installer is unsigned unless a Windows code-signing certificate is configured in CI. Windows may show an unknown-publisher or SmartScreen warning. Do not bypass security warnings. A trusted Authenticode certificate should be configured through GitHub Actions secrets before broad distribution.
