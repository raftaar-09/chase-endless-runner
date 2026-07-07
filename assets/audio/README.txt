Drop your own MP3 files here using these exact filenames — no code changes
needed, AudioManager (src/managers/AudioManager.js) loads them by path and
silently skips any that are missing:

  jump.mp3          — single jump
  double_jump.mp3   — mid-air second jump
  slide.mp3         — slide start
  hit.mp3           — collision / death
  coin.mp3          — coin pickup
  powerup.mp3       — reserved for future power-up items
  theme.mp3         — plays on background-theme change
  bgmusic.mp3       — looping gameplay music
  gameover.mp3       — game over stinger

No royalty-bearing audio is bundled with this project. Good free sources:
freesound.org (check each clip's license), opengameart.org, or your own
recordings.
