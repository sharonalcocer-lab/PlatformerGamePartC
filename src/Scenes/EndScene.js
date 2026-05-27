/**
 * EndScene.js — Win screen displayed after the player reaches the flag
 *
 * Shows "You Did It!" and the number of gems collected.
 * Press R to restart gameplay (goes back to Platformer scene).
 *
 * Background color: #000000 (black, per DESIGN.md)
 */

class EndScene extends Phaser.Scene {

    constructor() {
        super('endScene');
    }

    /**
     * Receives scene data from Platformer: { score: <gemCount> }
     */
    init(data) {
        this.score = data.score || 0;
    }

    create() {
        this.cameras.main.setBackgroundColor('#000000');

        const cx = this.cameras.main.width  / 2;
        const cy = this.cameras.main.height / 2;

        // ── Win message ────────────────────────────────────────
        this.add.text(cx, cy - 60, 'You Did It!', {
            fontFamily: 'Arial',
            fontSize: '64px',
            fontStyle: 'bold',
            color: '#FFD700',         // gold
            stroke: '#8B6914',
            strokeThickness: 4
        }).setOrigin(0.5);

        // ── Gem count ──────────────────────────────────────────
        this.add.text(cx, cy + 20, 'Gems collected: ' + this.score, {
            fontFamily: 'Arial',
            fontSize: '32px',
            color: '#FFFFFF'
        }).setOrigin(0.5);

        // ── Restart prompt ────────────────────────────────────
        this.add.text(cx, cy + 100, 'Press R to play again', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#AAAAAA'
        }).setOrigin(0.5);

        // ── Input ──────────────────────────────────────────────
        this.restartKey = this.input.keyboard.addKey('R');
    }

    update() {
        if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
            this.scene.start('platformerScene');
        }
    }
}
