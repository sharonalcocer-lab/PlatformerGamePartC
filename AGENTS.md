# AGENTS.md — Steel Run (Phaser 3 Platformer)

## Project Status

**Source code is not yet implemented.** The `src/` directory is empty. The `index.html` references five JS files that need to be created:

| File | Purpose |
|---|---|
| `src/main.js` | Phaser game config + scene registration |
| `src/Scenes/Load.js` | Asset preloading scene |
| `src/Scenes/TitleScene.js` | Title screen ("Press SPACE to start") |
| `src/Scenes/Platformer.js` | Main gameplay scene (player, level, coins, physics) |
| `src/Scenes/EndScene.js` | Win screen showing gem count |

The detailed game specification lives in **DESIGN.md** — it is the authoritative reference for all gameplay, physics, and rendering details.

## Running the Game

No build step. Open `index.html` in a browser (or use a local server — Phaser needs one for asset loading):

```bash
# Python
python3 -m http.server 8000

# Node (if npx available)
npx serve .
```

Phaser 3.70.0 is bundled locally at `lib/phaser.js` — no npm, no package manager, no dependencies to install.

## Architecture

**Engine**: Phaser 3.70.0, Canvas renderer (not WebGL), pixel art mode enabled.

**Scene flow**: `Load` → `TitleScene` → `Platformer` → `EndScene`

- The `Platformer` scene restarts itself (no intermediate scene) on water death
- Pressing R during `Platformer` or `EndScene` restarts the `Platformer` scene
- `EndScene` receives the gem count as `score` in scene data

**Scripts are loaded via `<script>` tags** in `index.html`, not ES modules. Files must be loaded in dependency order: Load.js → TitleScene.js → Platformer.js → EndScene.js → main.js (last, because it references the scene classes).

## Tilemap & Level Structure

The level is a Tiled-exported JSON file at `assets/platformer-level-1.tmj`:

- **134 × 25 tiles**, 18×18 px each, rendered at 2× camera zoom
- **Two tilesets** loaded by the game as Phaser image keys:
  - `tilemap_sheet` → `tilemap_packed.png` (GID 1–112, 16 columns) — ground, platforms, water
  - `tilemap_sheet_2` → `tilemap_packed_1.png` (GID 113–292, 20 columns) — coins, flag, decorations
- **Five layers** (in depth order):
  - `Background` (depth 0) — decorative
  - `Clouds` (depth 1) — semi-transparent, animated horizontal scroll tween
  - `Ground-n-Platforms` (depth 2) — solid tiles + water hazards
  - `Foreground` (depth 3) — decorative, drawn over player
  - `Objects` — object layer placing 7 coins + 1 flag

### Collision Properties (Critical Gotcha)

Tile collision is driven by **custom Tiled properties**, not tile index ranges. The `kenny_tilemap_packed` tileset has `collides` (bool) and `water` (bool) properties on individual tiles. At runtime, you must iterate tile properties and call `setCollisionByProperty()`:

- `collides: true` → solid collision (32 tile IDs)
- `collides: false, water: true` → pass-through, kills player on overlap (IDs 13, 29, 45, 94, 95)
- `collides: false` (no water) → decorative, no collision

**The second tileset (`kenny_tilemap_packed_1`) has no collision properties.** Its tiles (including coins and flag) are handled as sprite objects from the Objects layer, not as collidable map tiles.

### Objects Layer

Tiled objects with GIDs become sprites in Phaser. Key mappings:
- **Coin**: GID 180 → `tilemap_sheet_2` frame index **67** (because 180 − 113 firstgid = 67). Tiled object name = `"coin"`.
- **Flag**: GID 225 → `tilemap_sheet_2` frame index **112** (because 225 − 113 = 112). Tiled object name = `"flag"`.

**Gotcha**: To get the correct Phaser frame index from a Tiled GID for the second tileset, subtract the tileset's `firstgid` (113). This is not needed for the first tileset where GIDs start at 1 and map directly.

