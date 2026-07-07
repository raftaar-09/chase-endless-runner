/**
 * CharacterManager.js
 * -----------------------------------------------------------------------
 * Handles everything about *uploaded* 3D characters:
 *   - parsing .glb / .gltf (full support) and .vrm (best-effort, see below)
 *   - auto-detecting skeleton, materials, mesh, animation clips
 *   - auto-scaling to Dino-height and centering on origin
 *   - generating a 2D collision box for Phaser physics
 *   - fuzzy auto-mapping of clip names -> canonical ANIMATION_STATES
 *   - caching the raw file in IndexedDB (via SaveManager) + metadata
 *
 * VRM NOTE: VRM is a profile of glTF, so THREE.GLTFLoader can always parse
 * its mesh/skeleton/animation data. True VRM support (humanoid bone
 * retargeting, spring-bone physics, blend-shape expressions) needs the
 * @pixiv/three-vrm plugin. We load it if present (see index.html) and use
 * it when available; otherwise .vrm files still work as plain glTF models,
 * just without VRM-specific spring-bone jiggle/expression features. This is
 * flagged in the UI validation panel, never silently hidden.
 * -----------------------------------------------------------------------
 */
import { SaveManager } from './SaveManager.js';
import { ANIMATION_STATES, ANIMATION_NAME_HINTS } from '../config.js';

const TARGET_HEIGHT = 1.7; // matches the default character's world-unit height

