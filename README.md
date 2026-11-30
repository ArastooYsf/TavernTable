# TavernTable (میز ماجرا)

Free, lightweight, offline-first virtual tabletop for D&D 5e. DM-hosted, data-frugal, English + Persian (RTL).
Unofficial; not affiliated with Wizards of the Coast. Design: [docs/design.md](docs/design.md).

## Run
```bash
corepack enable && pnpm install
pnpm dev        # http://localhost:5173
pnpm test
pnpm build      # PWA output in apps/web/dist
```
## Status
M0 Foundation: PWA shell, i18n en/fa + RTL, first-launch screen, theme tokens, IndexedDB, `.tavern` Session Pack.
