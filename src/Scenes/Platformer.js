/**
 * Platformer.js — Main gameplay scene for Steel Run
 *
 * This scene owns the level, player, coins, flag, particles, camera, and UI.
 * The create() and update() methods delegate to small, named helpers to
 * keep things readable and modular.
 *
 * Scene flow:
 *   create()  → setupMap, setupPlayer, setupObjects, setupCollisions,
 *                setupCamera, setupParticles, setupUI, setupInput
 *   update()  → player.update, updateParticles, checkWater, handleKeys
 *
 * On death (water contact) or pressing R the scene restarts itself.
 * On reaching the flag the scene transitions to EndScene with the gem count.
 */

class Platformer extends Phaser.Scene {

    constructor() {
        super('platformerScene');
    }

    // ── Scene lifecycle ────────────────────────────────────────────

    create() {
        this.gemCount = 0;                 // coins collected this attempt

        this.setupMap();
        this.setupPlayer();
        this.setupObjects();
        this.setupCollisions();
        this.setupCamera();
        this.setupParticles();
        this.setupUI();
        this.setupInput();
    }

    update() {
        // Delegate player physics, animation, and landing detection
        this.player.update(this.cursors);

        // Particle effects
        this.particles.updateDust(this.player);
        if (this.player.justLanded) {
            this.particles.triggerLanding(this.player);
        }

        // Water hazard check
        this.checkWaterContact();

        // Debug toggle + restart
        this.handleKeys();
    }

    // ── Map & layers ───────────────────────────────────────────────

    setupMap() {
        // Load the Tiled tilemap (JSON format)
        this.map = this.add.tilemap('platformer-level-1');

        // Attach tileset spritesheets by matching Tiled tileset names → Phaser keys.
        // addTilesetImage returns a Tileset object; we store it so we can pass
        // the explicit reference to createLayer below (avoids issues with null).
        this.tileset1 = this.map.addTilesetImage('kenny_tilemap_packed',   'tilemap_sheet');
        this.tileset2 = this.map.addTilesetImage('kenny_tilemap_packed_1', 'tilemap_sheet_2');

        // ── Render layers (depth order from DESIGN.md) ─────────
        // Pass the Tileset objects explicitly instead of null.
        // Each layer may reference tiles from either tileset,
        // so we provide both to every layer.
        const tilesets = [this.tileset1, this.tileset2];

        this.backgroundLayer = this.map.createLayer('Background',          tilesets, 0, 0);
        this.cloudLayer      = this.map.createLayer('Clouds',              tilesets, 0, 0);
        this.groundLayer     = this.map.createLayer('Ground-n-Platforms',  tilesets, 0, 0);
        this.foregroundLayer = this.map.createLayer('Foreground',          tilesets, 0, 0);

        this.backgroundLayer.setDepth(0);
        this.cloudLayer.setDepth(1);
        this.groundLayer.setDepth(2);
        this.foregroundLayer.setDepth(3);

        // ── Cloud layer animation ──────────────────────────────
        // Semi-transparent, scrolling horizontally in a loop.
        this.cloudLayer.setAlpha(0.7);
        this.cloudLayer.setScrollFactor(1);    // normal parallax with camera

        const mapWidthPx = this.map.width * this.map.tileWidth;  // 2412
        this.tweens.add({
            targets: this.cloudLayer,
            x: -mapWidthPx,
            duration: 400000,              // ~6.7 min per cycle
            repeat: -1,                    // loop forever
            ease: 'Linear'
            // Phaser resets the tween start value on repeat,
            // so the layer jumps back to x = 0 automatically.
        });

        // ── World bounds (physics + camera) ────────────────────
        this.physics.world.setBounds(0, 0, mapWidthPx, this.map.height * this.map.tileHeight);
    }

    // ── Player ──────────────────────────────────────────────────────

    setupPlayer() {
        // Spawn near top-left per DESIGN.md (world coords at 1× scale)
        this.player = new Player(
            this,
            100,
            60,
            'platformer_characters',
            'tile_0000.png'
        );
        this.player.setDepth(4);   // above foreground tiles
    }

    // ── Coins & flag ────────────────────────────────────────────────

    setupObjects() {
        // ── Coins ───────────────────────────────────────────────
        // Object-layer objects named 'coin' have GID 180 in the tmj.
        // In the second tileset (firstgid 113) that maps to frame 67.
        const coinSprites = this.map.createFromObjects('Objects', {
            name: 'coin',
            key: 'tilemap_sheet_2',
            frame: 67   // 180 (Tiled GID) − 113 (firstgid) = 67
        });

        // Passing the sprite array directly to staticGroup() creates
        // static physics bodies for every member automatically.
        this.coins = this.physics.add.staticGroup(coinSprites);
        this.coins.refresh();   // sync body positions with sprite positions

        // ── Flag ────────────────────────────────────────────────
        // GID 225 → frame 112 (225 − 113 = 112)
        const flagSprites = this.map.createFromObjects('Objects', {
            name: 'flag',
            key: 'tilemap_sheet_2',
            frame: 112
        });
        if (flagSprites.length > 0) {
            this.flag = flagSprites[0];
            this.physics.add.existing(this.flag, true); // true = static body
        }
    }

