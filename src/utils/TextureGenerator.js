/**
 * TextureGenerator.js
 * Generates all background and obstacle art procedurally at runtime using
 * Phaser's Graphics/Canvas texture pipeline, keyed by theme + obstacle
 * config. This means the project runs with zero external art dependencies.
 *
 * TO USE REAL ART INSTEAD: preload a spritesheet/image with the same key
 * this function would have generated (e.g. `bg_forest_sky`, `obs_tree`) and
 * this generator will simply be skipped for that key (see ThemeManager /
 * ObstacleManager `hasTexture` guard). No engine code changes needed.
 */

export function generateThemeTextures(scene, theme) {
  const w = scene.scale.width;
  const h = scene.scale.height;
  const skyKey = `bg_${theme.id}_sky`;
  const groundKey = `bg_${theme.id}_ground`;

  if (!scene.textures.exists(skyKey)) {
    const g = scene.add.graphics();
    const [top, bottom] = theme.sky;
    const steps = 40;
    for (let i = 0; i < steps; i++) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(top),
        Phaser.Display.Color.ValueToColor(bottom),
        steps, i
      );
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(0, (h / steps) * i, w, h / steps + 1);
    }
    if (theme.stars) {
      for (let i = 0; i < 80; i++) {
        g.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.3, 1));
        g.fillCircle(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h * 0.6), Phaser.Math.FloatBetween(0.5, 1.6));
      }
    }
    if (theme.neon) {
      for (let i = 0; i < 10; i++) {
        const bx = Phaser.Math.Between(0, w);
        const bh = Phaser.Math.Between(60, 180);
        g.fillStyle(0x000000, 0.5);
        g.fillRect(bx, h - bh - 60, 40, bh);
        g.fillStyle(Phaser.Display.Color.RandomRGB().color, 0.9);
        for (let wY = h - bh - 55; wY < h - 65; wY += 14) {
          if (Math.random() > 0.4) g.fillRect(bx + 6, wY, 6, 6);
        }
      }
    }
    g.generateTexture(skyKey, w, h);
    g.destroy();
  }

  if (!scene.textures.exists(groundKey)) {
    const g = scene.add.graphics();
    g.fillStyle(Phaser.Display.Color.ValueToColor(theme.ground).color, 1);
    g.fillRect(0, 0, w, 60);
    g.fillStyle(Phaser.Display.Color.ValueToColor(theme.accent).color, 1);
    for (let x = 0; x < w; x += 24) {
      g.fillRect(x, 0, 10, 4);
    }
    g.generateTexture(groundKey, w, 60);
    g.destroy();
  }

  return { skyKey, groundKey };
}

