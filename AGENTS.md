# Agent guidance

- Follow [development](docs/development.md) for setup, checks, and publishing. Run `npm run check` and `npm run build` for changes; keep native Node/npm workflows usable.
- For app changes, follow the [Basaltwater preview steps](docs/development.md#basaltwater-development) to verify the live preview for this checkout. Keep host details and raw captures outside Git.
- Use Inkscape and editable SVGs for [artwork](docs/interface.md#appearance). Do not use generative AI for images.
- The browser stores user work locally. Preserve existing data and backup compatibility when changing storage; use synthetic data for testing.
- Research claims need traceable sources, material and study limits, and dates where appropriate. The [research index](docs/research/README.md) maps maintained data. Preserve the original report byte-for-byte.
- Keep generated `dist/` and dependencies out of Git. See [build output and evidence](docs/development.md#build-output-and-evidence) for cleanup.
- Document behavior changes and verify relevant calculations, links, and interface behavior as described in the development guide.
