import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  create() {
    // No external art to preload — everything is generated procedurally in
    // GameScene via utils/TextureGenerator.js. This keeps first-load instant
    // and means the project runs with zero missing-asset errors out of the box.
    this.scale.on('resize', (gameSize) => {
      this.cameras.resize(gameSize.width, gameSize.height);
    });
    // GameScene is started explicitly by main.js once it knows which
    // character/init-data to pass in (see main.js `startGame`).
  }
}