function uid() { return 'char_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }

export const CharacterManager = {

  hasVRMSupport() {
    return typeof window !== 'undefined' && !!window.THREE_VRM;
  },

  /**
   * Parses a raw uploaded file (File object) into a loaded THREE.Group plus
   * full metadata. Does NOT persist it — call saveCharacter() after the
   * caller is happy with the mapping.
   */
  async parseFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const supported = ['glb', 'gltf', 'vrm', 'fbx'];
    if (!supported.includes(ext)) {
      throw new ValidationError(`Unsupported format ".${ext}". Please upload .glb, .gltf, .vrm, or .fbx.`);
    }
    const buffer = await file.arrayBuffer();
    const sizeMB = buffer.byteLength / (1024 * 1024);
    if (sizeMB > 80) {
      throw new ValidationError(`Model too large (${sizeMB.toFixed(1)} MB). Please keep uploads under 80 MB — try compressing textures or using Draco/meshopt compression.`);
    }

    const { object3d, animations, isVRM } = await this._loadObject(buffer, ext);
    const meta = this._extractMetadata(object3d, animations, { name: file.name, size: file.size }, ext, isVRM);
    this._autoScaleAndCenter(object3d, meta);

    return { object3d, animations, meta, rawBuffer: buffer };
  },

  /**
   * Re-loads a previously-saved character (from IndexedDB) into a fresh
   * THREE.Group for a new game/preview session. Re-uses the saved metadata
   * (name, animation mapping, id) rather than re-extracting it, except for
   * geometry-derived fields which must come from the freshly parsed object.
   */
  async parseStoredCharacter(id) {
    const meta = SaveManager.getCharacterList().find(c => c.id === id);
    if (!meta) throw new ValidationError('Character not found in saved list.');
    const blob = await this.loadStoredModel(id);
    const { object3d, animations } = await this._loadObject(blob.data, blob.extension);
    this._autoScaleAndCenter(object3d, meta);
    return { object3d, animations, meta };
  },

  // Shared by parseFile and parseStoredCharacter: turns a raw ArrayBuffer +
  // extension into a loaded THREE.Group and its animation clips.
  async _loadObject(buffer, ext) {
    let object3d, animations, isVRM = false, vrmInstance = null;

    if (ext === 'fbx') {
      if (!window.THREE.FBXLoader) throw new ValidationError('FBX loader not available in this build.');
      const loader = new window.THREE.FBXLoader();
      object3d = loader.parse(buffer, '');
      animations = object3d.animations || [];
    } else {
      const loader = new window.THREE.GLTFLoader();
      if (window.THREE_VRM && ext === 'vrm') {
        loader.register(parser => new window.THREE_VRM.VRMLoaderPlugin(parser));
      }
      const gltf = await new Promise((res, rej) => {
        loader.parse(buffer, '', (g) => res(g), (err) => rej(err));
      });
      if (ext === 'vrm' && gltf.userData && gltf.userData.vrm) {
        isVRM = true;
        vrmInstance = gltf.userData.vrm;
        object3d = vrmInstance.scene;
      } else {
        object3d = gltf.scene;
      }
      animations = gltf.animations || [];
    }
    return { object3d, animations, isVRM, vrmInstance };
  },

  _extractMetadata(object3d, animations, file, ext, isVRM) {
    let vertexCount = 0, triCount = 0, boneCount = 0, hasSkeleton = false, materialCount = 0;
    const materialSet = new Set();
    const missingTextures = [];

    object3d.traverse(node => {
      if (node.isMesh || node.isSkinnedMesh) {
        const geo = node.geometry;
        if (geo) {
          vertexCount += geo.attributes.position ? geo.attributes.position.count : 0;
          triCount += geo.index ? geo.index.count / 3 : (geo.attributes.position ? geo.attributes.position.count / 3 : 0);
        }
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach(m => {
          if (!m) return;
          materialSet.add(m.uuid);
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach(slot => {
            if (m[slot] === undefined) return;
            if (m[slot] === null && m[`${slot}_expected`]) missingTextures.push(`${node.name || 'mesh'}:${slot}`);
          });
        });
      }
      if (node.isBone) { boneCount++; hasSkeleton = true; }
      if (node.isSkinnedMesh && node.skeleton) hasSkeleton = true;
    });
    materialCount = materialSet.size;

    const animationList = animations.map(a => a.name || 'unnamed');
    const animationMap = this._autoMapAnimations(animationList);

    const warnings = [];
    if (!hasSkeleton) warnings.push({ level: 'warning', message: 'No skeleton/bones detected — the model will be treated as a static rigid body using built-in fallback motion (bob/tilt) instead of skinned animation.' });
    if (animations.length === 0) warnings.push({ level: 'info', message: 'No animation clips found — fallback animations supplied by the game will be used for all states.' });
    if (triCount > 150000) warnings.push({ level: 'warning', message: `High polygon count (${Math.round(triCount).toLocaleString()} tris) may reduce performance on lower-end devices. Consider decimating the mesh.` });
    if (ext === 'vrm' && !isVRM) warnings.push({ level: 'warning', message: 'VRM-specific data (spring bones, expressions) was not detected or the VRM plugin is unavailable — loaded as a standard glTF model instead.' });

    return {
      id: uid(),
      name: file.name.replace(/\.[^.]+$/, ''),
      fileName: file.name,
      extension: ext,
      isVRM,
      fileSizeBytes: file.size,
      vertexCount: Math.round(vertexCount),
      triCount: Math.round(triCount),
      materialCount,
      boneCount,
      hasSkeleton,
      animationList,
      animationMap,     // canonical state -> clip name (or null)
      warnings,
      createdAt: Date.now()
    };
  },

  // Fuzzy-match uploaded clip names onto our canonical animation states.
  _autoMapAnimations(clipNames) {
    const map = {};
    ANIMATION_STATES.forEach(state => {
      const hints = ANIMATION_NAME_HINTS[state] || [state.toLowerCase()];
      const match = clipNames.find(name => hints.some(h => name.toLowerCase().includes(h)));
      map[state] = match || null;
    });
    return map;
  },

  // Scales the model so its bounding-box height ~= TARGET_HEIGHT world
  // units (matching the Dino-sized default character) and re-centers it
  // so its feet sit on y=0 and it's horizontally centered on x/z=0.
  _autoScaleAndCenter(object3d, meta) {
    const box = new window.THREE.Box3().setFromObject(object3d);
    const size = new window.THREE.Vector3();
    box.getSize(size);
    const height = size.y || 1;
    const scale = TARGET_HEIGHT / height;
    object3d.scale.setScalar(scale);

    // Recompute after scaling to correct center/feet position.
    const box2 = new window.THREE.Box3().setFromObject(object3d);
    const center = new window.THREE.Vector3();
    box2.getCenter(center);
    object3d.position.x -= center.x;
    object3d.position.z -= center.z;
    object3d.position.y -= box2.min.y; // feet on ground plane

    object3d.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });

    meta.collisionBox = {
      width: size.x * scale,
      height: TARGET_HEIGHT,
      depth: size.z * scale
    };
  },

  async saveCharacter(parsed) {
    const { meta, rawBuffer } = parsed;
    await SaveManager.storeModelBlob(meta.id, rawBuffer, meta.extension);
    SaveManager.upsertCharacterMeta(meta);
    return meta;
  },

  async loadStoredModel(id) {
    const blob = await SaveManager.loadModelBlob(id);
    if (!blob) throw new ValidationError('Stored model not found — it may have been cleared from browser storage.');
    return blob; // { data: ArrayBuffer, extension }
  },

  async deleteCharacter(id) {
    await SaveManager.deleteModelBlob(id);
    SaveManager.removeCharacterMeta(id);
    const active = SaveManager.getActiveCharacterId();
    if (active === id) SaveManager.setActiveCharacterId('default');
  },

  async duplicateCharacterMeta(id, newName) {
    const list = SaveManager.getCharacterList();
    const original = list.find(c => c.id === id);
    if (!original) throw new ValidationError('Character not found.');
    const blob = await SaveManager.loadModelBlob(id);
    const copy = { ...original, id: uid(), name: newName || original.name + ' Copy', createdAt: Date.now() };
    if (blob) await SaveManager.storeModelBlob(copy.id, blob.data, blob.extension);
    SaveManager.upsertCharacterMeta(copy);
    return copy;
  }
};

export class ValidationError extends Error {
  constructor(message) { super(message); this.name = 'ValidationError'; }
}
