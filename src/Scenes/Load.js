/**
 * Load.js — Asset preloading scene
 *
 * All images, spritesheets, atlases, tilemaps, and audio are loaded here
 * before any other scene runs.  A simple loading bar gives the player
 * visual feedback while assets download.
 *
 * When loading finishes, the scene automatically transitions to TitleScene.
 *
 * IMPORTANT: Tileset images are loaded as spritesheets so they provide
 * per-frame data that both tilemap layer rendering and createFromObjects
 * can use.  Do NOT load the same PNG twice with different loader methods
 * (load.image + load.spritesheet) — Phaser's loader may cache by URL and
 * corrupt one of the textures.
 */

class Load extends Phaser.Scene {

    constructor() {
        super('loadScene');
    }

    preload() {
        // ── Loading bar ────────────────────────────────────────────
        const barW = 300, barH = 32;
        const barX = (this.cameras.main.width  - barW) / 2;
        const barY = (this.cameras.main.height - barH) / 2;

        // Border
        this.add.rectangle(barX, barY, barW, barH).setOrigin(0).setStrokeStyle(2, 0xffffff);
        // Fill (will be scaled by the progress event)
        this.loadBar = this.add.rectangle(barX + 2, barY + 2, 0, barH - 4, 0xffffff).setOrigin(0);

        this.load.on('progress', (value) => {
            this.loadBar.width = (barW - 4) * value;
        });

        // ── Tilemap ───────────────────────────────────────────────
        this.load.tilemapTiledJSON('platformer-level-1', 'assets/platformer-level-1.tmj');

        // ── Tileset images ────────────────────────────────────────
        // Plain images for addTilesetImage (tilemap layer rendering).
        // Spritesheets for createFromObjects (coins, flag sprites).
        // Both reference the same PNGs but are registered under
        // different Phaser texture keys to avoid texture-type conflicts.
        this.load.image('tilemap_tiles',   'assets/tilemap_packed.png');
        this.load.image('tilemap_tiles_2', 'assets/tilemap_packed_1.png');

        this.load.spritesheet('tilemap_sheet', 'assets/tilemap_packed.png', {
            frameWidth: 18,
            frameHeight: 18
        });
        this.load.spritesheet('tilemap_sheet_2', 'assets/tilemap_packed_1.png', {
            frameWidth: 18,
            frameHeight: 18
        });

        // ── Character sprite atlas ─────────────────────────────────
        //    Texture + JSON atlas definition (trimmed, multi-frame)
        this.load.atlas(
            'platformer_characters',
            'assets/tilemap-characters-packed.png',
            'assets/tilemap-characters-packed.json'
        );

        // ── Particle multiatlas ────────────────────────────────────
        //    5 texture pages, 80 frames total.
        //    Third argument is the path prefix for the image files
        //    referenced inside the JSON (they live in assets/).
        this.load.multiatlas('kenny-particles', 'assets/kenny-particles.json', 'assets/');

        // ── Audio ──────────────────────────────────────────────────
        this.load.audio('coinSfx', 'assets/powerUp7.ogg');
    }

    create() {
        // All assets loaded → move on to the title screen
        this.scene.start('titleScene');
    }
}
