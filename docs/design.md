# TavernTable — Design Document

> A free, lightweight, offline-first virtual tabletop for D&D (5e / 2024 rules) built for phones and PCs, for DMs and players with expensive, slow, or unstable internet.
> Persian name: **میز ماجرا**. Status: **Draft v0.2 — design phase**.

---

## 1. Vision and Principles

One app where the DM runs a whole session — map, tokens, sheets, inventory, dice, music — and everyone sees changes **live**, including tokens *while* they are being dragged.

Inspirations: **Owlbear Rodeo** (instant maps/tokens), **d20-loot-tracker** (serious inventory), plus a **pixel-art map builder** and **Persian-first RTL** UI.

1. **Zero running cost.** No paid servers. Free tiers or self-hosted only.
2. **Data-frugal.** Every feature has a byte budget (§5). Heavy files are shared once, never streamed.
3. **Offline-first.** After install, everything except live sync works with no internet.
4. **TCP-first transport.** UDP/WebRTC is unreliable on many networks (notably Iran); never required.
5. **DM-hosted and DM-authoritative.** The DM's device holds the truth; secrets never leave it.
6. **Phone and desktop are equal.** Responsive, touch-friendly, light.
7. **Bilingual.** English and Persian, full RTL, chosen on first launch.

**Non-goals (v1):** voice/video, 3D, full spell automation, bundling official copyrighted content, user accounts on a central server.

---

## 2. Technology Decisions

| Area | Decision | Why |
|---|---|---|
| Delivery | **One web codebase, three shells**: PWA, Android APK (Capacitor), Desktop (Tauri) | Works without app stores; APK/zip can be shared via messengers and local stores; desktop can host a LAN server |
| Language | **TypeScript** (strict) | Shared types across client/relay |
| UI | **React + Vite**, **Tailwind**, **Radix UI**, CSS logical properties | Small, accessible, RTL-ready |
| State | **Zustand** + immer; **op-log** (CRDT-lite) for synced state | Small deltas, easy replay and resume |
| Map renderer | **PixiJS v8** (WebGL, Canvas fallback) | Fast animated sprites on weak phones |
| Local storage | **IndexedDB** (Dexie) | Autosave, offline, large files |
| Transport | **WebSocket (TCP, :443)** via a tiny relay; **LAN WebSocket** via desktop host; WebRTC only as optional bonus | Survives UDP filtering; LAN works with no internet |
| Wire format | **MessagePack** + optional deflate; quantized numbers | Tiny frames |
| Relay | **Cloudflare Worker + Durable Object** (free tier) or **Node script** on any VPS; relay URL is user-configurable | Replaceable, can be hosted domestically |
| Audio | **Howler.js** (Web Audio) | Crossfade, channels, sprites |
| i18n | **i18next** (`en`, `fa`) | RTL, plurals, Persian digits option |
| PDF | **pdf-lib** / print CSS, **Shabnam FD** font for Persian | Correct shaping, consistent look |
| Tests | Vitest, Playwright (phone + desktop), network-throttling tests | |
| Repo | pnpm monorepo | |

**Rejected:** Supabase/central DB (limits, pausing, foreign dependency); WebRTC as the primary transport (UDP blocked/throttled); Godot/Unity (heavy, weak RTL/form UI); Google Drive sync (may be filtered).

---

## 3. Architecture

```
Players (PWA/APK) ──WebSocket──► Relay (Worker/Node) ◄──WebSocket── DM host (authoritative)
        ▲                                                   │ IndexedDB autosave
        └──────── LAN WebSocket (desktop host, no internet) ─┘
```

- **DM host** owns campaign state, generates secret rolls, filters what each player may see, and autosaves continuously.
- **Relay** only forwards bytes and buffers a few minutes of recent messages. It stores no campaign data and can be swapped by changing a URL.
- **Players** keep a local copy of their own character and cached assets; they can view and edit offline and sync back when the DM is online.
- **Session Pack (`.tavern`)**: a file with the campaign (maps, sprites, audio, sheets) shared **once** via messenger (Bale, Eitaa, Telegram) or the share sheet. In-session traffic carries only asset IDs (content hashes).
- **Identity:** no central accounts. A device holds a local key. Joining uses an invite link/QR + display name. Switching devices uses a recovery code or DM approval.
- **Cross-device for the DM:** export/import `.tavern` with the share button; optional WebDAV/Dropbox sync later. Versioned snapshots; conflicts are asked, never silently overwritten.

### 3.1 Live sync model (two channels)

