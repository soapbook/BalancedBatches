# Development and publishing

[Documentation index](../README.md#documentation)

## Setup

Use Node.js 26.15.0 or later within 26.x. GitHub Actions reads its runtime pin from
[.node-version](../.node-version). Install the locked dependencies and
start Vite from the project directory.

```sh
npm ci
npm run dev
```

Vite binds to loopback. Open the URL printed by the development server. The research report links
serve the maintained Markdown in both development and production builds, including deployments
under a subdirectory. Machine-specific service configuration belongs outside Git.

## Basaltwater development

Basaltwater on Debian is the reference development environment. The workbench runs in a browser
and needs a secure context for saved-work operations that use Web Locks. Loopback is sufficient
for local development. Use the Node and npm commands above on other development environments.
On a managed host, `basaltw node status --project .` shows the selected runtime.
[Basaltwater project standards](https://github.com/bluehexagons/basaltwater/blob/main/docs/agents/project-standards.md)

Import the shared [T3 Code actions](../t3.json) from the project's **Actions** menu. They run the
native commands in the selected checkout. Install dependencies in each new worktree before
running its server or checks. For a worktree with a separate server, use the loopback port Vite
prints for that checkout in T3's preview.

Use the live Basaltwater preview for development and GitHub Pages for releases. Find the existing
preview with `basaltwater-web preview list` or `basaltwater-web forward list`. Match its project
or upstream listener to the intended checkout before using it. With hot reload, open the actual
preview address and verify an asset or route affected by the change. For a supervised preview
that needs a restart, use `basaltwater-web preview restart NAME --wait 60`. For an existing
forward, use the same loopback port when restarting its development server. Keep the address
stable because saved work follows the browser origin and drafts also follow the site path.
[Basaltwater preview refresh guide](https://github.com/bluehexagons/basaltwater/blob/main/common/agent_skills/basaltwater-web-gateway/references/refresh.md)

## Commands

| Command                             | Purpose                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `npm run fmt` / `npm run fmt:check` | Format or check source and maintained documentation with oxfmt          |
| `npm run lint` / `npm run lint:fix` | Check or fix supported findings with oxlint                             |
| `npm run typecheck`                 | Check application, tests, and Vite configuration with strict TypeScript |
| `npm test`                          | Run calculation, storage, and source-integrity tests                    |
| `npm run check`                     | Run formatting, type checking, lint, and tests                          |
| `npm run build`                     | Type-check and build the static site into `dist/`                       |
| `npm run preview`                   | Serve the built site on loopback                                        |

[package.json](../package.json) and [package-lock.json](../package-lock.json) pin the tooling. Node's
built-in TypeScript support runs the tests. `tsc` checks types and Vite builds the site. The
[GitHub check workflow](../.github/workflows/check.yml) runs installation, checks, and the build
on pushes to `main`. Run `npm run check` and `npm run build` locally before submitting a pull
request. The repository's Actions policy allows only push and manual dispatch events. There are no
application runtime dependencies. Keep generated `dist/` output out of Git.

Vite warns when a minified JavaScript chunk exceeds 600 kB. The entry bundle contains all tools,
and most views render when first opened. When checking startup performance, measure a cold home
load and direct tool links. Include the first visit and a repeat visit when testing navigation after
startup.

## Build output and evidence

`npm run build` recreates `dist/`. Keep raw browser captures and logs in private storage outside
the checkout. Keep reviewed findings in the [review archive](reviews/README.md). The
[cleanup policy](../.basaltwater/cleanup.json) covers only the generated site output.

Inspect the policy and preview that rule from the project directory before any authorized cleanup.

```sh
basaltw agent storage project "$PWD" --json
basaltw agent storage clean-generated "$PWD" --rule build-output
```

On other environments, stop jobs serving `dist/` and inspect the directory before removing that
generated output with local tools. Use `npm ci` to recreate the locked dependencies separately.

## Verify a change

Run `npm run check` and `npm run build`. Cover mass conservation, input boundaries, and relevant
source constraints when changing calculations. For documentation changes, check relative links
and heading anchors in the public export. For interface changes, exercise affected routes with
keyboard navigation, both themes, and narrow and wide viewports. Use isolated browser data and
fictional records. [Review archive](reviews/README.md)

Chromium is the baseline used in recorded browser reviews. Use Basaltwater's
[browser-testing workflow](https://github.com/bluehexagons/basaltwater/blob/main/common/agent_skills/basaltwater-browser-testing/SKILL.md)
or open the loopback app in a clean browser profile and exercise the same routes.
Run any additional browser or platform checks the change calls for and record which you tested.
The npm check and build commands run without a browser installation.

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

Balanced Batches moved to [Soapbook/BalancedBatches](https://github.com/soapbook/BalancedBatches)
using a reviewed source export. The earlier private development repository retains the original
August 31 research report and third-party formulations removed during release preparation. Keep
that history private.

With the reviewed commit checked out in the private repository, run this block in Bash. The
[archive attributes](../.gitattributes) exclude the original report and private local configuration.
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
