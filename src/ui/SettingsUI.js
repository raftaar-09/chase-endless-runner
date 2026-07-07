/**
 * SettingsUI.js
 * Binds the Settings screen controls to SaveManager (persisted) and live
 * systems (AudioManager volumes, ThemeManager override, i18n).
 */
import { SaveManager } from '../managers/SaveManager.js';
import { AudioManager } from '../managers/AudioManager.js';
import { THEMES } from '../config.js';

export class SettingsUI {
  constructor({ onLanguageChange }) {
    this.onLanguageChange = onLanguageChange;
    this.screen = document.getElementById('screen-settings');
    document.getElementById('btn-settings-back').addEventListener('click', () => this.close());

    this._buildThemeOptions();
    this._bind();
  }

  _buildThemeOptions() {
    const sel = document.getElementById('set-theme');
    sel.innerHTML = ['<option value="auto">Auto (rotates with score)</option>']
      .concat(THEMES.map(t => `<option value="${t.id}">${t.name}</option>`)).join('');
  }

  _bind() {
    const s = SaveManager.getSettings();
    const el = (id) => document.getElementById(id);

    el('set-graphics').value = s.graphicsQuality;
    el('set-fps').value = String(s.fpsLimit);
    el('set-master').value = s.masterVolume;
    el('set-music').value = s.musicVolume;
    el('set-sfx').value = s.sfxVolume;
    el('set-difficulty').value = s.difficulty;
    el('set-language').value = s.language;
    el('set-theme').value = s.themeOverride;
    el('set-colorblind').checked = s.accessibility.colorblindMode;
    el('set-reduced-motion').checked = s.accessibility.reducedMotion;
    el('set-highcontrast').checked = s.accessibility.highContrast;

    const persist = () => {
      const settings = {
        graphicsQuality: el('set-graphics').value,
        fpsLimit: parseInt(el('set-fps').value, 10),
        masterVolume: parseFloat(el('set-master').value),
        musicVolume: parseFloat(el('set-music').value),
        sfxVolume: parseFloat(el('set-sfx').value),
        difficulty: el('set-difficulty').value,
        language: el('set-language').value,
        themeOverride: el('set-theme').value,
        controls: SaveManager.getSettings().controls,
        accessibility: {
          colorblindMode: el('set-colorblind').checked,
          reducedMotion: el('set-reduced-motion').checked,
          highContrast: el('set-highcontrast').checked
        }
      };
      SaveManager.saveSettings(settings);
      AudioManager.applySettings(settings);
      document.body.classList.toggle('colorblind-mode', settings.accessibility.colorblindMode);
      document.body.classList.toggle('reduced-motion', settings.accessibility.reducedMotion);
      document.body.classList.toggle('high-contrast', settings.accessibility.highContrast);
      this.onLanguageChange(settings.language);
      return settings;
    };

    ['set-graphics', 'set-fps', 'set-master', 'set-music', 'set-sfx', 'set-difficulty',
      'set-language', 'set-theme', 'set-colorblind', 'set-reduced-motion', 'set-highcontrast']
      .forEach(id => el(id).addEventListener('input', persist));

    // apply once on load so body classes/audio reflect saved settings immediately
    persist();
  }

  open() { this.screen.classList.remove('hidden'); }
  close() { this.screen.classList.add('hidden'); }
}
