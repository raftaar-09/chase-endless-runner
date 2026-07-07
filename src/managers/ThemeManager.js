/**
 * ThemeManager.js
 * Owns parallax background layers, automatic theme rotation by score, and
 * weather particle effects. Fully data-driven from config.THEMES.
 */
import { THEMES, DIFFICULTY } from '../config.js';
import { generateThemeTextures } from '../utils/TextureGenerator.js';

export class ThemeManager {
  constructor(scene) {
    this.scene = scene;
    this.currentIndex = 0;
    this.sky = null;
    this.ground = null;
    this.weatherEmitter = null;
    this.overrideId = null; // set via settings.themeOverride
  }

  get currentTheme() {
    if (this.overrideId && this.overrideId !== 'auto') {
      return THEMES.find(t => t.id === this.overrideId) || THEMES[0];
    }
    return THEMES[this.currentIndex % THEMES.length];
  }

  setOverride(id) { this.overrideId = id; }

  init() {
    const theme = this.currentTheme;
    this._buildLayers(theme);
  }

  _buildLayers(theme) {
    const { skyKey, groundKey } = generateThemeTextures(this.scene, theme);
    if (this.sky) this.sky.destroy();
    if (this.ground) this.ground.destroy();

    this.sky = this.scene.add.image(this.scene.scale.width / 2, this.scene.scale.height / 2, skyKey).setDepth(-10);
    this.ground = this.scene.add.tileSprite(
      this.scene.scale.width / 2, this.scene.scale.height - 30,
      this.scene.scale.width, 60, groundKey
    ).setDepth(-5);

    this._buildWeather(theme);
  }

  _buildWeather(theme) {
    if (this.weatherEmitter) { this.weatherEmitter.destroy(); this.weatherEmitter = null; }
    const w = this.scene.scale.width, h = this.scene.scale.height;

    const makeParticleTexture = (key, draw) => {
      if (!this.scene.textures.exists(key)) {
        const g = this.scene.add.graphics();
        draw(g);
        g.generateTexture(key, 8, 8);
        g.destroy();
      }
    };

    switch (theme.weather) {
      case 'rain':
        makeParticleTexture('p_rain', g => { g.fillStyle(0xaad4ff, 0.8); g.fillRect(3, 0, 2, 8); });
        this.weatherEmitter = this.scene.add.particles(0, 0, 'p_rain', {
          x: { min: 0, max: w }, y: -10, lifespan: 900, speedY: { min: 500, max: 700 }, speedX: -50,
          quantity: 4, frequency: 20, scale: 1
        }).setDepth(50);
        break;
      case 'snow':
        makeParticleTexture('p_snow', g => { g.fillStyle(0xffffff, 0.9); g.fillCircle(4, 4, 3); });
        this.weatherEmitter = this.scene.add.particles(0, 0, 'p_snow', {
          x: { min: 0, max: w }, y: -10, lifespan: 4000, speedY: { min: 40, max: 90 }, speedX: { min: -20, max: 20 },
          quantity: 1, frequency: 60, scale: { start: 0.6, end: 1 }
        }).setDepth(50);
        break;
      case 'fog':
        makeParticleTexture('p_fog', g => { g.fillStyle(0xffffff, 0.06); g.fillCircle(4, 4, 4); });
        this.weatherEmitter = this.scene.add.particles(0, 0, 'p_fog', {
          x: { min: 0, max: w }, y: { min: h * 0.4, max: h }, lifespan: 6000, speedX: { min: 10, max: 30 },
          quantity: 1, frequency: 200, scale: { start: 8, end: 14 }, alpha: { start: 0.5, end: 0 }
        }).setDepth(40);
        break;
      case 'wind':
        makeParticleTexture('p_wind', g => { g.fillStyle(0xffffff, 0.3); g.fillRect(0, 3, 8, 1); });
        this.weatherEmitter = this.scene.add.particles(0, 0, 'p_wind', {
          x: -10, y: { min: 0, max: h }, lifespan: 1200, speedX: { min: 250, max: 400 },
          quantity: 1, frequency: 150, scale: { start: 1, end: 2 }, alpha: { start: 0.4, end: 0 }
        }).setDepth(45);
        break;
      case 'thunder':
        this.scene.time.addEvent({
          delay: Phaser.Math.Between(3000, 7000), loop: true,
          callback: () => this._flash()
        });
        break;
      default:
        this.weatherEmitter = null;
    }

    if (theme.ember) {
      makeParticleTexture('p_ember', g => { g.fillStyle(0xff7a1a, 0.9); g.fillCircle(4, 4, 2); });
      this.scene.add.particles(0, 0, 'p_ember', {
        x: { min: 0, max: w }, y: h, lifespan: 2500, speedY: { min: -120, max: -60 }, speedX: { min: -20, max: 20 },
        quantity: 1, frequency: 120, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }
      }).setDepth(45);
    }
    if (theme.bubbles) {
      makeParticleTexture('p_bubble', g => { g.lineStyle(1, 0xffffff, 0.6); g.strokeCircle(4, 4, 3); });
      this.scene.add.particles(0, 0, 'p_bubble', {
        x: { min: 0, max: w }, y: h, lifespan: 3500, speedY: { min: -80, max: -30 }, speedX: { min: -10, max: 10 },
        quantity: 1, frequency: 250, scale: { start: 0.6, end: 1.2 }, alpha: { start: 0.8, end: 0 }
      }).setDepth(45);
    }
  }

  _flash() {
    const flash = this.scene.add.rectangle(this.scene.scale.width / 2, this.scene.scale.height / 2,
      this.scene.scale.width, this.scene.scale.height, 0xffffff, 0.8).setDepth(100);
    this.scene.tweens.add({ targets: flash, alpha: 0, duration: 250, onComplete: () => flash.destroy() });
  }

  update(delta, speed) {
    if (this.ground) this.ground.tilePositionX += speed * (delta / 1000);
  }

  maybeRotateTheme(score) {
    if (this.overrideId && this.overrideId !== 'auto') return false;
    const targetIndex = Math.floor(score / DIFFICULTY.themeChangeEvery) % THEMES.length;
    if (targetIndex !== this.currentIndex) {
      this.currentIndex = targetIndex;
      this._buildLayers(this.currentTheme);
      return true;
    }
    return false;
  }
}
