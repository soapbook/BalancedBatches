# Agent guidance

- Follow [development](docs/development.md) for setup, checks, and publishing. Run `npm run check` and `npm run build` for changes; keep native Node/npm workflows usable.
- The browser stores user work locally. Preserve existing data and backup compatibility when changing storage; use synthetic data for testing.
- Research claims need traceable sources, material and study limits, and dates where appropriate. The [research index](docs/research/README.md) maps maintained data. Preserve the original report byte-for-byte.
- Keep generated `dist/` and dependencies out of Git.
- Document behavior changes and verify relevant calculations, links, and interface behavior as described in the development guide.