| Channel | Used for | Semantics |
|---|---|---|
| `ops` | Durable changes: HP, items, sheet fields, map edits, token commit, rolls, chat | Reliable, ordered, **sequence numbers + ack**; replayed after reconnect |
| `live` | Ephemeral motion: token drag, cursors, ruler, pings, fog/draw strokes in progress, typing | **Latest-wins**, never queued, dropped if stale |

### 3.2 Live token movement (what others see while you drag)

- While dragging, the client sends `live` updates at **~10 Hz** (adaptive 4–15 Hz), containing `{tokenId, x, y}` quantized to **1/8 cell** as uint16 (about 8–10 bytes payload).
- Receivers **interpolate** between updates (lerp over ~100–150 ms) so motion looks smooth at low rates.
- **Coalescing:** if the socket is backed up, older unsent positions are discarded and only the latest is sent.
- **Relay tick batching:** the relay merges all live updates into one frame per tick (~10 Hz) per receiver.
- **Soft lock:** the first grabber holds the token (lease ~3 s, refreshed while dragging); DM can always override.
- On release, one **reliable `ops` commit** records the final cell. `live` data is never stored.
- Same mechanism for the ruler, pointer, pings, drawing, and fog brush (strokes simplified with Ramer–Douglas–Peucker before sending).
- **Low-data mode:** live updates only when the token crosses a grid cell (no interpolation traffic), cursors off.

Estimated cost (planning figure, to be measured): one active drag ≈ **1–2 KB/s** on the wire; typical session minutes of dragging are negligible compared to one map image.

---

## 4. Roles and Permissions

Roles per campaign: `dm`, `co_dm`, `player`, `spectator`. Because the DM host is authoritative, permissions are **enforced by the host**: it rejects any op the sender is not allowed to perform, and only sends each player the data they may see (hidden rolls, tokens, fog, DM notes are never transmitted).

| Capability | Default player | Notes |
|---|---|---|
| `map.view` | ✅ | Revealed areas only |
| `map.move_own_token` / `move_any_token` | ✅ / ❌ | |
| `map.draw` (ruler, pings / pen) | ✅ / ❌ | |
| `map.edit` | ❌ | |
| `sheet.edit_own` | ✅ | DM can lock fields |
| `sheet.view_others` | ❌ | Per-field visibility |
| `inventory.edit_own` / `transfer` | ✅ / ✅ | Transfer may need DM approval |
| `dice.roll_public` / `roll_to_dm` | ✅ / ✅ | |
| `audio.listen` / `audio.control` | ✅ / ❌ | Local mute always allowed |
| `chat.send` / `whisper_dm` | ✅ / ✅ | |

Presets: Relaxed, Standard, Strict, Custom. **Pause** freezes all player input instantly.

---

## 5. Data Budget

| Item | Target |
|---|---|
| Idle session | < 1 KB/min per client (heartbeats only, adaptive) |
| Token drag | ≈ 1–2 KB/s while dragging |
| Typical op (HP change, roll) | < 100 bytes |
| Initial join (assets cached) | < 50 KB |
| Maps/audio | **Never streamed live**; shared via Session Pack, content-addressed, cached forever |
| Images | WebP/AVIF, downscaled to the display need; pixel-art maps are tiny by design |
| App shell | < 250 KB gzipped initial JS; lazy-load Pixi and audio |

The Settings screen shows **data used this session** and offers **Low-data mode** (fewer live updates, animations off, no previews).

---

## 6. Reliability on Unstable Networks

- WebSocket auto-reconnect with exponential backoff; **resume from last acked sequence**, never a full reload.
- Relay buffers recent ops for a few minutes; the DM host also keeps the full op log.
- If the DM drops: players see "DM offline", can still read/edit their own sheet and inventory locally; edits sync later.
- DM autosave every change batch to IndexedDB; crash-safe recovery on next launch.
- Mobile hosting is supported but **desktop hosting is recommended**; Wake Lock keeps the tab alive; warnings if the host tab goes to background.
- No polling loops; all backoffs adaptive; ping interval grows when idle.

---

## 7. Module: Map (VTT)

### 7.1 Two ways to build
1. **Image map (Owlbear-style):** drop an image, calibrate the grid (square/hex/none), set scale, place tokens right away.
2. **Pixel-art builder:** assemble a map from a **tile & prop kit** like puzzle pieces.

### 7.2 Pixel-art builder
- Tools: brush, rectangle, fill, eraser, eyedropper, stamp, select/move, copy/paste, undo/redo.
- Categories: terrain, walls/doors, floors, furniture, dungeon dressing, nature (trees, rocks), lights, effects.
- Layers: ground → decor → objects → overhead → lighting; each toggleable, lockable, DM-only or visible.
- Autotiling for walls, water edges, paths. Smart props: doors/chests open, torches emit light, secret doors.
- 16×16 base tiles, atlas per category; export/import JSON/PNG.

