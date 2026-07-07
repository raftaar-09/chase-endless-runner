/**
 * main.js
 * Bootstraps the whole app: creates the Phaser game (BootScene + GameScene
 * only — menus/HUD are HTML overlays, see ui/*), sets up the Three.js
 * character overlay canvas kept pixel-perfect over the Phaser canvas, and
 * wires the HTML screens together.
 */
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { GameScene } from './scenes/GameScene.js';
import { SaveManager } from './managers/SaveManager.js';
import { AudioManager } from './managers/AudioManager.js';
import { CharacterManager } from './managers/CharacterManager.js';
import { CharacterRenderer } from './managers/CharacterRenderer.js';
import { UIController } from './ui/UIController.js';
import { CharacterManagerUI } from './ui/CharacterManagerUI.js';
import { SettingsUI } from './ui/SettingsUI.js';

let game = null;
let gameScene = null;
let overlayRenderer = null;
let overlayCanvas = null;
let syncRAF = null;

async function boot() {
  const settings = SaveManager.getSettings();
  await AudioManager.init(settings);

  const ui = new UIController({
    onPlay: () => startGame(),
    onOpenCharacters: () => { charUI.open(); },
    onOpenSettings: () => { settingsUI.open(); },
    onRetry: () => startGame(),
    onOpenMenu: () => { stopGame(); ui.showMenu(); }
  });

  const charUI = new CharacterManagerUI({
    onCharacterChanged: () => {},
    toast: (msg) => ui.toast(msg)
  });

  const settingsUI = new SettingsUI({
    onLanguageChange: (lang) => ui.applyLanguage(lang)
  });

  ui.showMenu();

  overlayCanvas = document.getElementById('char-overlay-canvas');

  async function startGame() {
    document.getElementById('screen-characters').classList.add('hidden');
    document.getElementById('screen-settings').classList.add('hidden');
    ui.showHud();
    AudioManager.playMusic('bgmusic');

    const activeId = SaveManager.getActiveCharacterId();
    let use3D = false;
    let collisionBox = { width: 0.55, height: 1.7 };
    let loaded = null;

    if (activeId !== 'default') {
      try {
        loaded = await CharacterManager.parseStoredCharacter(activeId);
        use3D = true;
        collisionBox = loaded.meta.collisionBox || collisionBox;
      } catch (err) {
        console.warn('Falling back to default character:', err);
        ui.toast('Could not load your character — using the default runner instead.');
        use3D = false;
      }
    }

    if (game) { game.destroy(true); game = null; }

    game = new Phaser.Game({
      type: Phaser.AUTO,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      parent: 'phaser-container',
      transparent: false,
      backgroundColor: '#000000',
      physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [BootScene, GameScene]
    });

    game.events.once(Phaser.Core.Events.READY, () => {
      game.scene.start('GameScene', { onExternalState: handleGameEvent, characterCollisionBox: collisionBox, use3D });
      gameScene = game.scene.getScene('GameScene');
      setupOverlay(loaded, use3D);
    });
  }

  function stopGame() {
    if (syncRAF) cancelAnimationFrame(syncRAF);
    if (overlayRenderer) { overlayRenderer.dispose(); overlayRenderer = null; }
    if (game) { game.destroy(true); game = null; }
    AudioManager.stopMusic();
  }

  function setupOverlay(loaded, use3D) {
    if (overlayRenderer) { overlayRenderer.dispose(); overlayRenderer = null; }
    if (syncRAF) cancelAnimationFrame(syncRAF);
    overlayCanvas.classList.toggle('hidden', !use3D);
    if (!use3D) return;

    const container = document.getElementById('phaser-container');
    const rect = container.getBoundingClientRect();
    overlayCanvas.width = rect.width;
    overlayCanvas.height = rect.height;
    overlayRenderer = new CharacterRenderer(overlayCanvas, { transparent: true });
    overlayRenderer.resize(rect.width, rect.height);
    overlayRenderer.setCharacter(loaded.object3d, loaded.animations, loaded.meta.animationMap);

    const resizeOverlay = () => {
      const r = container.getBoundingClientRect();
      overlayCanvas.style.width = r.width + 'px';
      overlayCanvas.style.height = r.height + 'px';
      overlayCanvas.width = r.width; overlayCanvas.height = r.height;
      overlayRenderer.resize(r.width, r.height);
    };
    window.addEventListener('resize', resizeOverlay);
    resizeOverlay();

    const tick = () => {
      if (gameScene && gameScene.getPlayerScreenPosition && game) {
        const canvasEl = game.canvas;
        const cRect = canvasEl.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const scaleX = cRect.width / GAME_WIDTH;
        const pos = gameScene.getPlayerScreenPosition();
        // Convert Phaser canvas-space coords to overlay (container) space.
        const screenX = (cRect.left - containerRect.left) + pos.x * scaleX;
        const screenY = (cRect.top - containerRect.top) + pos.y * scaleX;
        const ndcX = (screenX / containerRect.width) * 2 - 1;
        const ndcY = -((screenY / containerRect.height) * 2 - 1);
        overlayRenderer.root.position.x = ndcX * 2.1;
        overlayRenderer.root.position.y = ndcY * 1.0 + 0.1;
      }
      overlayRenderer.update();
      syncRAF = requestAnimationFrame(tick);
    };
    tick();
  }

  function handleGameEvent(evt) {
    if (evt.type === 'score') {
      ui.updateHud(evt);
    } else if (evt.type === 'animState') {
      if (overlayRenderer) overlayRenderer.playState(evt.state);
    } else if (evt.type === 'achievement') {
      ui.toast('🏆 ' + evt.label);
    } else if (evt.type === 'gameover') {
      stopGame();
      ui.showGameOver(evt);
    }
  }
}

document.addEventListener('DOMContentLoaded', boot);
