# BSync browser extension

<p align="center">
  <img src="public/logo.svg" alt="BSync logo" width="160" height="160" />
</p>

BSync synchronizes room navigation and media playback across Chrome and Firefox.
This repository contains the WXT extension, its local modules, and the store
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

Artifacts are written to `.output`. Chrome can load
`chrome-mv3` as an unpacked extension. Firefox can load
`firefox-mv3/manifest.json` as a temporary add-on.

### Shared code

The invite codec, WebSocket protocol and UI styles live in `lib/`.
The server and web repositories keep their own copies of the shared code. Apply WebSocket protocol changes in both this
repository and `bsync-server`. Apply invite codec and UI token changes here
and in `bsync-web`.

## Versioned releases

Use **Release extension** on `main` to prepare a shared Chrome and Firefox
version from `package.json`. Choose `patch`, `minor`, `major`, or `none` for an
untagged version. A dry run builds both ZIPs, lints Firefox, rebuilds it from
the source archive and saves the packages with SHA-256 checksums. If both
public URLs are unset, a branch preview uses local endpoints.

Configure the following Actions variables before a production release.

- `DEFAULT_SYNC_SERVER` is the WSS relay for **creating** a room. A guest
  connects to the validated `serverUrl` in the invitation.
- `PUBLIC_WEB_ORIGIN` is the HTTPS origin used to generate links and authorize
  the web bridge on `/invite`.
- `WXT_FIREFOX_EXTENSION_ID` is the public Firefox GUID. It defaults to
  `bsync@badtochka` and must match the AMO listing. A repository secret of the
  same name is also supported. This value goes into the public manifest.

Disable **dry_run** to commit the version and public settings, push `main`
and `vX.Y.Z` atomically after validation, and create a GitHub Release. Its
assets are the Chrome ZIP, unsigned Firefox ZIP, Firefox review sources and
`SHA256SUMS`. The current relay image must have built successfully.

You can also push a `vX.Y.Z` tag on a commit in `main` with that exact version
and a production `release-config.json`. Tag builds use the recorded settings.
Tag pushes publish to GitHub only. To retry after a tag was pushed, run
**Release extension** on that tag with `none`. Older versions are rejected
and published assets are preserved.

### Optional store submission

On a live manual release, set **stores** to `firefox`, `chrome` or `both`.
The default is `none`. Both store jobs download the checksummed packages
from the GitHub Release and can run independently. For a retry, select the
release tag in the corresponding store workflow. Only releases with the
browser ZIPs, sources and checksums support this path.

- **Publish Firefox Add-on** needs the secrets `FIREFOX_JWT_ISSUER` and
  `FIREFOX_JWT_SECRET`. It defaults to `listed`. Manual runs can select
  `unlisted` or validate AMO credentials with **dry_run**.
- **Publish Chrome Web Store** needs `CHROME_EXTENSION_ID` and
  `CHROME_PUBLISHER_ID` as variables or secrets, and the secret
  `CHROME_SERVICE_ACCOUNT_KEY` containing the JSON key for a service account
  linked in the Chrome Web Store Developer Dashboard. Manual runs can
  disable **publish** to upload only. A dry run checks item settings and
  the ZIP without authenticating or uploading.
