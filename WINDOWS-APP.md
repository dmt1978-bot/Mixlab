# Pirahna Sound Studio — Windows desktop build

This repository now includes an Electron desktop wrapper and a GitHub Actions workflow that builds an unsigned Windows x64 NSIS installer.

## Build locally

1. Install Node.js 22 or newer on Windows.
2. Open a terminal in this repository.
3. Run `npm install`.
4. Run `npm start` to launch the desktop wrapper.
5. Run `npm run dist` to create the installer under `release/`.

## Build from GitHub

Open the repository's Actions tab and run **Build Pirahna Sound for Windows** using **Run workflow**, or push a change to one of the watched application files. Download the `Pirahna-Sound-Studio-Windows-x64` artifact from the completed workflow run.

## Current scope and limitations

This packages the existing browser-based mixer as a Windows desktop application. Existing audio import/playback, basic track controls, reference analysis, WAV export, and browser-local project/profile storage remain the current application feature set. Project and profile data are stored locally in the app's Chromium profile and are not cloud-synced.

This packaging step does **not** implement the still-missing professional DSP features: automatic vocal pitch correction, actual per-track time-stretch/warping, detailed clip editing, advanced automation, low-latency recording, or a VST3 plugin. Those require separate engineering and real audio testing. The installer is unsigned, so Windows SmartScreen may display a warning.
