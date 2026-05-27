/**
 * ParticleEffects.js — Manages all four particle emitters in Steel Run
 *
 * Each effect type is created and controlled through this class so the
 * Platformer scene's create() / update() stays short and readable.
 *
 * Effects (from DESIGN.md):
 *   1. Walking dust  – continuous, follows player while grounded + moving
 *   2. Landing splash – one-shot burst on air→ground transition
 *   3. Coin pickup   – brief star burst on coin collection
 *   4. Water surface  – gentle rising wisps above topmost water tiles
 *
 * All emitters use the 'kenny-particles' multiatlas (5 texture pages, 80 frames).
 */

class ParticleEffects {

    /**
     * @param {Phaser.Scene} scene – the scene that owns these emitters
     */
    constructor(scene) {
        this.scene = scene;

        // References to each emitter (set in create())
        this.dustLeft     = null;  // dust particles flying left
        this.dustRight    = null;  // dust particles flying right
        this.landingSplash = null;
        this.coinBurst    = null;
        this.waterEmitters = [];   // one per qualifying water-tile surface
    }

    // ── Initialisation ─────────────────────────────────────────────

    /** Call once during scene create() to set up all emitters. */
    create() {
        this._createDustEmitters();
        this._createLandingEmitter();
        this._createCoinEmitter();
    }

    /**
     * Scans the Ground-n-Platforms tilemap layer for water tiles that
     * have open air above them and creates a rising-wisp emitter for each.
     * Must be called AFTER the tilemap is built.
     *
     * @param {Phaser.Tilemaps.TilemapLayer} groundLayer
     */
    createWaterEmitters(groundLayer) {
        const layerData = groundLayer.layer;

        for (let ty = 0; ty < layerData.height; ty++) {
            for (let tx = 0; tx < layerData.width; tx++) {
                const tile = groundLayer.getTileAt(tx, ty);
                if (!tile || !tile.properties || !tile.properties.water) continue;

                // Only emit if the tile above is NOT also water
                const above = groundLayer.getTileAt(tx, ty - 1);
                const aboveIsWater = above && above.properties && above.properties.water;
                if (aboveIsWater) continue;

                const emitter = this.scene.add.particles(
                    tile.getCenterX(),        // center-X of the tile
                    tile.pixelY,              // top edge of the tile
                    'kenny-particles',
                    {
                        frame: 'trace_04.png',
                        speed: { min: -10, max: 10 },  // slight X drift
                        lifespan: 1000,
                        scale: { start: 0.1, end: 0.1 }, // constant tiny size
                        gravityY: -50,                    // particles rise
                        alpha: { start: 0.2, end: 0 },
                        frequency: 100,                   // one every 100 ms
                        emitting: true
                    }
                );
                emitter.setDepth(5);
                this.waterEmitters.push(emitter);
            }
        }
    }

    // ── Per-frame updates ──────────────────────────────────────────

    /**
     * Toggle the walking-dust emitters based on player state.
     * Particles fly in the direction the player is moving, positioned
     * near the player's feet.
     *
     * @param {Player} player
     */
    updateDust(player) {
        if (player.isGrounded && player.isMoving) {
            // Offset from player center toward their front foot
            const signX     = player.flipX ? 1 : -1;
            const offsetX   = signX * (player.displayWidth / 2 - 10);
            const offsetY   = player.displayHeight / 2 - 5;
            const footX     = player.x + offsetX;
            const footY     = player.y + offsetY;

            if (player.flipX) {
                // Moving right → dust flies right
                this.dustRight.setPosition(footX, footY);
                this.dustRight.emitting = true;
                this.dustLeft.emitting  = false;
            } else {
                // Moving left → dust flies left
                this.dustLeft.setPosition(footX, footY);
                this.dustLeft.emitting  = true;
                this.dustRight.emitting = false;
            }
        } else {
            this.dustLeft.emitting  = false;
            this.dustRight.emitting = false;
        }
    }

    /**
     * Fire a one-shot splash at the player's feet.
     * Called when player.justLanded is true.
     *
     * @param {Player} player
     */
    triggerLanding(player) {
        this.landingSplash.emitParticleAt(
            player.x,
            player.body.bottom   // bottom of the physics body = feet
        );
    }

    /**
     * Fire a star burst at a coin's position when it's collected.
     *
     * @param {number} x  – coin world-X
     * @param {number} y  – coin world-Y
     */
    triggerCoinBurst(x, y) {
        this.coinBurst.emitParticleAt(x, y);
    }

    // ── Private emitter factories ──────────────────────────────────

    /** Walking dust – two emitters (one per horizontal direction). */
    _createDustEmitters() {
        const dustConfig = (angleMin, angleMax) => ({
            frame: 'circle_01.png',
            speed: { min: 40, max: 60 },
            angle: { min: angleMin, max: angleMax },
            lifespan: 350,
            gravityY: -400,                         // wisps rise slightly
            scale: { start: 0.02, end: 0.05 },
            alpha: { start: 1, end: 0.1 },
            maxAliveParticles: 8,
            frequency: 50,                          // emit every 50 ms
            emitting: false                         // off by default
        });

        // Left-flying dust (used when player walks left)
        this.dustLeft = this.scene.add.particles(
            0, 0, 'kenny-particles', dustConfig(150, 210)
        );
        this.dustLeft.setDepth(10);

        // Right-flying dust (used when player walks right)
        this.dustRight = this.scene.add.particles(
            0, 0, 'kenny-particles', dustConfig(-30, 30)
        );
        this.dustRight.setDepth(10);
    }

    /** Landing splash – one-shot burst via emitParticleAt(). */
    _createLandingEmitter() {
        this.landingSplash = this.scene.add.particles(
            0, 0, 'kenny-particles',
            {
                frame: 'dirt_01.png',
                speed: { min: 30, max: 100 },
                lifespan: 500,
                scale: { start: 0.1, end: 0.3 },
                gravityY: 200,                      // particles fall after burst
                alpha: { start: 1, end: 0 },
                frequency: -1,                      // manual / one-shot mode
                quantity: 8,                         // particles per burst
                emitting: false
            }
        );
        this.landingSplash.setDepth(10);
    }

    /** Coin pickup – additive star burst. */
    _createCoinEmitter() {
        this.coinBurst = this.scene.add.particles(
            0, 0, 'kenny-particles',
            {
                frame: 'star_07.png',
                speed: { min: 100, max: 300 },
                lifespan: 800,
                scale: { start: 0.6, end: 0 },
                blendMode: 'ADD',                   // additive glow
                frequency: -1,                      // manual / one-shot mode
                quantity: 5,                         // particles per burst
                emitting: false
            }
        );
        this.coinBurst.setDepth(10);
    }
}
