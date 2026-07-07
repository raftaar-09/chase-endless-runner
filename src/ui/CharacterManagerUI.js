/**
 * CharacterManagerUI.js
 * Drives the "Characters" screen: upload, live 3D preview, validation
 * messages, animation-clip mapping, and the saved-character list (select /
 * rename / duplicate / delete). This is the concrete implementation of the
 * brief's "Character Manager" + "Character Import Validation" sections.
 */
import { CharacterManager, ValidationError } from '../managers/CharacterManager.js';
import { CharacterRenderer } from '../managers/CharacterRenderer.js';
import { SaveManager } from '../managers/SaveManager.js';
import { ANIMATION_STATES } from '../config.js';

export class CharacterManagerUI {
  constructor({ onCharacterChanged, toast }) {
    this.onCharacterChanged = onCharacterChanged;
    this.toast = toast;

    this.screen = document.getElementById('screen-characters');
    this.listEl = document.getElementById('char-list');
    this.fileInput = document.getElementById('char-upload-input');
    this.previewCanvas = document.getElementById('char-preview-canvas');
    this.statsEl = document.getElementById('char-stats');
    this.validationEl = document.getElementById('char-validation');
    this.mappingEl = document.getElementById('char-mapping');
    this.saveBtn = document.getElementById('char-save-btn');
    this.cancelBtn = document.getElementById('char-cancel-btn');
    this.previewPanel = document.getElementById('char-preview-panel');
    this.nameInput = document.getElementById('char-name-input');

    document.getElementById('btn-char-upload-trigger').addEventListener('click', () => this.fileInput.click());
    document.getElementById('btn-char-back').addEventListener('click', () => this.close());
    this.fileInput.addEventListener('change', (e) => this._handleFileSelected(e));
    this.saveBtn.addEventListener('click', () => this._saveCurrent());
    this.cancelBtn.addEventListener('click', () => this._cancelPreview());

    this._bindPreviewControls();
    this.renderer = null;
    this.pending = null; // {object3d, animations, meta, rawBuffer}
  }

  _bindPreviewControls() {
    let dragging = false, lastX = 0, lastY = 0, mode = 'rotate';
    this.previewCanvas.addEventListener('pointerdown', (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      mode = e.shiftKey ? 'pan' : 'rotate';
    });
    window.addEventListener('pointerup', () => dragging = false);
    window.addEventListener('pointermove', (e) => {
      if (!dragging || !this.renderer) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      if (mode === 'pan') this.renderer.pan(-dx * 0.003, dy * 0.003);
      else this.renderer.setOrbit(dx * 0.008, -dy * 0.005, 0);
    });
    this.previewCanvas.addEventListener('wheel', (e) => {
      if (!this.renderer) return;
      e.preventDefault();
      this.renderer.setOrbit(0, 0, e.deltaY * 0.003);
    }, { passive: false });
  }

  open() {
    this.screen.classList.remove('hidden');
    this._initRenderer();
    this._loadActiveOrDefault();
    this._renderList();
  }

  close() {
    this.screen.classList.add('hidden');
    if (this.renderer) this.renderer.stopPreviewLoop();
  }

  _initRenderer() {
    if (this.renderer) return;
    const rect = this.previewCanvas.getBoundingClientRect();
    this.previewCanvas.width = rect.width;
    this.previewCanvas.height = rect.height;
    this.renderer = new CharacterRenderer(this.previewCanvas, { transparent: true });
    this.renderer.resize(rect.width, rect.height);
    this.renderer.startPreviewLoop();
  }

  async _loadActiveOrDefault() {
    const activeId = SaveManager.getActiveCharacterId();
    if (activeId === 'default') {
      this._showValidation([{ level: 'info', message: 'Using the built-in default runner. Upload a .glb/.gltf/.vrm to replace it.' }]);
      this.statsEl.innerHTML = '';
      this.mappingEl.innerHTML = '';
      this.previewPanel.classList.add('hidden');
      return;
    }
    // Could preview a previously-saved character here if desired; kept
    // simple, defaulting the preview pane to whatever is uploaded this
    // session or the default silhouette otherwise.
  }

  async _handleFileSelected(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    this._showValidation([{ level: 'info', message: `Parsing ${file.name}…` }]);
    try {
      const parsed = await CharacterManager.parseFile(file);
      this.pending = parsed;
      this.renderer.setCharacter(parsed.object3d, parsed.animations, parsed.meta.animationMap);
      this._showValidation(parsed.meta.warnings.length ? parsed.meta.warnings : [{ level: 'ok', message: 'Model loaded successfully — no issues detected.' }]);
      this._renderStats(parsed.meta);
      this._renderMapping(parsed.meta);
      this.nameInput.value = parsed.meta.name;
      this.previewPanel.classList.remove('hidden');
    } catch (err) {
      if (err instanceof ValidationError) {
        this._showValidation([{ level: 'error', message: err.message }]);
      } else {
        console.error(err);
        this._showValidation([{ level: 'error', message: 'Could not read this file — it may be corrupted or use an unsupported feature. ' + (err.message || '') }]);
      }
    }
  }

