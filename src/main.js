/**
 * main.js — Game configuration and Phaser initialization
 *
 * This is the last script loaded (after all scene classes are defined).
 * It creates the Phaser.Game instance with all settings from DESIGN.md:
 *   - Canvas renderer (not WebGL)
 *   - Pixel-art mode (prevents anti-aliasing on scaled sprites)
 *   - Arcade physics with gravity and debug enabled
 *   - 1440 × 900 canvas, scaled to fit the window
 *   - Scene order: Load → TitleScene → Platformer → EndScene
 */

const config = {
    type: Phaser.CANVAS,
    pixelArt: true,

    physics: {
        default: 'arcade',
        arcade: {
            debug: true,                       // shows collision bodies & velocity
            gravity: { y: 1500 }               // global gravity (px/s²)
        }
    },

    backgroundColor: '#DEE6DD',

    scale: {
        parent: 'phaser-game',
        mode: Phaser.Scale.FIT,               // scale to fit window
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 1440,
        height: 900
    },

    // Scenes are registered in flow order.
    // Phaser will start the first scene (Load) automatically.
    scene: [Load, TitleScene, Platformer, EndScene]
};

// Create the game — this starts the Load scene immediately
const game = new Phaser.Game(config);
