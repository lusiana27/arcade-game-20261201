// HIVEHOLD main: wires the game to the canvas and runs the browser loop.
import { createGame, startRun, stepGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

/** Wire the game to a canvas and run it. */
export function bootGame(canvas) {
  const ctx = canvas.getContext('2d');
  const state = createGame(1337);
  const input = createInput(canvas);
  const sounds = createSoundBank();
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');

  if (shotName) {
    // Deterministic screenshot mode: stage one scene, draw it once, stop.
    stageShot(shotName, state);
    drawGame(ctx, state);
    document.title = `HIVEHOLD shot=${shotName}`;
    return;
  }

  function frame() {
    if (state.screen === SCREEN_TITLE && (input.firing || input.keys.has('Space') || input.keys.has('Enter'))) {
      sounds.unlock();
      startRun(state);
    } else if (state.screen === SCREEN_OVER && input.restartQueued) {
      input.restartQueued = false;
      startRun(state);
    } else if (state.screen === SCREEN_PLAY) {
      stepGame(state, input, sounds);
    }
    input.dashQueued = false;
    drawGame(ctx, state);
    requestAnimationFrame(frame);
  }

  window.addEventListener('pointerdown', () => sounds.unlock(), { once: true });
  window.addEventListener('keydown', () => sounds.unlock(), { once: true });
  requestAnimationFrame(frame);
}

const canvas = document.getElementById('game');
if (canvas) bootGame(canvas);
