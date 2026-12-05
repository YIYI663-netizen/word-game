// The chain itself: Chainspell's rules and state. A run is a chain of words where each
// cast word must open with the last two letters of the word before it. Longer words and
// rare letters score more, a streak builds a combo multiplier, and the clock and the
// per-word fuse both burn. A word that ends in a dead link — two letters no word in the
// hoard opens with — turns the next link wild: any word opening with its last letter.
//
// This module is pure rules: no drawing, no DOM. The renderer reads the state, the
// input layer feeds it keystrokes, and submit()/tick() answer with events the caller
// turns into floaters, flashes and announcements.

import {
  COMBO_CAP,
  COMBO_STEP,
  FUSE_MIN,
  FUSE_SHRINK,
  FUSE_START,
  HINT_AFTER,
  MIN_WORD,
  RARE_POINTS,
  ROUND_SECONDS,
  TIME_BONUS,
  TIMEOUT_PENALTY,
  WRONG_PENALTY,
} from './config.js';
import { pick } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_CAST = 'cast';
export const EVENT_REJECT = 'reject';
export const EVENT_BREAK = 'break';
export const EVENT_WILD = 'wild';
export const EVENT_OVER = 'over';

/** How many words opening with `pair` are still fresh (not already in the chain). */
function freshCount(lexicon, pair, used) {
  let count = 0;
  for (const word of lexicon.wordsStartingWith(pair)) if (!used.has(word)) count += 1;
  return count;
}

/**
 * The link the next cast must satisfy: the word's last two letters, while any fresh
 * word in the hoard opens with them; otherwise the link is dead and turns wild — the
 * next cast needs only the last letter. (A pair can die two ways: no word opens with
 * it at all, or every word that does is already in this chain.)
 */
function linkFor(lexicon, word, used) {
  const pair = word.slice(-2);
  if (freshCount(lexicon, pair, used) > 0) return { kind: 'pair', text: pair };
  return { kind: 'wild', text: word.slice(-1) };
}

/** Points a word is worth before the combo multiplier: length, plus its rare letters. */
export function wordPoints(word) {
  let points = word.length * 10;
  for (const letter of word) points += RARE_POINTS[letter] ?? 0;
  return points;
}

