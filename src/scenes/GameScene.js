/**
 * GameScene.js
 * -----------------------------------------------------------------------
 * The core loop. Physics/collision are plain 2D Arcade Physics (the
 * player is an invisible rectangle body); the visible character is a 3D
 * model rendered by CharacterRenderer on a transparent canvas overlaid
 * exactly on top of this scene's canvas (see main.js `syncOverlay`).
 * -----------------------------------------------------------------------
 */
import { GAME_WIDTH, GAME_HEIGHT, GROUND_Y, DIFFICULTY } from '../config.js';
import { generateDefaultCharacterTexture } from '../utils/TextureGenerator.js';
import { ThemeManager } from '../managers/ThemeManager.js';
import { ObstacleManager } from '../managers/ObstacleManager.js';
import { InputManager } from '../managers/InputManager.js';
import { SaveManager } from '../managers/SaveManager.js';
import { AudioManager } from '../managers/AudioManager.js';

const JUMP_VELOCITY = -620;
const GRAVITY = 1900;
const DOUBLE_JUMP_WINDOW = 400; // ms

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  init(data) {
    this.settings = SaveManager.getSettings();
    this.onExternalState = data?.onExternalState || (() => {}); // GameScene -> UIController hook
    this.characterCollisionBox = data?.characterCollisionBox || { width: 0.55, height: 1.7 };
    this.use3D = !!data?.use3D; // false => render the built-in 2D silhouette directly (always-playable default)
  }

  create() {
    this.physics.world.gravity.y = GRAVITY;
    this.score = 0;
    this.coins = 0;
    this.running = true;
    this.lastJumpTime = -9999;
    this.jumpsUsed = 0;
    this.isSliding = false;
    this.invulnerableUntil = 0;

    // --- theme / parallax ---------------------------------------------------
    this.themeManager = new ThemeManager(this);
    this.themeManager.setOverride(this.settings.themeOverride);
    this.themeManager.init();

    // --- player physics body (invisible; 3D model rendered separately) -----
    const texKey = generateDefaultCharacterTexture(this);
    const pxWidth = Math.max(30, this.characterCollisionBox.width * 60);
    const pxHeight = Math.max(50, this.characterCollisionBox.height * 60);
    this.player = this.physics.add.sprite(150, GROUND_Y - pxHeight / 2, texKey);
    this.player.setAlpha(this.use3D ? 0.001 : 1); // 3D overlay drives visuals when a custom model is active
    this.player.body.setSize(pxWidth * 0.7, pxHeight * 0.9);
    this.player.body.setCollideWorldBounds(true);
    this.baseHeight = pxHeight;
    this.slideHeight = pxHeight * 0.55;

    // --- obstacles -----------------------------------------------------------
    this.obstacleGroup = this.physics.add.group();
    this.obstacleManager = new ObstacleManager(this, this.obstacleGroup);

    this.physics.add.overlap(this.player, this.obstacleGroup, (player, obstacle) => this._handleCollision(obstacle), null, this);

    // --- coins -----------------------------------------------------------------
    this.coinGroup = this.physics.add.group();
    this._makeCoinTexture();
    this.physics.add.overlap(this.player, this.coinGroup, (player, coin) => this._collectCoin(coin), null, this);
    this.nextCoinAt = 4000;
    this.coinTimer = 0;

    // --- input -----------------------------------------------------------------
    this.inputManager = new InputManager(this, this.settings.controls);
    this.inputManager.onJump = () => this._tryJump();
    this.inputManager.onSlideStart = () => this._startSlide();
    this.inputManager.onSlideEnd = () => this._endSlide();

    this._emitState('run');
    this.onExternalState({ type: 'score', score: 0, coins: 0, best: SaveManager.getHighScore() });
  }

  _makeCoinTexture() {
    if (this.textures.exists('coin')) return;
    const g = this.add.graphics();
    g.fillStyle(0xffd700, 1); g.fillCircle(12, 12, 12);
    g.fillStyle(0xfff0a0, 1); g.fillCircle(12, 12, 7);
    g.generateTexture('coin', 24, 24);
    g.destroy();
  }

  _tryJump() {
    if (!this.running) return;
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    const now = this.time.now;

    if (onGround) {
      this.player.body.setVelocityY(JUMP_VELOCITY);
      this.jumpsUsed = 1;
      this.lastJumpTime = now;
      this._emitState('jump');
      AudioManager.play('jump');
    } else if (this.jumpsUsed === 1 && now - this.lastJumpTime < DOUBLE_JUMP_WINDOW + 600) {
      // Double jump allowed once per airtime.
      this.player.body.setVelocityY(JUMP_VELOCITY * 0.85);
      this.jumpsUsed = 2;
      this._emitState('doubleJump');
      AudioManager.play('doubleJump');
    }
  }

  _startSlide() {
    if (!this.running || this.isSliding) return;
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    if (!onGround) return;
    this.isSliding = true;
    this.player.body.setSize(this.player.body.width, this.slideHeight * 0.9);
    this._emitState('slide');
    AudioManager.play('slide');
  }

  _endSlide() {
    if (!this.isSliding) return;
    this.isSliding = false;
    this.player.body.setSize(this.player.body.width, this.baseHeight * 0.9);
    if (this.running) this._emitState('run');
  }

  _handleCollision(obstacle) {
    if (!this.running) return;
    const cfg = obstacle.getData('config');
    if (!cfg) return;
    const now = this.time.now;
    if (now < this.invulnerableUntil) return;

    const onGround = this.player.body.blocked.down || this.player.body.touching.down;

    if (cfg.standable) {
      // Moving platform: safe to land on top, otherwise ignore.
      const playerBottom = this.player.y + this.player.body.height / 2;
      const platformTop = obstacle.y - obstacle.height / 2;
      if (playerBottom <= platformTop + 14 && this.player.body.velocity.y >= 0) {
        this.player.y = platformTop - this.player.body.height / 2;
        this.player.body.setVelocityY(0);
        this.jumpsUsed = 0;
        return;
      }
    }

    if (cfg.gap && onGround) {
      // River/broken bridge: must be jumped over.
      this._gameOver();
      return;
    }
    if (!cfg.ground && !cfg.gap) {
      // Airborne obstacles (drone/laser/bird) only hurt if actually overlapping model space.
      this._gameOver();
      return;
    }
    if (cfg.ground && !cfg.gap) {
      this._gameOver();
    }
  }

  _collectCoin(coin) {
    coin.destroy();
    this.coins += 1;
    AudioManager.play('coin');
    SaveManager.addCoins(1);
    this.onExternalState({ type: 'score', score: Math.floor(this.score), coins: this.coins, best: SaveManager.getHighScore() });
    if (this.coins === 1) this._unlock('first_coin', 'First coin collected!');
  }

  _unlock(id, label) {
    if (SaveManager.unlockAchievement(id)) {
      this.onExternalState({ type: 'achievement', label });
    }
  }

  _gameOver() {
    if (!this.running) return;
    this.running = false;
    this._emitState('hit');
    AudioManager.play('hit');
    AudioManager.stopMusic();
    AudioManager.play('gameover');
    const improved = SaveManager.saveHighScoreIfBetter(Math.floor(this.score));
    this.time.delayedCall(600, () => {
      this.onExternalState({
        type: 'gameover',
        score: Math.floor(this.score),
        coins: this.coins,
        best: SaveManager.getHighScore(),
        improved
      });
    });
  }

  _emitState(state) {
    this.onExternalState({ type: 'animState', state });
  }

  update(time, delta) {
    if (!this.running) return;

    const speed = this.obstacleManager.speedForScore(this.score);
    this.score += (speed * (delta / 1000)) / 10;
    this.themeManager.update(delta, speed);
    this.obstacleManager.update(time, delta, this.score);

    // coins
    this.coinTimer += delta;
    if (this.coinTimer >= this.nextCoinAt) {
      this.coinTimer = 0;
      this.nextCoinAt = Phaser.Math.Between(3500, 6500);
      const y = Phaser.Math.Between(GROUND_Y - 160, GROUND_Y - 50);
      const c = this.coinGroup.create(this.scale.width + 40, y, 'coin');
      c.setVelocityX(-speed);
      c.body.allowGravity = false;
    }
    this.coinGroup.children.each(c => { if (c.x < -40) c.destroy(); });

    const rotated = this.themeManager.maybeRotateTheme(Math.floor(this.score));
    if (rotated) AudioManager.play('theme');

    // milestone achievements
    const s = Math.floor(this.score);
    if (s >= 100) this._unlock('score_100', 'Reached 100 points!');
    if (s >= 500) this._unlock('score_500', 'Reached 500 points!');
    if (s >= 1000) this._unlock('score_1000', 'Reached 1000 points — legendary run!');

    if (!this.use3D) {
      // Lightweight squash/stretch so the default 2D silhouette still reads
      // as animated even without a sprite sheet.
      const vy = this.player.body.velocity.y;
      this.player.setScale(this.isSliding ? 1.15 : 1, this.isSliding ? 0.6 : (vy < -50 ? 1.08 : (vy > 50 ? 0.94 : 1)));
    }

    // animation state resolution (idle/run only toggles when grounded & not sliding)
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    if (onGround && !this.isSliding && this.jumpsUsed !== 0) {
      this.jumpsUsed = 0;
      this._emitState('run');
    }

    if (Math.floor(time / 500) % 20 === 0 && Math.floor(time / 500) !== this._lastScoreEmit) {
      this._lastScoreEmit = Math.floor(time / 500);
      this.onExternalState({ type: 'score', score: s, coins: this.coins, best: SaveManager.getHighScore() });
    }
  }

  // Called every frame by main.js so it can position the 3D overlay exactly
  // over this physics body without GameScene needing to know about DOM/three.js.
  getPlayerScreenPosition() {
    const cam = this.cameras.main;
    return {
      x: this.player.x - cam.scrollX,
      y: this.player.y - cam.scrollY,
      grounded: this.player.body.blocked.down || this.player.body.touching.down
    };
  }
}
