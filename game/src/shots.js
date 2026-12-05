// The screenshot scenes behind ?shot=start|play|fever|end. Each one plays the real
// rules forward — the bot casts real hoard words through the chain's own submit(), so
// the score, streak, chain and recap in the frame are exactly what a player's game
// produces — then poses the frame: a half-typed next word on the casting line, a
// floater still rising from the last cast. The same seed always stages the same frame.

import { RARE_POINTS } from './config.js';
import { EVENT_CAST, SCREEN_OVER } from './chain.js';

/** A photogenic next word: sevenish letters, rare letters welcome, a little seeded chance. */
function chooseWord(chain, random) {
  const pool = chain.continuations();
  if (pool.length === 0) return null;
  let bestWord = null;
  let bestScore = -Infinity;
  for (const word of pool) {
    let score = word.length - Math.abs(word.length - 7) * 2 + random() * 3;
    for (const letter of word) if (RARE_POINTS[letter]) score += 2;
    // Real-looking words only for the camera: a vowel and at least four letters.
    if (/[aeiou]/.test(word)) score += 6;
    else score -= 6;
    if (word.length < 4) score -= 4;
    if (score > bestScore) {
      bestScore = score;
      bestWord = word;
    }
  }
  return bestWord;
}

function castLinks(chain, random, links) {
  let last = null;
  for (let i = 0; i < links; i += 1) {
    const word = chooseWord(chain, random);
    if (!word) break;
    const event = chain.submit(word);
    if (!event || event.kind !== EVENT_CAST) break;
    last = event;
  }
  return last;
}

function multText(mult) {
  return `×${mult.toFixed(2).replace(/\.?0+$/, '')}`;
}

/**
 * Stage the named scene on a fresh chain and return the floaters to seed the frame
 * with. 'start' is the title screen as dealt; 'end' runs a long chain out of time.
 */
export function stageShot(name, chain, random) {
  if (name !== 'play' && name !== 'fever' && name !== 'end') return { floaters: [] };
  chain.start();
  const state = chain.state;
  if (name === 'end') {
    castLinks(chain, random, 11);
    state.timeLeft = 0;
    state.screen = SCREEN_OVER;
    return { floaters: [] };
  }
  const last = castLinks(chain, random, name === 'fever' ? 8 : 5);
  if (name === 'fever') {
    // Deep in a streak: the fuse nearly burnt, the clock low, the hoard whispering a hint.
    state.timeLeft = 23;
    state.fuse = state.fuseMax * 0.3;
    state.idle = 99;
    state.typed = '';
  } else {
    state.timeLeft = 41;
    const next = chooseWord(chain, random);
    if (next) state.typed = next.slice(0, 3);
  }
  const floaters = last
    ? [{ text: `+${last.points} ${multText(last.mult)}`, x: 985, y: 300, color: '#f2c14e', at: -0.3 }]
    : [];
  return { floaters };
}
