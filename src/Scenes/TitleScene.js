/**
 * TitleScene.js — The opening "Press SPACE to start" screen
 *
 * Displays the game title, brief instructions, and waits for a
 * SPACE-bar press before transitioning to the Platformer gameplay scene.
 *
 * Background color: #DEE6DD (light sage green, per DESIGN.md)
 */

class TitleScene extends Phaser.Scene {

    constructor() {
        super('titleScene');
    }

    create() {
        // ── Background ────────────────────────────────────────────
        this.cameras.main.setBackgroundColor('#DEE6DD');

        const cx = this.cameras.main.width  / 2;
        const cy = this.cameras.main.height / 2;

        // ── Title text ─────────────────────────────────────────────
        this.add.text(cx, cy - 80, 'Steel Run', {
            fontFamily: 'Arial',
            fontSize: '72px',
            fontStyle: 'bold',
            color: '#4A4A4A',
            stroke: '#FFFFFF',
            strokeThickness: 4
        }).setOrigin(0.5);

        // ── Instructions ──────────────────────────────────────────
        this.add.text(cx, cy + 10, '← →  Move     ↑  Jump\nR  Restart     D  Debug', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#5A5A5A',
            align: 'center',
            lineSpacing: 8
        }).setOrigin(0.5);

        // ── "Press SPACE" prompt ───────────────────────────────────
        this.add.text(cx, cy + 120, 'Press SPACE to start', {
            fontFamily: 'Arial',
            fontSize: '28px',
            color: '#3A3A3A'
        }).setOrigin(0.5);

        // ── Input ─────────────────────────────────────────────────
        this.input.keyboard.once('keydown-SPACE', () => {
            this.scene.start('platformerScene');
        });
    }
}
