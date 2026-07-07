/**
 * UIController.js
 * Manages the HTML overlay screens that sit on top of the Phaser canvas
 * (menu, HUD, pause/game-over) — real DOM/CSS gives crisper text and easier
 * glassmorphism than drawing UI in-canvas. Game state changes arrive via
 * the `onExternalState` callback wired from GameScene through main.js.
 */
import { I18N } from '../config.js';
import { SaveManager } from '../managers/SaveManager.js';

export class UIController {
  constructor({ onPlay, onOpenCharacters, onOpenSettings, onRetry, onOpenMenu }) {
    this.els = {
      menu: document.getElementById('screen-menu'),
      hud: document.getElementById('hud'),
      gameover: document.getElementById('screen-gameover'),
      toastHost: document.getElementById('toast-host'),
      scoreVal: document.getElementById('hud-score'),
      coinsVal: document.getElementById('hud-coins'),
      bestVal: document.getElementById('hud-best'),
      goScore: document.getElementById('go-score'),
      goBest: document.getElementById('go-best'),
      goNewBest: document.getElementById('go-newbest'),
      menuBest: document.getElementById('menu-best'),
      menuCoins: document.getElementById('menu-coins')
    };

    document.getElementById('btn-play').addEventListener('click', onPlay);
    document.getElementById('btn-characters').addEventListener('click', onOpenCharacters);
    document.getElementById('btn-settings').addEventListener('click', onOpenSettings);
    document.getElementById('btn-retry').addEventListener('click', onRetry);
    document.getElementById('btn-gameover-menu').addEventListener('click', onOpenMenu);

    this.applyLanguage(SaveManager.getSettings().language);
  }

  applyLanguage(lang) {
    const dict = I18N[lang] || I18N.en;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
  }

  showMenu() {
    this.els.menu.classList.remove('hidden');
    this.els.hud.classList.add('hidden');
    this.els.gameover.classList.add('hidden');
    this.els.menuBest.textContent = SaveManager.getHighScore();
    this.els.menuCoins.textContent = SaveManager.getCoins();
  }

  showHud() {
    this.els.menu.classList.add('hidden');
    this.els.gameover.classList.add('hidden');
    this.els.hud.classList.remove('hidden');
  }

  showGameOver({ score, best, improved }) {
    this.els.hud.classList.add('hidden');
    this.els.gameover.classList.remove('hidden');
    this.els.goScore.textContent = score;
    this.els.goBest.textContent = best;
    this.els.goNewBest.classList.toggle('hidden', !improved);
  }

  updateHud({ score, coins, best }) {
    if (score !== undefined) this.els.scoreVal.textContent = score;
    if (coins !== undefined) this.els.coinsVal.textContent = coins;
    if (best !== undefined) this.els.bestVal.textContent = best;
  }

  toast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.els.toastHost.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2600);
  }
}
