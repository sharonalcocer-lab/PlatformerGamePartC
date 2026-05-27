/**
 * Player.js — The player-controlled character for Steel Run
 *
 * Extends Phaser.Physics.Arcade.Sprite to encapsulate all player behavior:
 *   - Acceleration + drag movement model (not direct velocity) for natural inertia
 *   - Grounded-only jump
 *   - Walk / idle / jump animation state machine
 *   - Landing detection for particle effects
 *
 * The default (unflipped) sprite faces LEFT. Moving right flips it horizontally.
 */

class Player extends Phaser.Physics.Arcade.Sprite {

    // ── Physics constants (from DESIGN.md) ────────────────────────
    // These are defined once on the class so every instance shares them.
    static ACCELERATION = 330;    // px/s² while a direction key is held
    static DRAG         = 2000;  // px/s² deceleration when no key is held
    static JUMP_VEL     = -600;  // instantaneous Y velocity on jump (negative = up)

    /**
     * @param {Phaser.Scene} scene  – scene that owns this sprite
     * @param {number}       x      – world-X spawn position
     * @param {number}       y      – world-Y spawn position
     * @param {string}       texture – atlas key ('platformer_characters')
     * @param {string}       frame  – starting frame name
     */
    constructor(scene, x, y, texture, frame) {
        super(scene, x, y, texture, frame);

        // Add to scene display + physics lists
        scene.add.existing(this);
        scene.physics.add.existing(this);

        // Keep the player inside the level boundaries
        this.setCollideWorldBounds(true);

        // Shrink the physics hitbox so the player can fit through
        // tight gaps and doesn't clip on tile edges as easily.
        // Source sprite is 24×24; we use a ~60 % wide, ~85 % tall box.
        this.body.setSize(14, 20);
        this.body.setOffset(5, 4);

        // ── State tracking ──────────────────────────────────────────
        this.isGrounded  = false;  // is the player standing on a surface?
        this.isMoving    = false;  // is a horizontal direction key held?
        this.wasInAir    = false;  // was the player airborne last frame?
        this.justLanded  = false;  // did the player transition air→ground this frame?

        // Build the three animations this sprite can play
        this._createAnimations(scene);
    }

    // ── Animation definitions ───────────────────────────────────────

    /**
     * Creates walk, idle, and jump animations from the character atlas.
     * Phaser animations are global, so creating them once per game is fine.
     * Guarded with `if (!scene.anims.exists())` so restarting the scene
     * doesn't throw duplicate-key errors.
     */
    _createAnimations(scene) {
        if (!scene.anims.exists('walk')) {
            scene.anims.create({
                key: 'walk',
                frames: [
                    { key: 'platformer_characters', frame: 'tile_0000.png' },
                    { key: 'platformer_characters', frame: 'tile_0001.png' }
                ],
                frameRate: 15,
                repeat: -1   // loop forever
            });
        }

        if (!scene.anims.exists('idle')) {
            scene.anims.create({
                key: 'idle',
                frames: [
                    { key: 'platformer_characters', frame: 'tile_0000.png' }
                ],
                repeat: -1
            });
        }

        if (!scene.anims.exists('jump')) {
            scene.anims.create({
                key: 'jump',
                frames: [
                    { key: 'platformer_characters', frame: 'tile_0001.png' }
                ],
                repeat: 0   // play once per trigger
            });
        }
    }

    // ── Per-frame update ───────────────────────────────────────────

    /**
     * Called every frame by the Platformer scene.
     * Order matters: landing detection → input → animation → state save.
     *
     * @param {Phaser.Types.Input.Keyboard.CursorKeys} cursors
     */
    update(cursors) {
        // 1. Determine grounded state (result of the *previous* physics step)
        this.isGrounded = this.body.blocked.down;

        // 2. Landing detection: was airborne last frame, grounded now
        this.justLanded = this.isGrounded && this.wasInAir;

        // 3. Horizontal movement — acceleration + drag model
        if (cursors.left.isDown) {
            this.body.setAccelerationX(-Player.ACCELERATION);
            this.body.setDragX(0);          // no drag while accelerating
            this.setFlipX(false);            // unflipped = facing left
            this.isMoving = true;
        } else if (cursors.right.isDown) {
            this.body.setAccelerationX(Player.ACCELERATION);
            this.body.setDragX(0);
            this.setFlipX(true);             // flipped = facing right
            this.isMoving = true;
        } else {
            // No direction held → apply heavy drag for a quick stop
            this.body.setAccelerationX(0);
            this.body.setDragX(Player.DRAG);
            this.isMoving = false;
        }

        // 4. Jump — JustDown fires only once per key press, preventing
        //    the player from holding the key to auto-jump on landing.
        if (Phaser.Input.Keyboard.JustDown(cursors.up) && this.isGrounded) {
            this.body.setVelocityY(Player.JUMP_VEL);
        }

        // 5. Animation state machine (priority: airborne > moving > idle)
        if (!this.isGrounded) {
            this.anims.play('jump', true);
        } else if (this.isMoving) {
            this.anims.play('walk', true);
        } else {
            this.anims.play('idle', true);
        }

        // 6. Save air state for next frame's landing check.
        //    Placed at the end so justLanded is evaluated *before* this update.
        this.wasInAir = !this.isGrounded;
    }
}
