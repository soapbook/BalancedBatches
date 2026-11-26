# Maintenance pass

_Completed November 16, 2026_

Updated the pinned development tools oxfmt from 0.78.0 to 0.79.0 and oxlint from
1.93.0 to 1.94.0, including their platform bindings in the lockfile. npm's registry
reported the other direct dependencies current. Transitive packages remain within
their parent packages' supported version constraints; no overrides were introduced.
There are no application runtime dependencies.

Reviewed workspace validation, saved-record merges and conflict handling, archive
restoration, draft serialization, purchase-price conversion, and recipe mass
calculations. No additional substantiated defect was found in this targeted pass.
Storage formats and backup compatibility are unchanged.

Validation:

- `npm ci` installs the updated lockfile successfully.
- `npm run check` passes formatting, strict type checking, lint, and all 196 tests.
- `npm run build` produces the static site and both research report downloads.
- `npm audit` reports zero known vulnerabilities; `npm outdated` reports no outdated
  direct dependencies at the time of this pass.
- All 198 local Markdown file links checked outside the immutable report resolve.
- The original report retains SHA-256
  `45cc2c9e00054d6afcf70956239c4d0c9e2d79ca0571ff8732f7aa24e259dd88`.

This pass uses source review and automated checks. It does not repeat the historical
browser coverage, refresh external research evidence, or publish a hosted snapshot.
No browser data was accessed or changed. Build output and installed dependencies
remain ignored by Git.