## Asset Loading Keys

When implementing `Load.js`, use these Phaser loader keys consistently (DESIGN.md implies these):

| Phaser Key | Asset | Loader Type |
|---|---|---|
| `tilemap_sheet` | `tilemap_packed.png` | `load.image` |
| `tilemap_sheet_2` | `tilemap_packed_1.png` | `load.image` |
| `platformer-level-1` | `platformer-level-1.tmj` | `load.tilemapTiledJSON` |
| `platformer_characters` | `tilemap-characters-packed.png` + `.json` | `load.atlas` |
| `kenny-particles` | `kenny-particles.json` (multiatlas, references 5 PNG pages) | `load.multiatlas` |
| `coinSfx` | `powerUp7.ogg` | `load.audio` |

The particle atlas is a **multiatlas** (5 texture pages). Phaser's `load.multiatlas()` handles the page references automatically from the JSON.

## Player Physics Model

The player uses **acceleration + drag**, not direct velocity assignment. This is a common Phaser gotcha — setting `body.velocity.x` directly will be overwritten by the physics engine each frame if acceleration/drag are active. Use `body.setAccelerationX()` and `body.setDragX()` instead.

Key values from DESIGN.md:
- Horizontal acceleration: ±330 px/s²
- Drag (when no input): 2000 px/s²
- Jump velocity: −600 px/s (instantaneous `setVelocityY`)
- Gravity: 1500 px/s²

Jump is only allowed when `body.blocked.down` is true (grounded check).

## Camera

- Zoom: 2.0×
- Follow: player, lerp 0.25 on both axes
- Deadzone: 50×50 px
- Bounds: clamped to map dimensions

## Particle Effects

Four particle emitters are specified, each using a specific frame from the `kenny-particles` multiatlas:

| Effect | Frame | Trigger | Mode |
|---|---|---|---|
| Walking dust | `circle_01.png` | Grounded + moving | Continuous, follows player |
| Landing splash | `dirt_01.png` | Air→ground transition | One-shot burst (`emitParticleAt`) |
| Coin pickup | `star_07.png` | Coin collected | Start/stop burst (3ms duration) |
| Water surface | `trace_04.png` | Above topmost water tiles | Continuous, per-tile emitters |

**Gotcha**: The walking dust emitter must be explicitly started/stopped (not just frequency-based) based on the grounded+moving condition each frame.

## Audio

Browser audio context is suspended until user gesture. The game must listen for the first pointer-down event in the gameplay scene and call `this.sound.unlock()` or resume the audio context. Sound won't play until this happens.

## Debug

Press **D** during gameplay to toggle Phaser's physics debug renderer. The game config should have `physics: { arcade: { debug: true } }` by default per DESIGN.md.

## Common Pitfalls

1. **Script load order**: `main.js` must be last in `index.html` since it instantiates scene classes defined in earlier scripts.
2. **Tile collision**: Do NOT use `setCollisionByExclusion()` or `setCollisionBetween()` with hardcoded ranges. Use `setCollisionByProperty({ collides: true })` — the collision tiles are non-contiguous.
3. **Water is non-collidable**: Water tiles kill via overlap detection, not collision. You need both a static collision group (for `collides: true` tiles) AND an overlap check for water tiles.
4. **Sprite direction**: The default character sprite faces **left**. Moving right requires `setFlipX(true)`.
5. **Coin frame index**: GID 180 in Tiled ≠ frame 180 in Phaser. Subtract firstgid (113) to get frame 67.
6. **Cloud layer tween**: Must loop — set `repeat: -1` and `onRepeat` resets x to 0. Duration is 400,000 ms.
7. **Death restart**: `this.scene.restart()` on the Platformer scene — no separate death scene, no lives system.
8. **No npm/build**: Do not add package.json, bundler config, or module imports. This is a plain JS + script-tag project.
