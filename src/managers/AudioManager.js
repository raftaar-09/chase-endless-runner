/**
 * AudioManager.js
 * Loads every sound from assets/audio/*.mp3 (see config.AUDIO_FILES). Users
 * can replace any file on disk without touching code. If a file is missing
 * or fails to decode, playback of that cue silently no-ops instead of
 * throwing, so the game is always playable without audio assets present.
 */
import { AUDIO_FILES } from '../config.js';

class AudioManagerClass {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.available = {};
    this.settings = { master: 0.8, music: 0.6, sfx: 0.9 };
    this.musicSource = null;
    this.musicGain = null;
  }

  async init(settings) {
    if (settings) this.applySettings(settings);
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('AudioManager: Web Audio unavailable', e);
      return;
    }
    await Promise.all(Object.entries(AUDIO_FILES).map(([key, path]) => this._load(key, path)));
  }

  async _load(key, path) {
    try {
      const res = await fetch(path);
      if (!res.ok) throw new Error('missing file: ' + path);
      const arr = await res.arrayBuffer();
      const buf = await this.ctx.decodeAudioData(arr);
      this.buffers[key] = buf;
      this.available[key] = true;
    } catch (e) {
      // Expected when the user hasn't dropped in their own audio yet.
      this.available[key] = false;
    }
  }

  applySettings(settings) {
    this.settings.master = settings.masterVolume ?? this.settings.master;
    this.settings.music = settings.musicVolume ?? this.settings.music;
    this.settings.sfx = settings.sfxVolume ?? this.settings.sfx;
    if (this.musicGain) {
      this.musicGain.gain.value = this.settings.master * this.settings.music;
    }
  }

  play(key, { loop = false } = {}) {
    if (!this.ctx || !this.available[key]) return null;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[key];
    src.loop = loop;
    const gain = this.ctx.createGain();
    gain.gain.value = this.settings.master * this.settings.sfx;
    src.connect(gain).connect(this.ctx.destination);
    src.start(0);
    return src;
  }

  playMusic(key) {
    this.stopMusic();
    if (!this.ctx || !this.available[key]) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[key];
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = this.settings.master * this.settings.music;
    src.connect(gain).connect(this.ctx.destination);
    src.start(0);
    this.musicSource = src;
    this.musicGain = gain;
  }

  stopMusic() {
    if (this.musicSource) {
      try { this.musicSource.stop(); } catch (e) { /* already stopped */ }
      this.musicSource = null;
      this.musicGain = null;
    }
  }
}

export const AudioManager = new AudioManagerClass();
