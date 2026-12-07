# BSync browser extension

<p align="center">
  <img src="apps/extension/public/logo.svg" alt="BSync logo" width="160" height="160" />
</p>

BSync synchronizes room navigation and media playback across Chrome and Firefox.
This repository contains the WXT extension, its shared packages, and the store
release workflows. The [WebSocket relay](https://github.com/notbad-one/bsync-server)
and [invite PWA](https://github.com/notbad-one/bsync-web) run from their own repositories.

## Local development

Install the locked dependencies with Bun 1.3.13 or newer. Copy `.env.example` to
the repository root as `.env` to set the relay and web origins. The example uses
the local relay on port 8787 and the invite web app on port 5173.

```sh
bun install --frozen-lockfile
bun run dev
bun run dev:firefox
bun run compile
bun test
```

Create distributable ZIPs and unpacked Manifest V3 builds with these commands.

```sh
bun run zip
bun run zip:firefox
```

Artifacts are written to `apps/extension/.output`. Chrome can load
`chrome-mv3` as an unpacked extension. Firefox can load
`firefox-mv3/manifest.json` as a temporary add-on.

### Shared packages

The repositories keep local snapshots of shared packages so that each can
install and build independently. Apply WebSocket protocol changes in both this
repository and `bsync-server`. Apply invite codec and UI token changes here
and in `bsync-web`.

## Chrome Web Store release

Run the `Publish Chrome Web Store` workflow manually. It can bump `apps/extension/package.json`,
build the Chrome zip, upload it through the Chrome Web Store API, publish it, and push a matching
`vX.Y.Z` tag.

Authentication uses a Google Cloud service account linked in the Chrome Web Store Developer
Dashboard. This replaces the older OAuth client ID, client secret, and refresh token flow.

`Client ID for Chrome Extension` in Google Cloud Console is only for OAuth inside the extension
itself (`chrome.identity`). It has no client secret and is not used for CI publishing.

Required GitHub variables or secrets:

- `CHROME_EXTENSION_ID`
- `CHROME_PUBLISHER_ID`

Required GitHub secrets:

- `CHROME_SERVICE_ACCOUNT_KEY` - JSON key for a service account added under Account in the
  Chrome Web Store Developer Dashboard

## Firefox Add-ons release

Run the `Publish Firefox Add-on` workflow manually from a `v*` tag, or let the Chrome release
workflow explicitly dispatch it from the immutable tag it creates. Tag pushes alone do not publish.

Production Firefox runs build and publish only an existing `vX.Y.Z` tag that matches the extension
version and belongs to `main`. Version creation remains centralized in the Chrome release workflow;
manual Firefox runs are useful for dry-run validation or retrying an existing release tag.

Required GitHub variables or secrets:

- `WXT_FIREFOX_EXTENSION_ID` - Firefox GUID in `{UUID}` or email-like form, for example
  `bsync@badtochka`; it must match the AMO listing

Required GitHub secrets:

- `FIREFOX_JWT_ISSUER`
- `FIREFOX_JWT_SECRET`
