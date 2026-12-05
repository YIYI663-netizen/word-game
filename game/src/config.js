// Every tuning number and colour for Chainspell in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Seconds on the round clock when a run begins. */
export const ROUND_SECONDS = 60;

/** Seconds on the per-word fuse: it starts here and shrinks a little with every link. */
export const FUSE_START = 12;
export const FUSE_MIN = 5;
export const FUSE_SHRINK = 0.3;

/** Clock seconds a good cast adds back (the clock never rises above ROUND_SECONDS). */
export const TIME_BONUS = 1.5;
/** Clock seconds lost for a rejected word, and for a fuse that burns out. */
export const WRONG_PENALTY = 2;
export const TIMEOUT_PENALTY = 3;

/** A cast must be at least this many letters to count. */
export const MIN_WORD = 3;

/** Bonus points for the rare letters, per letter in the cast word. */
export const RARE_POINTS = { q: 12, z: 12, x: 10, j: 10, k: 6, v: 6, f: 5, h: 5, y: 4, w: 4 };

/** Combo multiplier: 1 + COMBO_STEP per link of the streak, capped at COMBO_CAP. */
export const COMBO_STEP = 0.25;
export const COMBO_CAP = 4;

/** Idle seconds on one link before the game ghosts a hint word under the prompt. */
export const HINT_AFTER = 3.5;

export const PALETTE = {
  backdrop: '#141126',
  backdropDeep: '#0c0a1a',
  panel: '#221d42',
  panelEdge: '#453a7d',
  parchment: '#f3e9d2',
  ink: '#2a2140',
  text: '#f5efdd',
  muted: '#a79fd0',
  gold: '#f2c14e',
  goldDeep: '#c98f1b',
  ember: '#ff7a45',
  violet: '#9a6bff',
  good: '#7dd87d',
  bad: '#ff6b6b',
  tile: '#2e2760',
  tileEdge: '#57499c',
};

export const DISPLAY_FONT = 'Georgia, "Times New Roman", serif';
export const BODY_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'chainspell.best';
