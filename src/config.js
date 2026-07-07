/**
 * config.js
 * -----------------------------------------------------------------------
 * Single source of truth for tunable game data. Adding a new theme or
 * obstacle NEVER requires touching engine code — just add an entry here.
 * See documentation/CUSTOMIZATION.md for a walkthrough.
 * -----------------------------------------------------------------------
 */

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 400;
export const GROUND_Y = GAME_HEIGHT - 60;

// Base runner speed (px/s) and how fast it ramps with score.
export const DIFFICULTY = {
  baseSpeed: 320,
  maxSpeed: 900,
  speedPerPoint: 0.35,       // speed added per score point
  baseSpawnInterval: 1400,   // ms between obstacles at start
  minSpawnInterval: 550,     // fastest obstacles will ever spawn
  spawnRampPerPoint: 1.1,    // ms shaved off interval per point
  themeChangeEvery: 500      // score points between theme rotations
};

// -------------------------------------------------------------------------
// THEMES — each is rendered as procedural parallax layers (see
// utils/TextureGenerator.js) so no external art is required. Replace
// `generated: true` with `spriteKey: 'my_theme_bg'` to use real art instead.
// -------------------------------------------------------------------------
export const THEMES = [
  { id: 'forest', name: 'Forest', sky: ['#bfe6c8', '#7bbf8e'], ground: '#4c7d4f', accent: '#2f5233', weather: 'sunny' },
  { id: 'night', name: 'Night', sky: ['#0b1030', '#232a63'], ground: '#141a3d', accent: '#4a4fb0', weather: 'night' },
  { id: 'village', name: 'Village', sky: ['#f6e2c1', '#e8b998'], ground: '#8a6b4d', accent: '#5c4530', weather: 'sunny' },
  { id: 'cybercity', name: 'Cyber City', sky: ['#170a2e', '#3a0e5c'], ground: '#0f0620', accent: '#ff2ec2', weather: 'night', neon: true },
  { id: 'snow', name: 'Snow', sky: ['#dceafe', '#a9c6e8'], ground: '#e7f1fb', accent: '#7fa8cc', weather: 'snow' },
  { id: 'desert', name: 'Desert', sky: ['#ffe2a6', '#f4b860'], ground: '#d99a4e', accent: '#a56a2f', weather: 'wind' },
  { id: 'temple', name: 'Temple', sky: ['#f0d9a8', '#c98d4a'], ground: '#6d4a2c', accent: '#c9a24a', weather: 'fog' },
  { id: 'beach', name: 'Beach', sky: ['#bdeeff', '#68c8e0'], ground: '#f2debb', accent: '#2694b3', weather: 'sunny' },
  { id: 'volcano', name: 'Volcano', sky: ['#2b0e0e', '#6e1f1f'], ground: '#241010', accent: '#ff5c33', weather: 'fog', ember: true },
  { id: 'halloween', name: 'Halloween', sky: ['#1c1330', '#3c2452'], ground: '#191022', accent: '#ff8c1a', weather: 'wind' },
  { id: 'space', name: 'Space', sky: ['#000010', '#100428'], ground: '#0a0a1a', accent: '#8fd8ff', weather: 'night', stars: true },
  { id: 'underwater', name: 'Underwater', sky: ['#013a63', '#0468a4'], ground: '#012a49', accent: '#4fc3f7', weather: 'fog', bubbles: true }
];

