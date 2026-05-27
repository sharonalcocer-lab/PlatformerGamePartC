# Game Design Document — Steel Run

## Overview

Steel Run is a single-player 2D side-scrolling platformer. The player controls a small character who must navigate a horizontally scrolling level, collect gems (coins), avoid water hazards, and reach a flag goal. The game features a single level with arcade physics, particle effects, and a complete title → play → end scene flow.

**Genre**: 2D platformer
**Perspective**: Side view, horizontally scrolling
**Players**: 1
**Input**: Keyboard only (arrow keys + space/R/D)
**Visual style**: Pixel art, 18×18 tile size rendered at 2× scale

---

## Game Flow

1. **Title Screen** — Displays the game title "Steel Run", instructions, and "Press SPACE to start". Background color: `#DEE6DD`.
2. **Gameplay** — The player navigates the level, collecting coins and avoiding water. Pressing R restarts the level. Pressing D toggles physics debug rendering.
3. **End Screen** — Triggered by reaching the flag. Displays "You Did It!" and the number of gems collected. Press R to restart gameplay. Background color: black (`#000000`).
4. On death (water contact), the gameplay scene **restarts immediately** with no intermediate screen. All progress (collected gems) is lost.

---

## Player Character

### Sprite

- **Atlas**: `platformer_characters` (loaded from `tilemap-characters-packed.png` + `tilemap-characters-packed.json`)
- **Idle frame**: `tile_0000.png` — the character facing left
- **Walk animation**: alternates between `tile_0000.png` and `tile_0001.png` at 15 FPS, looping
- **Jump frame**: `tile_0001.png` (single frame, no loop)

The default (unflipped) sprite faces **left**. When the player moves right, the sprite is horizontally flipped.

### Animations

| Animation Key | Frames | Frame Rate | Repeat |
|---|---|---|---|
| `walk` | `tile_0000.png` → `tile_0001.png` | 15 | Loop (`-1`) |
| `idle` | `tile_0000.png` | — | Loop (`-1`) |
| `jump` | `tile_0001.png` | — | No repeat |

### Movement Physics

The player uses an **acceleration + drag** model (not direct velocity). This produces natural-feeling inertia: the player gradually reaches full speed and gradually stops.

| Parameter | Value | Description |
|---|---|---|
| Horizontal acceleration | 330 px/s² | Applied while left/right is held |
| Horizontal drag | 2000 px/s² | Applied when no direction is held, causing rapid deceleration |
| Jump velocity | −600 px/s | Instantaneous Y velocity applied on jump (negative = upward) |
| Gravity | 1500 px/s² | Downward acceleration applied every frame |
| World collision | Yes | Player collides with world bounds |

**Movement rules**:
- Holding left: acceleration = −330 px/s², sprite unflipped (faces left)
- Holding right: acceleration = +330 px/s², sprite horizontally flipped (faces right)
- No direction held: acceleration = 0, drag = 2000 px/s² applied (rapid stop)
- Jump: only permitted when the player's body is blocked downward (i.e., standing on a surface). Sets Y velocity to −600 px/s.
- While airborne, the jump animation plays regardless of horizontal movement state.
- While grounded and moving, the walk animation plays.
- While grounded and still, the idle animation plays.

### Spawn Position

The player spawns at world coordinates **(100, 60)** — near the top-left of the level.

---

## Level Design

### Tilemap

- **File**: `assets/platformer-level-1.tmj` (Tiled JSON format)
- **Dimensions**: 134 tiles wide × 25 tiles tall
- **Tile size**: 18 × 18 pixels (rendered at 2× scale = 36 × 36 display pixels)
- **Total level size**: 2412 × 450 pixels (at 1×); 4824 × 900 pixels (at 2× scale)

### Tilesets

The level uses two packed tileset images, both referenced by the tilemap:

| Tiled Name | Image File | Image Size | Tile Count | Columns | First GID |
|---|---|---|---|---|---|
| `kenny_tilemap_packed` | `tilemap_packed.png` | 288 × 126 | 112 | 16 | 1 |
| `kenny_tilemap_packed_1` | `tilemap_packed_1.png` | 360 × 162 | 180 | 20 | 113 |

Both tilesets have 18×18 tiles, no margin, no spacing.

### Tile Collision Properties

Tiles in the `kenny_tilemap_packed` tileset have custom properties set in Tiled that drive collision behavior:

**Collidable tiles** (`collides: true`) — the player cannot pass through these. These are the solid ground and platform tiles. Local tile IDs: 0–6, 16–22, 32–35, 48–51, 62–63, 87–90, 103–106.

**Water tiles** (`collides: false`, `water: true`) — the player can pass through these, but contact with them kills the player (scene restart). Local tile IDs: 13, 29, 45, 94, 95. Water tiles are **not** collidable — the player falls through them.

**Non-collidable tiles** (`collides: false`) — decorative/background tiles the player passes through. Local tile IDs: 14, 15, 30, 31, 46, 47, 78, 79.

The second tileset (`kenny_tilemap_packed_1`, GID 113+) has no custom collision properties defined in the level file. Its tiles are used for background, decorations, coins, and the flag.

