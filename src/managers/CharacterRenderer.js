/**
 * CharacterRenderer.js
 * -----------------------------------------------------------------------
 * Renders the active 3D character on a transparent <canvas> layered exactly
 * on top of the Phaser <canvas>. Phaser owns physics/collision (the player
 * is an invisible physics body); this renderer just draws the 3D model at
 * that body's screen position and drives its animation state. This hybrid
 * 2D-physics / 3D-visuals split is what lets a fully rigged GLB/VRM
 * character drop into a 2D endless-runner without reimplementing physics
 * in three.js.
 *
 * Also reused stand-alone (no Phaser sync) as the Character Manager's
 * rotate/zoom/pan preview.
 * -----------------------------------------------------------------------
 */
import { ANIMATION_STATES } from '../config.js';

export class CharacterRenderer {
  constructor(canvas, { transparent = true } = {}) {
    this.canvas = canvas;
    this.renderer = new window.THREE.WebGLRenderer({ canvas, alpha: transparent, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new window.THREE.Scene();
    this.camera = new window.THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.camera.position.set(0, 1.1, 4.2);
    this.camera.lookAt(0, 0.9, 0);

    const hemi = new window.THREE.HemisphereLight(0xffffff, 0x444455, 1.1);
    this.scene.add(hemi);
    const dir = new window.THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(3, 5, 2);
    dir.castShadow = true;
    this.scene.add(dir);

    this.root = new window.THREE.Group();
    this.scene.add(this.root);

    this.mixer = null;
    this.actions = {};
    this.currentAction = null;
    this.clock = new window.THREE.Clock();
    this.usingFallbackMotion = false;
    this._fallbackT = 0;

    this._orbit = { theta: 0, phi: 1.2, radius: 4.2, target: new window.THREE.Vector3(0, 0.9, 0) };
    this._raf = null;
  }

  resize(width, height) {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  // Loads a parsed character ({object3d, animations, meta}) from
  // CharacterManager.parseFile / loadStoredModel + parse.
  setCharacter(object3d, animations, animationMap) {
    this.root.clear();
    this.root.add(object3d);
    this.animationMap = animationMap || {};
    this.mixer = animations && animations.length ? new window.THREE.AnimationMixer(object3d) : null;
    this.actions = {};
    this.usingFallbackMotion = !this.mixer;

    if (this.mixer) {
      animations.forEach(clip => {
        this.actions[clip.name] = this.mixer.clipAction(clip);
      });
    }
    this.playState('idle');
  }

  playState(state) {
    this.currentState = state;
    if (!this.mixer) return; // fallback motion path handles it in update()
    const clipName = this.animationMap[state];
    const action = clipName ? this.actions[clipName] : null;
    if (!action) return; // no clip mapped for this state — hold last pose
    if (this.currentAction && this.currentAction !== action) {
      this.currentAction.fadeOut(0.15);
    }
    action.reset().fadeIn(0.15).play();
    this.currentAction = action;
  }

  update() {
    const dt = this.clock.getDelta();
    if (this.mixer) {
      this.mixer.update(dt);
    } else if (this.root.children[0]) {
      // Guaranteed-playable fallback motion for models with no animation
      // clips or no skeleton: a simple procedural bob/lean so the
      // character never looks static mid-run.
      this._fallbackT += dt;
      const model = this.root.children[0];
      const bob = this.currentState === 'run' ? Math.abs(Math.sin(this._fallbackT * 10)) * 0.06 : 0;
      const lean = this.currentState === 'slide' ? -0.9 : (this.currentState === 'jump' || this.currentState === 'doubleJump' ? -0.15 : 0);
      model.position.y = bob;
      model.rotation.x = lean;
    }
    this.renderer.render(this.scene, this.camera);
  }

  // ---- preview controls (Character Manager screen) ------------------------
  setOrbit(deltaTheta, deltaPhi, deltaRadius) {
    this._orbit.theta += deltaTheta;
    this._orbit.phi = Phaser?.Math?.Clamp ? Phaser.Math.Clamp(this._orbit.phi + deltaPhi, 0.3, 2.6) : Math.max(0.3, Math.min(2.6, this._orbit.phi + deltaPhi));
    this._orbit.radius = Math.max(1.2, Math.min(10, this._orbit.radius + deltaRadius));
    this._applyOrbit();
  }

  pan(dx, dy) {
    this._orbit.target.x += dx;
    this._orbit.target.y += dy;
    this._applyOrbit();
  }

  _applyOrbit() {
    const { theta, phi, radius, target } = this._orbit;
    this.camera.position.set(
      target.x + radius * Math.sin(phi) * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * Math.sin(phi) * Math.cos(theta)
    );
    this.camera.lookAt(target);
  }

  startPreviewLoop() {
    const tick = () => {
      this.update();
      this._raf = requestAnimationFrame(tick);
    };
    tick();
  }

  stopPreviewLoop() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  }

  dispose() {
    this.stopPreviewLoop();
    this.renderer.dispose();
  }
}