### 7.3 Animations and the performance switch
- Animated tiles: swaying trees, water ripple, torch flicker, drifting clouds, grass, glowing runes.
- Sprite-sheet frames on **one shared ticker**.
- Modes (per device): `Full`, `Reduced` (fire/water only, lower FPS), `Off` (static, render loop idles).
- Auto-suggest `Off` on low FPS, OS "reduce motion", or Low-data mode. DM can disable animations for everyone in a scene.

### 7.4 Play features
Token snap, ruler with distance, size, rotation, conditions, HP bars (visibility configurable), light/vision radius, auras, hidden tokens, group move, initiative tracker, area templates, pings, drawing, multiple scenes, **fog of war** (manual brush first; wall-based vision later), live movement (§3.2).

### 7.5 Mobile ergonomics
Pinch zoom, two-finger pan, long-press context menu, bottom toolbar, token drawer, ≥44px targets.

---

## 8. Module: Character Sheet

A complete, clean sheet in the style of the polished PDF sheets already designed (Sariel, the Butler), now live and printable.

- Header: name, species, class/subclass, level, background, alignment, XP, inspiration.
- Abilities, modifiers, saves, **skills** with proficiency/expertise.
- Combat: AC, initiative, speed, HP (current/max/temp), hit dice, death saves, conditions, exhaustion.
- Attacks table (auto bonus/damage), **spellcasting** (DC, attack, slots, prepared, concentration, searchable list).
- Features/traits, feats, proficiencies, languages, personality, backstory, notes, companions, **homebrew features and debuffs**.
- NPC and monster variants of the same model.
- **Automation:** modifiers, proficiency bonus, passive scores, AC from armor, DC, carry capacity; click any stat to roll with Adv/Dis; level-up wizard; short/long rest.
- DM can lock fields and view all sheets side by side.
- **Export:** PDF (A4/Letter, **Shabnam FD** for Persian) and JSON.

---

## 9. Module: Inventory

- **Item fields:** name, category, quantity, weight, value, rarity, description, properties, charges, equipped, attuned, container, tags, icon.
- **Categories:** Weapons, Armor, Ammunition, Consumables, Magic items, Tools, Gear, Treasure, Quest, Food, Misc (custom allowed).
- **Containers:** backpack, bag of holding (weight multiplier), nested contents.
- **Quick actions:** ±quantity, **Use** (consume 1, optional effect roll), **Fire arrow** (ammo −1), recharge, equip, drop, give to a player.
- **Weight/encumbrance:** auto-sum from STR, variant toggle, warnings.
- **Wallet:** cp/sp/ep/gp/pp with conversion and party split.
- **Party stash and loot drops** (public or hidden; claim system; optional DM approval).
- Attunement (3 slots), charges, search/filter/sort/bulk edit, CSV/JSON import/export.
- Linked to the sheet: equipped gear feeds AC and attacks.

---

## 10. Module: Dice

- Notation: `2d6+3`, `d20 adv`, `4d6kh3`, `1d20+@str`, `3d8r1`, sheet variables.
- Modes: normal, **Adv**, **Dis**, flat ±, situational dice.
- **Visibility:** Public, DM-only (blind), Self, Group, DM secret (reveal later).
- **Authoritative:** secret and DM-only rolls are generated on the DM host; players cannot peek.
- **Auto calculation:** attack vs AC (hit/miss/crit), damage with resistances/vulnerabilities, saves vs DC, crit doubling, nat 1/20 highlights, concentration, death saves.
- Saved roll templates and macros; DM can request rolls ("everyone roll Perception"), set hidden DCs, undo, and use a clearly logged optional fudge.
- Optional animated dice (off with animations).

---

## 11. Module: Audio

- Channels: Music, Ambience, SFX with per-user volumes.
- **Zones/scenes** bind playlists; scene change crossfades automatically; manual triggers too.
- Playlists: shuffle, loop, fade times, intensity layers.
- **SFX board:** pads with hotkeys, volume, cooldown; DM triggers, everyone hears.
- **Sources:** audio files included in the Session Pack (default; zero streaming cost), direct URLs, and optionally **DM system-audio capture** over a media channel where the network allows it. No live streaming by default.
- Sync via `{track, startedAt, position}` so late joiners align.
- Players: local mute/volume only. "Tap to enable sound" for autoplay rules.

---

## 12. Module: DM Panel and Messaging