    // ── Collision rules ─────────────────────────────────────────────

    setupCollisions() {
        // Tile collision: only tiles with the custom property {collides: true}
        // are solid.  Water tiles are NOT collidable (the player falls through).
        this.groundLayer.setCollisionByProperty({ collides: true });

        // Player ↔ solid tiles
        this.physics.add.collider(this.player, this.groundLayer);

        // Player ↔ coins (overlap, not collision — no push)
        this.physics.add.overlap(this.player, this.coins, this._collectCoin, null, this);

        // Player ↔ flag (overlap)
        if (this.flag) {
            this.physics.add.overlap(this.player, this.flag, this._reachFlag, null, this);
        }
    }

    // ── Camera ──────────────────────────────────────────────────────

    setupCamera() {
        this.cameras.main.setBounds(
            0, 0,
            this.map.width  * this.map.tileWidth,
            this.map.height * this.map.tileHeight
        );
        this.cameras.main.startFollow(this.player, true, 0.25, 0.25);
        this.cameras.main.setDeadzone(50, 50);
        this.cameras.main.setZoom(2);
        this.cameras.main.setBackgroundColor('#DEE6DD');
    }

    // ── Particle effects ───────────────────────────────────────────

    setupParticles() {
        this.particles = new ParticleEffects(this);
        this.particles.create();
        this.particles.createWaterEmitters(this.groundLayer);
    }

    // ── UI ──────────────────────────────────────────────────────────

    setupUI() {
        this.gemText = this.add.text(16, 16, 'Gems: 0', {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#FFFFFF',
            stroke: '#000000',
            strokeThickness: 3
        })
        .setScrollFactor(0)   // fixed on-screen (doesn't scroll with camera)
        .setDepth(100);       // always on top
    }

    // ── Input ───────────────────────────────────────────────────────

    setupInput() {
        // Arrow keys for movement (Phaser's built-in cursor helper)
        this.cursors = this.input.keyboard.createCursorKeys();

        // R key — restart level
        this.restartKey = this.input.keyboard.addKey('R');

        // D key — toggle physics debug overlay
        this.debugKey = this.input.keyboard.addKey('D');

        // ── Audio unlock ───────────────────────────────────────
        // Browsers block audio until the first user gesture.
        // We resume the WebAudio context on the first pointer-down.
        this.input.once('pointerdown', () => {
            if (this.sound.context && this.sound.context.state === 'suspended') {
                this.sound.context.resume();
            }
        });
    }

    // ── Overlap callbacks ──────────────────────────────────────────

    /**
     * Called when the player overlaps a coin sprite.
     * Destroys the coin, increments the gem counter, plays sound + particles.
     */
    _collectCoin(player, coin) {
        // Particle burst at the coin's position (before destroying it)
        this.particles.triggerCoinBurst(coin.x, coin.y);

        // Sound
        this.sound.play('coinSfx', { volume: 0.5 });

        // Remove the coin
        this.coins.remove(coin, true, true);

        // Update score
        this.gemCount++;
        this.gemText.setText('Gems: ' + this.gemCount);
    }

    /**
     * Called when the player overlaps the flag.
     * Transitions to EndScene with the current gem count as 'score'.
     */
    _reachFlag(player, flag) {
        this.scene.start('endScene', { score: this.gemCount });
    }

    // ── Per-frame helpers ──────────────────────────────────────────

    /**
     * Check whether the player is overlapping a water tile.
     * Water tiles are non-collidable (the player falls through them),
     * so we sample the tile at the player's center using getTileAtWorldXY.
     * If the tile has the custom property water:true → instant restart.
     */
    checkWaterContact() {
        const tile = this.groundLayer.getTileAtWorldXY(
            this.player.x,
            this.player.y
        );
        if (tile && tile.properties && tile.properties.water) {
            // No death screen — immediate restart, progress lost
            this.scene.restart();
        }
    }

    /** Handle the R (restart) and D (debug toggle) keys. */
    handleKeys() {
        if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
            this.scene.restart();
        }

        if (Phaser.Input.Keyboard.JustDown(this.debugKey)) {
            const debug = this.physics.world.debugGraphic;
            debug.setVisible(!debug.visible);
        }
    }
}
