# Development and publishing

[Documentation index](../README.md#documentation)

## Setup

Use Node.js 24.22.3+ within 24.x (LTS) or 26.13.1+ within 26.x (Current). Install the locked
dependencies and start Vite.

```sh
npm ci
npm run dev
```

Vite binds to loopback. Open the URL printed by the development server. Machine-specific service
configuration belongs outside Git.

## Commands

| Command                             | Purpose                                                        |
| ----------------------------------- | -------------------------------------------------------------- |
| `npm run fmt` / `npm run fmt:check` | Format or check source and maintained documentation with oxfmt |
| `npm run lint` / `npm run lint:fix` | Check or fix supported findings with oxlint                    |
| `npm run typecheck`                 | Check application, scripts, and tests with strict TypeScript   |
| `npm test`                          | Run calculation, storage, and source-integrity tests           |
| `npm run check`                     | Run formatting, type checking, lint, and tests                 |
| `npm run build`                     | Type-check and build the static site into `dist/`              |
| `npm run preview`                   | Serve the built site on loopback                               |

[package.json](../package.json) and [package-lock.json](../package-lock.json) pin the tooling. Node's
built-in TypeScript support runs tests and the build script; `tsc` checks their types. The
[GitHub check workflow](../.github/workflows/check.yml) runs installation, checks, and the build
on pushes to `main`. Run `npm run check` and `npm run build` locally before submitting a pull
request. The repository's Actions policy allows only push and manual dispatch events. There are no
application runtime dependencies. Keep generated `dist/` output out of Git.

Vite warns when a minified JavaScript chunk exceeds 600 kB. The entry bundle contains all tools,
and most views render when first opened. When checking startup performance, measure a cold home
load and direct tool links. Include the first visit and a repeat visit when testing navigation after
startup.

## Verify a change

Run `npm run check` and `npm run build`. Cover mass conservation, input boundaries, and relevant
source constraints when changing calculations. For documentation changes, check relative links
and heading anchors in the public export. For interface changes, exercise affected routes with
keyboard navigation, both themes, and narrow and wide viewports. Use isolated browser data and
fictional records. [Review archive](reviews/README.md)

Verify the original report's SHA-256 when the historical file is present in a development checkout.
The [research index](research/README.md#current-report) records its checksum.

## Publish the static site

### GitHub Pages

1. Push the changes you want to publish to `main` in
   [Soapbook/BalancedBatches](https://github.com/soapbook/BalancedBatches).
2. In **Settings → Pages**, choose **GitHub Actions** as the source.
3. In **Actions → Publish GitHub Pages**, choose **Run workflow** from `main`. Use the same workflow
   to publish later updates. It runs the project checks, builds with Vite, and deploys `dist/`.
4. Open the URL shown by the deployment. Check a direct link such as `#start`, the
   `deodorant-research.md` link, and a save and backup restore with fictional data.

The site uses relative asset paths, so a GitHub Pages project URL can include the repository name
as a subdirectory. [Pages workflow](../.github/workflows/pages.yml) ·
[GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

### Other static hosts

1. Run `npm run build` and use `npm run preview` to check the built site locally.
2. Upload the contents of `dist/` to an HTTPS static host. Relative asset paths support subdirectory
   hosting. The build includes both license texts, [NOTICE](../NOTICE), and the maintained report as
   `deodorant-research.md`.
3. At the final URL, check a direct tool link, the report link, and a save and backup restore with
   fictional data. Compare the served files with the build.

An address change can affect access to drafts and saved records. Give existing users time to export
their work before the move. [Move to a new site address](data-and-backups.md#move-to-a-new-site-address)

## Export source for a new public repository

Soapbook, previously Balanced Batches, moved to
[Soapbook/BalancedBatches](https://github.com/soapbook/BalancedBatches) using a reviewed source export.
The earlier private development repository retains the original
August 31 research report and third-party formulations removed during release preparation. Keep
that history private.

With the reviewed commit checked out in the private repository, run this block in Bash. The
[archive attributes](../.gitattributes) exclude the original report and local configuration.
The block prints the new checkout's path after verification.

```bash
(
  set -euo pipefail
  release_dir=$(mktemp -d)
  git archive --format=tar HEAD | tar -xf - -C "$release_dir"
  cd "$release_dir"
  git init -b main
  npm ci
  npm run check
  npm run build
  printf 'Release checkout at %s\n' "$release_dir"
)
```

Inspect the export and stage only the intended release files. Recheck new or changed presets
against their sources. Keep citations with the quantities and commentary they support, and confirm
permissions before adding complete published formulations, source documents, or images.
[Preset source review](research/README.md#preset-source-review--november-26-2026) ·
[Licensing notice](../NOTICE)

To repeat the export for another repository, commit the reviewed files in the new checkout, set
`origin` to the empty repository, and push `main`.