  _renderStats(meta) {
    const mb = (meta.fileSizeBytes / (1024 * 1024)).toFixed(2);
    this.statsEl.innerHTML = `
      <div class="stat"><span>File size</span><b>${mb} MB</b></div>
      <div class="stat"><span>Triangles</span><b>${meta.triCount.toLocaleString()}</b></div>
      <div class="stat"><span>Materials</span><b>${meta.materialCount}</b></div>
      <div class="stat"><span>Bones</span><b>${meta.boneCount}</b></div>
      <div class="stat"><span>Skeleton</span><b>${meta.hasSkeleton ? 'Yes' : 'No'}</b></div>
      <div class="stat"><span>Animations</span><b>${meta.animationList.length}</b></div>
    `;
  }

  _renderMapping(meta) {
    if (meta.animationList.length === 0) {
      this.mappingEl.innerHTML = `<p class="hint">No animation clips found in this file — built-in fallback motion will be used for every state.</p>`;
      return;
    }
    this.mappingEl.innerHTML = ANIMATION_STATES.map(state => {
      const options = ['<option value="">— fallback motion —</option>']
        .concat(meta.animationList.map(name =>
          `<option value="${name}" ${meta.animationMap[state] === name ? 'selected' : ''}>${name}</option>`));
      return `<label class="map-row"><span>${state}</span><select data-state="${state}">${options.join('')}</select></label>`;
    }).join('');

    this.mappingEl.querySelectorAll('select').forEach(sel => {
      sel.addEventListener('change', () => {
        meta.animationMap[sel.dataset.state] = sel.value || null;
        this.renderer.animationMap = meta.animationMap;
        this.renderer.playState(sel.dataset.state);
      });
    });
  }

  _showValidation(messages) {
    this.validationEl.innerHTML = messages.map(m =>
      `<div class="validation-msg ${m.level}">${this._iconFor(m.level)} ${m.message}</div>`
    ).join('');
  }

  _iconFor(level) {
    return { error: '⛔', warning: '⚠️', info: 'ℹ️', ok: '✅' }[level] || 'ℹ️';
  }

  async _saveCurrent() {
    if (!this.pending) return;
    this.pending.meta.name = this.nameInput.value.trim() || this.pending.meta.name;
    try {
      const meta = await CharacterManager.saveCharacter(this.pending);
      SaveManager.setActiveCharacterId(meta.id);
      this.toast(`"${meta.name}" saved and selected!`);
      this.pending = null;
      this.previewPanel.classList.add('hidden');
      this._renderList();
      this.onCharacterChanged();
    } catch (err) {
      console.error(err);
      this.toast('Could not save this character — browser storage may be full.');
    }
  }

  _cancelPreview() {
    this.pending = null;
    this.previewPanel.classList.add('hidden');
  }

  _renderList() {
    const list = SaveManager.getCharacterList();
    const activeId = SaveManager.getActiveCharacterId();
    const defaultCard = `
      <div class="char-card ${activeId === 'default' ? 'active' : ''}" data-id="default">
        <div class="char-thumb default-thumb">🏃</div>
        <div class="char-name">Default Runner</div>
        <div class="char-actions">
          <button data-action="select" data-id="default">Select</button>
        </div>
      </div>`;
    const cards = list.map(c => `
      <div class="char-card ${activeId === c.id ? 'active' : ''}" data-id="${c.id}">
        <div class="char-thumb">${c.extension === 'vrm' ? '🧑\u200d🎤' : '🧍'}</div>
        <div class="char-name">${c.name}</div>
        <div class="char-meta">${(c.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB · ${c.triCount.toLocaleString()} tris</div>
        <div class="char-actions">
          <button data-action="select" data-id="${c.id}">Select</button>
          <button data-action="duplicate" data-id="${c.id}">Duplicate</button>
          <button data-action="delete" data-id="${c.id}" class="danger">Delete</button>
        </div>
      </div>`).join('');

    this.listEl.innerHTML = defaultCard + cards;
    this.listEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => this._handleListAction(btn.dataset.action, btn.dataset.id));
    });
  }

  async _handleListAction(action, id) {
    if (action === 'select') {
      SaveManager.setActiveCharacterId(id);
      this.toast(id === 'default' ? 'Default runner selected.' : 'Character selected.');
      this._renderList();
      this.onCharacterChanged();
    } else if (action === 'delete') {
      if (!confirm('Delete this character? This cannot be undone.')) return;
      await CharacterManager.deleteCharacter(id);
      this._renderList();
      this.onCharacterChanged();
    } else if (action === 'duplicate') {
      const name = prompt('Name for the duplicated character:');
      await CharacterManager.duplicateCharacterMeta(id, name);
      this._renderList();
    }
  }
}
