/**
 * InputManager.js
 * Normalizes keyboard, touch/swipe, and gamepad input into three semantic
 * actions the GameScene cares about: jump(), slide start/end. Supports
 * double-tap / double-space for double jump (handled by GameScene by
 * checking time-since-last-jump against a threshold).
 */
export class InputManager {
  constructor(scene, controls = { jump: 'SPACE', slide: 'DOWN' }) {
    this.scene = scene;
    this.controls = controls;
    this.onJump = () => {};
    this.onSlideStart = () => {};
    this.onSlideEnd = () => {};

    this._bindKeyboard();
    this._bindTouch();
    this._bindGamepad();
  }

  _bindKeyboard() {
    const keyboard = this.scene.input.keyboard;
    const jumpKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes[this.controls.jump] || Phaser.Input.Keyboard.KeyCodes.SPACE);
    const slideKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes[this.controls.slide] || Phaser.Input.Keyboard.KeyCodes.DOWN);

    jumpKey.on('down', () => this.onJump());
    slideKey.on('down', () => this.onSlideStart());
    slideKey.on('up', () => this.onSlideEnd());
  }

  _bindTouch() {
    let startY = 0, startX = 0, startTime = 0;
    const THRESHOLD = 40;

    this.scene.input.on('pointerdown', (p) => {
      startY = p.y; startX = p.x; startTime = this.scene.time.now;
    });

    this.scene.input.on('pointerup', (p) => {
      const dy = p.y - startY;
      const dx = p.x - startX;
      const dt = this.scene.time.now - startTime;
      if (dy > THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
        // swipe down -> slide pulse
        this.onSlideStart();
        this.scene.time.delayedCall(350, () => this.onSlideEnd());
      } else if (dt < 250) {
        // tap -> jump
        this.onJump();
      }
    });
  }

  _bindGamepad() {
    if (!this.scene.input.gamepad) return;
    this.scene.input.gamepad.once('connected', (pad) => {
      this.pad = pad;
    });
    this.scene.events.on('update', () => {
      if (!this.pad) return;
      if (this.pad.buttons[0] && this.pad.buttons[0].pressed && !this._padJumpHeld) {
        this._padJumpHeld = true;
        this.onJump();
      } else if (!(this.pad.buttons[0] && this.pad.buttons[0].pressed)) {
        this._padJumpHeld = false;
      }
      const down = this.pad.axes.length > 1 && this.pad.axes[1].getValue() > 0.5;
      if (down && !this._padSliding) { this._padSliding = true; this.onSlideStart(); }
      else if (!down && this._padSliding) { this._padSliding = false; this.onSlideEnd(); }
    });
  }
}