// -------------------------------------------------------------------------
// OBSTACLES — width/height define the auto-generated hitbox. `kind` picks
// a procedural shape renderer; `anim` picks a simple motion behaviour.
// -------------------------------------------------------------------------
export const OBSTACLES = [
  { id: 'tree', kind: 'tree', w: 46, h: 90, ground: true, anim: 'sway' },
  { id: 'fire', kind: 'fire', w: 40, h: 60, ground: true, anim: 'flicker', damage: true },
  { id: 'stone', kind: 'stone', w: 50, h: 42, ground: true, anim: 'none' },
  { id: 'broken_car', kind: 'car', w: 90, h: 56, ground: true, anim: 'smoke' },
  { id: 'truck', kind: 'truck', w: 130, h: 80, ground: true, anim: 'none' },
  { id: 'dog', kind: 'critter', w: 44, h: 34, ground: true, anim: 'run', color: '#8a5a33' },
  { id: 'cow', kind: 'critter', w: 56, h: 40, ground: true, anim: 'idle', color: '#e9e9e9', spots: true },
  { id: 'fence', kind: 'fence', w: 60, h: 50, ground: true, anim: 'none' },
  { id: 'river', kind: 'river', w: 110, h: 20, ground: true, anim: 'flow', gap: true },
  { id: 'drone', kind: 'drone', w: 46, h: 30, ground: false, anim: 'hover', flyHeight: 120 },
  { id: 'laser', kind: 'laser', w: 14, h: 160, ground: false, anim: 'pulse', flyHeight: 40, damage: true },
  { id: 'bomb', kind: 'bomb', w: 34, h: 34, ground: true, anim: 'blink', damage: true },
  { id: 'flying_bird', kind: 'bird', w: 40, h: 28, ground: false, anim: 'flap', flyHeight: 150 },
  { id: 'moving_platform', kind: 'platform', w: 100, h: 18, ground: false, anim: 'bob', flyHeight: 90, standable: true },
  { id: 'broken_bridge', kind: 'bridge', w: 120, h: 16, ground: true, anim: 'none', gap: true }
];

// -------------------------------------------------------------------------
// CANONICAL ANIMATION STATES the game engine will ask the character
// renderer for. Uploaded-model clip names get mapped onto these via the
// Animation Mapping screen (or auto-matched by fuzzy name).
// -------------------------------------------------------------------------
export const ANIMATION_STATES = ['idle', 'run', 'jump', 'doubleJump', 'slide', 'hit', 'celebrate'];

// Fuzzy name hints used for auto-mapping uploaded clip names -> states.
export const ANIMATION_NAME_HINTS = {
  idle: ['idle', 'stand', 'breathing'],
  run: ['run', 'sprint', 'jog'],
  jump: ['jump', 'jumping'],
  doubleJump: ['doublejump', 'jump2', 'airjump', 'flip'],
  slide: ['slide', 'duck', 'crouch'],
  hit: ['hit', 'hurt', 'damage', 'die'],
  celebrate: ['celebrate', 'win', 'victory', 'dance', 'cheer']
};

export const DEFAULT_SETTINGS = {
  graphicsQuality: 'high',   // low | medium | high
  fpsLimit: 60,              // 30 | 60 | 0 (uncapped)
  masterVolume: 0.8,
  musicVolume: 0.6,
  sfxVolume: 0.9,
  difficulty: 'normal',      // easy | normal | hard
  language: 'en',
  themeOverride: 'auto',     // 'auto' or a theme id
  controls: { jump: 'SPACE', slide: 'DOWN' },
  accessibility: { colorblindMode: false, reducedMotion: false, highContrast: false }
};

export const AUDIO_FILES = {
  jump: 'assets/audio/jump.mp3',
  doubleJump: 'assets/audio/double_jump.mp3',
  slide: 'assets/audio/slide.mp3',
  hit: 'assets/audio/hit.mp3',
  coin: 'assets/audio/coin.mp3',
  powerup: 'assets/audio/powerup.mp3',
  theme: 'assets/audio/theme.mp3',
  bgmusic: 'assets/audio/bgmusic.mp3',
  gameover: 'assets/audio/gameover.mp3'
};

export const I18N = {
  en: { play: 'Play', characters: 'Characters', settings: 'Settings', gameOver: 'Game Over', retry: 'Retry', score: 'Score', best: 'Best', coins: 'Coins', upload: 'Upload Character', menu: 'Menu' },
  es: { play: 'Jugar', characters: 'Personajes', settings: 'Ajustes', gameOver: 'Fin del juego', retry: 'Reintentar', score: 'Puntos', best: 'Récord', coins: 'Monedas', upload: 'Subir Personaje', menu: 'Menú' }
};