export function createChain(lexicon, random) {
  const state = {
    screen: SCREEN_TITLE,
    score: 0,
    timeLeft: ROUND_SECONDS,
    fuse: FUSE_START,
    fuseMax: FUSE_START,
    streak: 0,
    bestStreak: 0,
    chain: [],
    required: null,
    typed: '',
    used: new Set(),
    casts: 0,
    bestWord: null,
    idle: 0,
    message: '',
    messageKind: '',
  };

  function multiplier() {
    return Math.min(1 + state.streak * COMBO_STEP, COMBO_CAP);
  }

  function start() {
    state.screen = SCREEN_PLAY;
    state.score = 0;
    state.timeLeft = ROUND_SECONDS;
    state.streak = 0;
    state.bestStreak = 0;
    state.chain = [];
    state.used = new Set();
    state.casts = 0;
    state.bestWord = null;
    state.typed = '';
    state.message = '';
    deal();
  }

  /** Open a fresh link: a new start word from the hoard, the chain reset around it. */
  function deal() {
    const opener = lexicon.pickStartWord(random);
    state.chain = [opener];
    state.used = new Set([opener]);
    state.required = linkFor(lexicon, opener, state.used);
    state.fuseMax = Math.max(FUSE_MIN, FUSE_START - FUSE_SHRINK * state.casts);
    state.fuse = state.fuseMax;
    state.idle = 0;
  }

  /**
   * Judge a cast word. Returns an event: a cast (points scored, the chain grew), a
   * reject (why, in words a player can act on) or a wild notice riding on a cast whose
   * word ended in a dead link.
   */
  function submit(raw) {
    const word = raw.trim().toLowerCase();
    const need = state.required;
    const reject = (message) => {
      state.timeLeft = Math.max(0, state.timeLeft - WRONG_PENALTY);
      state.streak = 0;
      state.message = message;
      state.messageKind = 'bad';
      if (state.timeLeft <= 0) return finish({ kind: EVENT_REJECT, message });
      return { kind: EVENT_REJECT, message };
    };
    if (word.length < MIN_WORD) return reject('Too short — a cast needs at least 3 letters.');
    if (need.kind === 'pair' && !word.startsWith(need.text)) {
      return reject(`The chain demands ${need.text.toUpperCase()} — this word opens with ${word.slice(0, 2).toUpperCase()}.`);
    }
    if (need.kind === 'wild' && !word.startsWith(need.text)) {
      return reject(`Wild link: the word must open with ${need.text.toUpperCase()}.`);
    }
    if (!lexicon.has(word)) return reject(`“${word.toUpperCase()}” is not in the word hoard.`);
    if (state.used.has(word)) return reject(`“${word.toUpperCase()}” is already in this chain.`);

    const mult = multiplier();
    const points = Math.round(wordPoints(word) * mult);
    state.score += points;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.casts += 1;
    state.chain.push(word);
    state.used.add(word);
    if (!state.bestWord || points > state.bestWord.points) state.bestWord = { word, points };
    state.timeLeft = Math.min(ROUND_SECONDS, state.timeLeft + TIME_BONUS);
    state.required = linkFor(lexicon, word, state.used);
    state.fuseMax = Math.max(FUSE_MIN, FUSE_START - FUSE_SHRINK * state.casts);
    state.fuse = state.fuseMax;
    state.idle = 0;
    state.typed = '';
    state.message = '';
    const event = { kind: EVENT_CAST, word, points, mult, wild: state.required.kind === 'wild' };
    if (event.wild) event.message = `Dead link ${word.slice(-2).toUpperCase()} — the next link is wild!`;
    return event;
  }

  function finish(event) {
    state.screen = SCREEN_OVER;
    return { ...event, kind: EVENT_OVER };
  }

  /**
   * Advance the clock and the fuse by dt seconds while playing. A burnt-out fuse
   * breaks the streak, costs clock, and deals a fresh opener; an empty clock ends
   * the run. Returns an event or null.
   */
  function tick(dt) {
    if (state.screen !== SCREEN_PLAY) return null;
    state.timeLeft -= dt;
    state.fuse -= dt;
    state.idle += dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      return finish({ kind: EVENT_OVER });
    }
    if (state.fuse <= 0) {
      state.streak = 0;
      state.timeLeft = Math.max(0, state.timeLeft - TIMEOUT_PENALTY);
      state.message = 'The fuse burnt out — the chain breaks and a new word is dealt.';
      state.messageKind = 'bad';
      if (state.timeLeft <= 0) return finish({ kind: EVENT_BREAK });
      deal();
      return { kind: EVENT_BREAK };
    }
    return null;
  }

  /** Every fresh hoard word that satisfies the current link, in hoard order. */
  function continuations() {
    const need = state.required;
    const pool = need.kind === 'pair' ? lexicon.wordsStartingWith(need.text) : lexicon.wordsStartingWithLetter(need.text);
    return pool.filter((word) => !state.used.has(word));
  }

  /** A hoard word that would satisfy the current link, for hints and the shot bot. */
  function findContinuation() {
    const fresh = continuations();
    return fresh.length > 0 ? pick(random, fresh) : null;
  }

  /** The hint to ghost under the prompt once the player has been idle a while. */
  function hint() {
    if (state.screen !== SCREEN_PLAY || state.idle < HINT_AFTER) return null;
    const word = findContinuation();
    if (!word) return null;
    const shown = state.required.kind === 'pair' ? 2 : 1;
    return word.slice(0, shown) + '•'.repeat(word.length - shown) + ` · ${word.length} letters`;
  }

  /** How many fresh words in the hoard satisfy the current link. */
  function openings() {
    return continuations().length;
  }

  return { state, start, submit, tick, multiplier, continuations, findContinuation, hint, openings };
}