- Dashboard: online players, HP/conditions/AC, passive perception, quick access to all sheets and inventories.
- Full visibility: all rolls (including secret), hidden tokens, all messages and changes.
- Session controls: pause, lock map, kick/mute/ban, spotlight, switch scene, initiative, award XP/gold, rest party.
- Messaging: public chat, **whispers** (player↔DM, optionally player↔player) and **requests** the DM can approve or reject.
- **Log:** unified session log with filters, export, and audit trail (who changed what, when).
- DM-only notes per scene/NPC/session; handouts revealable to players.
- Kill switches for any capability, animations, audio, or live cursors. Undo of recent actions.

---

## 13. UX, Style, and Internationalization

### 13.1 First launch
Choose **language** (English / فارسی), **theme** (light/dark/system), **animations** (full/reduced/off), **data mode** (normal/low), and **role** (DM or player). All changeable later.

### 13.2 Languages
- Source language **English**; **Persian** is the second primary language.
- Full **RTL** via CSS logical properties, mirrored directional icons, `dir="auto"` for user content.
- Optional Persian digits and Jalali dates. Strings only in `locales/{en,fa}.json`.

### 13.3 Visual identity
- Warm tabletop feel: parchment/wood in light mode, deep dungeon tones in dark, subtle pixel-art accents.
- Tokens: `--bg --surface --text --muted --accent (crimson) --accent-2 (gold) --success --danger`, radius, spacing, elevation.
- Fonts: UI **Inter** + **Vazirmatn**; PDF **Shabnam FD**; pixel font only for small decorative labels. Icons: Lucide + custom.
- Motion is short and purposeful; respects `prefers-reduced-motion` and the in-app switch.

### 13.4 Layouts
Phone: bottom nav (Map, Sheet, Inventory, Dice, Audio, More). Tablet: collapsible side panels. Desktop: resizable docks, shortcuts, multi-panel DM view. WCAG AA, keyboard navigation, colorblind-safe icons.

---

## 14. Legal and Content

- Rules content limited to **SRD 5.2 (CC-BY-4.0)** plus our own text; attribution page included.
- No bundled official spells/monsters/art. Users may add private homebrew.
- Pixel assets: original or CC0/permissive; track licenses in `assets/LICENSES.md`.
- Unofficial; "Dungeons & Dragons" is a Wizards of the Coast trademark and is not used in the app name.
- Privacy: no central server stores user data, no ads, no trackers.

---

## 15. Security

- Host-side validation of every op and per-viewer data filtering; secrets never transmitted.
- Invite links: random, revocable, expiring, role-scoped. Relay rooms are unguessable IDs.
- Transport encryption via TLS; optional end-to-end encryption of op payloads with a per-campaign key shared in the invite (relay then sees only ciphertext).
- Rate limits for chat, dice, and uploads; validate file type/size; never execute uploaded files.

---

## 16. Roadmap

| Milestone | Scope |
|---|---|
| **M0 Foundation** | Monorepo, CI, shell (PWA), i18n en/fa + RTL, first-launch screen, theme tokens, IndexedDB, Session Pack format |
| **M1 Live core** | Relay + LAN host, op-log sync, `live` channel, image maps, grid, tokens with live drag, chat, public dice |
| **M2 Sheets and Inventory** | Full 2024 sheet, auto calcs, PDF export, inventory, stash |
| **M3 Dice and DM tools** | Secret rolls, roll requests, DM panel, logs, whispers, permissions UI |
| **M4 Pixel builder** | Tile kit, autotiling, layers, animations and switch |
| **M5 Audio** | Zones, playlists, SFX board |
| **M6 Fog and initiative** | Fog of war, vision, initiative, templates |
| **M7 Shells and polish** | Capacitor APK, Tauri desktop, offline polish, accessibility, data-usage tuning |

---

## 17. Repo Layout

```
/
├─ apps/web/            # React + Vite PWA
├─ apps/relay/          # Cloudflare Worker + Node relay (same protocol)
├─ apps/desktop/        # Tauri shell + LAN host
├─ packages/shared/     # types, protocol, MessagePack codecs, locales
├─ packages/rules/      # SRD data, calculators, dice parser
├─ packages/map-kit/    # tile atlases, autotile rules
├─ docs/                # design.md, ADRs
└─ assets/LICENSES.md
```
Conventional Commits, strict TS, ESLint/Prettier, CI: typecheck → lint → unit → e2e (with throttled/lossy network profiles) → preview.

---

## 18. Open Questions

1. Final domain/repo availability for **TavernTable**.
2. Which relay hosts to recommend by default (Cloudflare vs. a domestic VPS) after real tests on Iranian operators.
3. Does the DM-system-audio capture work reliably on mobile browsers, or desktop-only?
4. How far to take rules automation after the core.
5. Community sharing of Session Packs, map kits, and item libraries.
