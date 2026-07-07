/**
 * ObstacleManager.js
 * Spawns obstacles from config.OBSTACLES using an object pool, scales spawn
 * rate/speed with score (DIFFICULTY), and gives each obstacle kind its own
 * simple motion behaviour (sway/flicker/hover/etc).
 */
import { OBSTACLES, DIFFICULTY, GROUND_Y } from '../config.js';
import { generateObstacleTexture } from '../utils/TextureGenerator.js';
import { ObjectPool } from '../utils/ObjectPool.js';

export class ObstacleManager {
  constructor(scene, group) {
    this.scene = scene;
    this.group = group; // Phaser physics group obstacles are added to
    this.pools = {};
    this.nextSpawnAt = 0;
    this.elapsedSinceLastSpawn = 0;

    OBSTACLES.forEach(o => generateObstacleTexture(scene, o));
    OBSTACLES.forEach(o => {
      this.pools[o.id] = new ObjectPool(
        () => this._create(o),
        (spr) => this._reset(spr, o)
      );
    });
  }

  _create(o) {
    const key = `obs_${o.id}`;
    const y = o.ground ? GROUND_Y - o.h / 2 : GROUND_Y - o.flyHeight;
    const spr = this.scene.physics.add.sprite(this.scene.scale.width + 100, y, key);
    spr.setData('config', o);
    spr.setData('anim', o.anim);
    spr.setData('phase', Math.random() * Math.PI * 2);
    this.group.add(spr);
    return spr;
  }

  _reset(spr, o) {
    const y = o.ground ? GROUND_Y - o.h / 2 : GROUND_Y - o.flyHeight;
    spr.setPosition(this.scene.scale.width + 100, y);
    spr.setActive(true).setVisible(true);
    spr.setData('config', o);
    spr.setData('anim', o.anim);
    spr.setData('phase', Math.random() * Math.PI * 2);
    if (spr.body) { spr.body.enable = true; spr.body.reset(spr.x, spr.y); }
  }

  speedForScore(score) {
    return Math.min(DIFFICULTY.baseSpeed + score * DIFFICULTY.speedPerPoint, DIFFICULTY.maxSpeed);
  }

  intervalForScore(score) {
    return Math.max(
      DIFFICULTY.baseSpawnInterval - score * DIFFICULTY.spawnRampPerPoint,
      DIFFICULTY.minSpawnInterval
    );
  }

  update(time, delta, score) {
    const speed = this.speedForScore(score);

    // move + animate + recycle
    this.group.children.each(spr => {
      if (!spr.active) return;
      spr.x -= speed * (delta / 1000);
      this._animate(spr, time, delta);
      if (spr.x < -150) this._release(spr);
    });

    // spawn
    this.elapsedSinceLastSpawn += delta;
    if (this.elapsedSinceLastSpawn >= this.intervalForScore(score)) {
      this.elapsedSinceLastSpawn = 0;
      this.spawnRandom();
    }
  }

  _animate(spr, time, delta) {
    const kind = spr.getData('anim');
    const phase = spr.getData('phase') + time / 1000;
    switch (kind) {
      case 'sway': spr.rotation = Math.sin(phase * 2) * 0.03; break;
      case 'flicker': spr.setScale(1 + Math.sin(phase * 10) * 0.05); break;
      case 'hover': spr.y += Math.sin(phase * 3) * 0.5; break;
      case 'bob': spr.y += Math.sin(phase * 2) * 0.6; break;
      case 'flap': spr.scaleY = 1 + Math.sin(phase * 8) * 0.3; break;
      case 'pulse': spr.alpha = 0.6 + Math.abs(Math.sin(phase * 6)) * 0.4; break;
      case 'blink': spr.setTint(Math.sin(phase * 10) > 0 ? 0xff5555 : 0xffffff); break;
      case 'flow': spr.tilePositionX = (spr.tilePositionX || 0) + delta * 0.1; break;
      default: break;
    }
  }

  _release(spr) {
    const cfg = spr.getData('config');
    this.pools[cfg.id].release(spr);
  }

  spawnRandom() {
    const cfg = Phaser.Utils.Array.GetRandom(OBSTACLES);
    const spr = this.pools[cfg.id].acquire();
    spr.setPosition(this.scene.scale.width + 80, spr.y);
  }

  reset() {
    this.group.children.each(spr => this._release(spr));
    this.elapsedSinceLastSpawn = 0;
  }
}