### Tilemap Layers

Layers are rendered in depth order (lower depth = behind):

| Layer Name | Depth | Purpose | Collision |
|---|---|---|---|
| Background | 0 | Decorative background tiles | None |
| Clouds | 1 | Floating cloud tiles, semi-transparent (alpha 0.7), animated scroll | None |
| Ground-n-Platforms | 2 | All solid ground, platforms, and water hazard tiles | `collides` property determines collision; `water` property triggers death |
| Foreground | 3 | Decorative foreground tiles drawn in front of the player | None |
| Objects | — (object layer, not tile layer) | Spawns coins and the flag | Overlap detection (not physical collision) |

### Cloud Animation

The Clouds layer has a looping horizontal scroll tween:
- Scrolls from x=0 to x=−(map width in pixels) over 400,000 ms (~6.7 minutes)
- On repeat, resets position to x=0
- Easing: Linear
- Alpha: 0.7 (semi-transparent)
- Scroll factor: 1 (normal parallax — moves with camera)

---

## Game Objects

### Coins (Gems)

- **Source**: Placed as Tiled objects on the "Objects" layer with name `"coin"`
- **Sprite**: `tilemap_sheet_2`, frame index **67** (GID 180 in the level file)
- **Physics**: Static body (immovable, no gravity)
- **Behavior**: When the player overlaps a coin, the coin is **destroyed** and the gem counter increments by 1
- **Count in level**: 7 coins
- **Coin positions** (approximate world coordinates):
  - (343, 73)
  - (631, 306)
  - (1063, 109)
  - (1458, 289)
  - (1692, 180)
  - (1962, 72)
  - (2053, 306)

### Flag (Goal)

- **Source**: Single Tiled object on the "Objects" layer with name `"flag"`
- **Sprite**: `tilemap_sheet_2`, frame index **112** (GID 225 in the level file)
- **Physics**: Static body
- **Behavior**: When the player overlaps the flag, the game transitions to the End Scene, passing the current gem count as `score`
- **Position**: approximately (2376, 323)
- **This is the only way to win the game**

### Water (Hazard)

- **Source**: Tiles on the "Ground-n-Platforms" layer with the custom property `water: true`
- **Collision**: Water tiles do **not** collide — the player falls through them
- **Behavior**: When the player's physics body overlaps a water tile, the level **restarts immediately**. All gem progress is lost. No death animation or intermediate screen.
- **Water tile local IDs** (first tileset): 13, 29, 45, 94, 95

---

## Camera

| Property | Value |
|---|---|
| Zoom | 2.0× |
| Follow target | Player sprite |
| Follow lerp | 0.25 horizontal, 0.25 vertical |
| Deadzone | 50 × 50 pixels |
| Bounds | (0, 0) to (map width in pixels, map height in pixels) |

The camera does not leave the level boundaries. The deadzone means the camera only moves when the player moves more than 50 pixels from the camera center, which reduces micro-jitter.

---

## Visual Effects

### Walking Dust

- **Particle frame**: `circle_01.png` from `kenny-particles` multiatlas
- **Trigger**: Emits while the player is grounded AND moving (left or right)
- **Behavior**: Follows the player sprite with an offset of approximately (displayWidth/2 − 10, displayHeight/2 − 5)
- **Particle speed**: 50 px/s in the X direction the player is moving, 0 in Y
- **Properties**:
  - Scale: 0.02 → 0.05
  - Lifespan: 350 ms
  - Gravity Y: −400 (rises upward slightly)
  - Alpha: 1.0 → 0.1
  - Max alive particles: 8
  - Random frame selection: yes
- **Starts/stops**: Starts when player is grounded and moving; stops when player stops or is airborne

### Landing Splash

- **Particle frame**: `dirt_01.png` from `kenny-particles` multiatlas
- **Trigger**: One-shot burst when the player transitions from airborne to grounded
- **Detection**: A `wasInAir` flag tracks whether the player was in the air on the previous frame. When the player becomes grounded and `wasInAir` is true, the splash emits.
- **Position**: Player's X, player's Y + half the player's height (at the feet)
- **Properties**:
  - Scale: 0.1 → 0.3
  - Lifespan: 500 ms
  - Gravity Y: 200 (particles fall downward)
  - Alpha: 1.0 → 0.0
  - Speed: 30–100 px/s (random)
  - Random frame: yes
- **Emission mode**: `emitParticleAt()` — single burst, not continuous

### Coin Pickup Burst

- **Particle frame**: `star_07.png` from `kenny-particles` multiatlas
- **Trigger**: Emits at the coin's position when the player collects a coin
- **Position**: Set to the coin's (x, y) before the coin is destroyed
- **Properties**:
  - Speed: 100–300 px/s (random)
  - Lifespan: 800 ms
  - Scale: 0.6 → 0.0
  - Blend mode: ADD (additive blending for glow effect)
  - Quality: 4
  - Duration: 3 ms (burst mode, then stops)
- **Emission mode**: Starts on pickup, runs briefly, stops automatically

### Water Surface Particles

