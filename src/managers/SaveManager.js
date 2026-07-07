/**
 * SaveManager.js
 * Wraps all LocalStorage read/write behind a small safe API. Everything
 * game-state related persists here and is restored automatically on boot.
 */
import { DEFAULT_SETTINGS } from '../config.js';

const KEYS = {
  settings: 'er_settings_v1',
  highScore: 'er_highscore_v1',
  coins: 'er_coins_v1',
  achievements: 'er_achievements_v1',
  characters: 'er_characters_v1',   // metadata only (model binary is in IndexedDB)
  activeCharacter: 'er_active_character_v1',
  unlockedThemes: 'er_unlocked_themes_v1'
};

class SaveManagerClass {
  constructor() {
    this._dbPromise = null;
  }

  // ---- generic JSON helpers -------------------------------------------------
  _get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('SaveManager: failed reading', key, e);
      return fallback;
    }
  }

  _set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('SaveManager: failed writing', key, e);
      return false;
    }
  }

  // ---- settings --------------------------------------------------------
  getSettings() {
    return { ...DEFAULT_SETTINGS, ...this._get(KEYS.settings, {}) };
  }
  saveSettings(settings) {
    this._set(KEYS.settings, settings);
  }

  // ---- score / coins -----------------------------------------------------
  getHighScore() { return this._get(KEYS.highScore, 0); }
  saveHighScoreIfBetter(score) {
    const best = this.getHighScore();
    if (score > best) { this._set(KEYS.highScore, score); return true; }
    return false;
  }

  getCoins() { return this._get(KEYS.coins, 0); }
  addCoins(n) {
    const total = this.getCoins() + n;
    this._set(KEYS.coins, total);
    return total;
  }

  // ---- achievements --------------------------------------------------------
  getAchievements() { return this._get(KEYS.achievements, {}); }
  unlockAchievement(id) {
    const a = this.getAchievements();
    if (!a[id]) {
      a[id] = { unlockedAt: Date.now() };
      this._set(KEYS.achievements, a);
      return true; // newly unlocked
    }
    return false;
  }

  // ---- unlocked themes -----------------------------------------------------
  getUnlockedThemes() { return this._get(KEYS.unlockedThemes, ['forest']); }
  unlockTheme(id) {
    const list = this.getUnlockedThemes();
    if (!list.includes(id)) { list.push(id); this._set(KEYS.unlockedThemes, list); }
  }

  // ---- character metadata (name, animation map, transform) ------------------
  // Binary model data is stored separately in IndexedDB (see below) because
  // localStorage has a ~5MB limit that GLB files blow past easily.
  getCharacterList() { return this._get(KEYS.characters, []); }
  saveCharacterList(list) { this._set(KEYS.characters, list); }

  getActiveCharacterId() { return this._get(KEYS.activeCharacter, 'default'); }
  setActiveCharacterId(id) { this._set(KEYS.activeCharacter, id); }

  upsertCharacterMeta(meta) {
    const list = this.getCharacterList();
    const idx = list.findIndex(c => c.id === meta.id);
    if (idx >= 0) list[idx] = { ...list[idx], ...meta };
    else list.push(meta);
    this.saveCharacterList(list);
  }

  removeCharacterMeta(id) {
    this.saveCharacterList(this.getCharacterList().filter(c => c.id !== id));
  }

  // ---- IndexedDB blob store for uploaded model files ------------------------
  _openDb() {
    if (this._dbPromise) return this._dbPromise;
    this._dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('endless_runner_models', 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('models');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this._dbPromise;
  }

  async storeModelBlob(id, arrayBuffer, extension) {
    const db = await this._openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('models', 'readwrite');
      tx.objectStore('models').put({ data: arrayBuffer, extension }, id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async loadModelBlob(id) {
    const db = await this._openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('models', 'readonly');
      const req = tx.objectStore('models').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async deleteModelBlob(id) {
    const db = await this._openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('models', 'readwrite');
      tx.objectStore('models').delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }
}

export const SaveManager = new SaveManagerClass();
