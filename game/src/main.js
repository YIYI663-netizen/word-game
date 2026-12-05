// Boot and the one loop: load the word hoard, build the chain, wire the keyboard, and
// paint. While a run is live the loop ticks the clock and the fuse; casts and breaks
// come back as events and become floaters, shakes and announcements here, where the
// effects live — the chain module itself is pure rules.
//
// ?seed=N fixes the dealt words. ?shot=start|play|fever|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.

import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { loadLexicon } from './words.js';
import { createChain, EVENT_BREAK, EVENT_CAST, EVENT_OVER, EVENT_REJECT, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './chain.js';
import { ACTION_CAST, ACTION_CONFIRM, ACTION_ERASE, ACTION_TYPE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const MAX_TYPED = 14;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const lexicon = await loadLexicon();
const chain = createChain(lexicon, createRandom(seed));
const renderer = createRenderer(canvas);

// Visual effects the rules know nothing about: rising score floaters, the reject
// shake, and the dust motes drifting over the backdrop.
const fx = {
  time: 0,
  shake: 0,
  floaters: [],
  motes: Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 733) % 1280) + (i % 7) * 13,
    y: (i * 389) % 720,
    r: 1 + (i % 3) * 0.7,
    speed: 4 + (i % 5) * 2.2,
    alpha: 0.05 + (i % 4) * 0.03,
  })),
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();

function announce(message) {
  status.textContent = message;
}

function floater(text, color = '#f2c14e') {
  fx.floaters.push({ text, x: 985, y: 300, color, at: fx.time });
  fx.floaters = fx.floaters.filter((f) => fx.time - f.at < 1.4);
}

function settleRun() {
  if (chain.state.score > best) {
    best = chain.state.score;
    saveBest(best);
  }
  announce(`The chain breaks. Final score ${chain.state.score}. ${chain.state.casts} words cast.`);
}

function handleEvent(event) {
  if (!event) return;
  const s = chain.state;
  if (event.kind === EVENT_CAST) {
    floater(`+${event.points}`);
    if (event.message) {
      s.message = event.message;
      s.messageKind = 'good';
    }
    announce(`Cast ${event.word.toUpperCase()} for ${event.points}. Score ${s.score}.`);
  } else if (event.kind === EVENT_REJECT) {
    fx.shake = 1;
    announce(event.message);
  } else if (event.kind === EVENT_BREAK) {
    announce('The fuse burnt out. A new word is dealt.');
  }
  if (event.kind === EVENT_OVER || s.screen === SCREEN_OVER) settleRun();
}

function runShot(name) {
  const staged = stageShot(name, chain, createRandom(seed));
  fx.floaters = staged.floaters;
  let painted = 0;
  function paint() {
    renderer.draw(chain, fx, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, (action, letter) => {
    const s = chain.state;
    if (action === ACTION_CONFIRM && s.screen !== SCREEN_PLAY) {
      chain.start();
      announce('A new chain. Type a word that opens with the gold letters, then press Enter.');
      return;
    }
    if (s.screen !== SCREEN_PLAY) return;
    if (action === ACTION_TYPE && s.typed.length < MAX_TYPED) {
      s.typed += letter;
      s.idle = 0;
    } else if (action === ACTION_ERASE) {
      s.typed = s.typed.slice(0, -1);
      s.idle = 0;
    } else if (action === ACTION_CAST && s.typed.length > 0) {
      handleEvent(chain.submit(s.typed));
    }
  });

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    fx.time += dt;
    fx.shake = Math.max(0, fx.shake - dt * 3);
    if (chain.state.screen === SCREEN_PLAY) handleEvent(chain.tick(dt));
    renderer.draw(chain, fx, best);
  }
  announce('Chainspell. Press Enter or click to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