// Simple named shape renderers. Each returns a Phaser texture key.
const OBSTACLE_RENDERERS = {
  tree(g, w, h) {
    g.fillStyle(0x5b3a21, 1); g.fillRect(w / 2 - 5, h * 0.4, 10, h * 0.6);
    g.fillStyle(0x2f7d3a, 1); g.fillCircle(w / 2, h * 0.32, w * 0.45);
    g.fillStyle(0x3a9047, 1); g.fillCircle(w / 2 - 8, h * 0.2, w * 0.3);
  },
  fire(g, w, h) {
    g.fillStyle(0xff7a1a, 1); g.fillEllipse(w / 2, h * 0.6, w * 0.8, h * 0.7);
    g.fillStyle(0xffd23f, 1); g.fillEllipse(w / 2, h * 0.7, w * 0.4, h * 0.4);
  },
  stone(g, w, h) {
    g.fillStyle(0x8a8a8a, 1);
    g.fillEllipse(w / 2, h / 2, w, h);
    g.fillStyle(0x6f6f6f, 1);
    g.fillEllipse(w / 2 + 6, h / 2 + 4, w * 0.5, h * 0.4);
  },
  car(g, w, h) {
    g.fillStyle(0x8b2b2b, 1); g.fillRoundedRect(0, h * 0.3, w, h * 0.5, 8);
    g.fillStyle(0x2b2b2b, 1); g.fillRoundedRect(w * 0.15, h * 0.05, w * 0.6, h * 0.35, 6);
    g.fillStyle(0x1a1a1a, 1); g.fillCircle(w * 0.2, h * 0.85, h * 0.15); g.fillCircle(w * 0.8, h * 0.85, h * 0.15);
  },
  truck(g, w, h) {
    g.fillStyle(0x2b5d8b, 1); g.fillRoundedRect(0, h * 0.15, w * 0.7, h * 0.6, 6);
    g.fillStyle(0x1e4266, 1); g.fillRoundedRect(w * 0.72, h * 0.3, w * 0.26, h * 0.45, 6);
    g.fillStyle(0x111, 1); g.fillCircle(w * 0.18, h * 0.85, h * 0.14); g.fillCircle(w * 0.55, h * 0.85, h * 0.14); g.fillCircle(w * 0.85, h * 0.85, h * 0.14);
  },
  critter(g, w, h, color = '#8a5a33', spots = false) {
    const c = Phaser.Display.Color.ValueToColor(color).color;
    g.fillStyle(c, 1); g.fillEllipse(w / 2, h * 0.55, w * 0.9, h * 0.6);
    g.fillCircle(w * 0.85, h * 0.35, h * 0.28);
    g.fillStyle(0x111, 1);
    g.fillCircle(w * 0.15, h * 0.85, h * 0.14); g.fillCircle(w * 0.45, h * 0.85, h * 0.14); g.fillCircle(w * 0.75, h * 0.85, h * 0.14);
    if (spots) {
      g.fillStyle(0x333, 1);
      g.fillEllipse(w * 0.3, h * 0.5, w * 0.15, h * 0.15);
      g.fillEllipse(w * 0.6, h * 0.35, w * 0.12, h * 0.12);
    }
  },
  fence(g, w, h) {
    g.fillStyle(0x8a6b4d, 1);
    for (let x = 0; x < w; x += 14) g.fillRect(x, h * 0.15, 8, h * 0.85);
    g.fillRect(0, h * 0.35, w, 6);
    g.fillRect(0, h * 0.65, w, 6);
  },
  river(g, w, h) {
    g.fillStyle(0x2f7fbf, 0.9); g.fillRect(0, 0, w, h);
    g.fillStyle(0xbfe3ff, 0.5);
    for (let x = 0; x < w; x += 18) g.fillRect(x, h * 0.3, 10, 3);
  },
  drone(g, w, h) {
    g.fillStyle(0x333, 1); g.fillRoundedRect(w * 0.25, h * 0.35, w * 0.5, h * 0.3, 4);
    g.fillStyle(0x555, 1);
    g.fillCircle(w * 0.1, h * 0.2, 5); g.fillCircle(w * 0.9, h * 0.2, 5);
    g.fillCircle(w * 0.1, h * 0.8, 5); g.fillCircle(w * 0.9, h * 0.8, 5);
    g.lineStyle(2, 0x777, 1);
    g.lineBetween(w * 0.1, h * 0.2, w * 0.3, h * 0.4);
    g.lineBetween(w * 0.9, h * 0.2, w * 0.7, h * 0.4);
    g.lineBetween(w * 0.1, h * 0.8, w * 0.3, h * 0.6);
    g.lineBetween(w * 0.9, h * 0.8, w * 0.7, h * 0.6);
    g.fillStyle(0xff3b3b, 1); g.fillCircle(w / 2, h * 0.5, 3);
  },
  laser(g, w, h) {
    g.fillStyle(0xff2b2b, 0.85); g.fillRect(0, 0, w, h);
    g.fillStyle(0xffdada, 0.6); g.fillRect(w * 0.35, 0, w * 0.3, h);
  },
  bomb(g, w, h) {
    g.fillStyle(0x1a1a1a, 1); g.fillCircle(w / 2, h * 0.6, w * 0.4);
    g.lineStyle(3, 0x8a5a33, 1); g.lineBetween(w / 2, h * 0.2, w * 0.65, h * 0.02);
    g.fillStyle(0xff7a1a, 1); g.fillCircle(w * 0.65, h * 0.02, 4);
  },
  bird(g, w, h) {
    g.fillStyle(0x3a3a3a, 1);
    g.fillTriangle(0, h * 0.5, w * 0.5, 0, w * 0.5, h);
    g.fillTriangle(w, h * 0.5, w * 0.5, 0, w * 0.5, h);
  },
  platform(g, w, h) {
    g.fillStyle(0x6b4f2c, 1); g.fillRoundedRect(0, 0, w, h, 6);
    g.fillStyle(0x8a6b3f, 1); g.fillRect(0, 0, w, 4);
  },
  bridge(g, w, h) {
    g.fillStyle(0x5b4022, 1); g.fillRect(0, 0, w, h);
    g.fillStyle(0x2c1e10, 1);
    for (let x = 6; x < w; x += 16) g.fillRect(x, 0, 4, h);
  }
};

export function generateObstacleTexture(scene, obstacle) {
  const key = `obs_${obstacle.id}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.add.graphics();
  const renderer = OBSTACLE_RENDERERS[obstacle.kind] || OBSTACLE_RENDERERS.stone;
  renderer(g, obstacle.w, obstacle.h, obstacle.color, obstacle.spots);
  g.generateTexture(key, obstacle.w, obstacle.h);
  g.destroy();
  return key;
}

// Fallback runner silhouette used before any character is uploaded, and as
// the guaranteed-always-playable base character.
export function generateDefaultCharacterTexture(scene) {
  const key = 'char_default';
  if (scene.textures.exists(key)) return key;
  const g = scene.add.graphics();
  const w = 46, h = 70;
  g.fillStyle(0x2e86de, 1);
  g.fillRoundedRect(w * 0.2, h * 0.25, w * 0.6, h * 0.5, 8); // torso
  g.fillStyle(0xffd6a5, 1);
  g.fillCircle(w * 0.5, h * 0.15, w * 0.22); // head
  g.fillStyle(0x1b4f72, 1);
  g.fillRect(w * 0.22, h * 0.72, w * 0.2, h * 0.28); // leg L
  g.fillRect(w * 0.58, h * 0.72, w * 0.2, h * 0.28); // leg R
  g.generateTexture(key, w, h);
  g.destroy();
  return key;
}