- **Particle frame**: `trace_04.png` from `kenny-particles` multiatlas
- **Trigger**: Continuously emits above water tiles that have open air above them (no other water tile directly above)
- **Position**: Center-X and top-Y of each qualifying water tile
- **Properties**:
  - Scale: 0.1 (constant, start = end)
  - Lifespan: 1000 ms
  - Speed Y: −50 px/s (rises upward)
  - Speed X: −10 to +10 px/s (random drift)
  - Alpha: 0.2 → 0.0
  - Frequency: 100 ms between emissions
- **Setup**: Generated once during level creation by iterating all tiles on the Ground-n-Platforms layer and checking for tiles with `water: true` property that don't have a water tile above them

---

## Sound

| Sound | Asset File | Trigger | Volume |
|---|---|---|---|
| Coin pickup | `assets/powerUp7.ogg` | Player overlaps a coin | 0.5 |

**Audio unlock**: Browser security policies require a user gesture before audio can play. The game listens for the first pointer (mouse/touch) down event on the gameplay scene and unlocks the audio system at that point. Audio will not play until this gesture occurs.

---

## Input

| Key | Action | Context |
|---|---|---|
| ← (Left arrow) | Move left | Gameplay |
| → (Right arrow) | Move right | Gameplay |
| ↑ (Up arrow) | Jump (only when grounded) | Gameplay |
| R | Restart level | Gameplay, End Screen |
| D | Toggle physics debug rendering | Gameplay |
| SPACE | Start game | Title Screen |
| Mouse/Touch click | Unlock audio | Gameplay (first click only) |

---

## Scoring & Win/Loss Conditions

- **Score**: Number of coins collected. Starts at 0 each attempt.
- **Win**: Overlap the flag object → transition to End Screen, which displays the final gem count.
- **Loss**: Touch a water tile → level restarts immediately with score reset to 0. There is no lives system or death screen.
- **Restart**: Pressing R at any time during gameplay or on the End Screen resets the level.
- The End Screen displays the score but there is no target score or star rating — the player simply sees how many of the 7 coins they collected.

---

## Asset Inventory

### Tilemap & Level Data

| File | Format | Description |
|---|---|---|
| `assets/platformer-level-1.tmj` | Tiled JSON | Level layout, 134×25 tiles, all layers and objects |

### Tileset Images

| File | Size | Tile Count | Used For |
|---|---|---|---|
| `assets/tilemap_packed.png` | 288×126 | 112 tiles (16 cols) | Ground, platforms, water, background tiles |
| `assets/tilemap_packed_1.png` | 360×162 | 180 tiles (20 cols) | Additional decorations, coins, flag |

Both have 18×18 tiles, 0 margin, 0 spacing.

### Character Sprite Atlas

| File | Description |
|---|---|
| `assets/tilemap-characters-packed.png` | Character sprite sheet image |
| `assets/tilemap-characters-packed.json` | Atlas definition (27 frames) |

Frame naming convention: `tile_NNNN.png` where N is zero-padded to 4 digits (e.g., `tile_0000.png`, `tile_0001.png`). Frames 0 and 1 are used for the player character.

### Particle Atlas

| File | Description |
|---|---|
| `assets/kenny-particles.json` | Multi-atlas definition |
| `assets/kenny-particles-0.png` | Texture page 0 (circle, dirt, fire, flame frames) |
| `assets/kenny-particles-1.png` | Texture page 1 (flare, light, magic, muzzle frames) |
| `assets/kenny-particles-2.png` | Texture page 2 (scorch, scratch, slash, smoke frames) |
| `assets/kenny-particles-3.png` | Texture page 3 (spark, star frames) |
| `assets/kenny-particles-4.png` | Texture page 4 (symbol, trace, twirl, window frames) |

80 total particle frames across 5 texture pages. Frames used in this game: `circle_01.png`, `dirt_01.png`, `star_07.png`, `trace_04.png`.

### Audio

| File | Format | Description |
|---|---|---|
| `assets/powerUp7.ogg` | OGG Vorbis | Coin pickup sound effect |

### Engine

| File | Description |
|---|---|
| `lib/phaser.js` | Phaser 3.70.0 framework (local copy) |

---

## Rendering Configuration

| Setting | Value | Purpose |
|---|---|---|
| Renderer | Canvas (not WebGL) | — |
| Pixel art mode | Enabled | Prevents anti-aliasing/blurring when sprites are scaled |
| Physics debug | Enabled by default | Shows collision bodies, velocity vectors, etc. Toggled with D key |
| Background color | `0xDEE6DD` | Light sage green, used on title and gameplay screens |
| Game resolution | 1440 × 900 | Canvas size in CSS pixels |
| Global scale | 2.0 | Applied to tilemap rendering via camera zoom |

---

## Tiled Project Files

| File | Description |
|---|---|
| `assets/Starter Platformer.tiled-project` | Tiled project file — defines tilesets and properties available in the editor |
| `assets/Starter Platformer.tiled-session` | Tiled session file — editor state (open files, view position, etc.) |

These files are for the Tiled Map Editor only and are not loaded by the game at runtime. The `.tmj` level file contains all the data the game needs.
