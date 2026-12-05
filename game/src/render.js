// The renderer: everything the player sees, drawn on one canvas in a fixed 1280x720
// logical field and scaled to the window. Words are chains of rune tiles; the two
// letters a link turns on are always gold, so the rule of the game is visible at a
// glance — on the title screen's how-to-play panel, in the chain ribbon while playing,
// and again in the game-over recap, where the whole chain is laid out link by link.

import { BODY_FONT, DISPLAY_FONT, FIELD, PALETTE, ROUND_SECONDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './chain.js';

const W = FIELD.width;
const H = FIELD.height;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** One letter on a rune tile. `tone` is 'plain', 'gold' (a link letter) or 'ghost'. */
function tile(ctx, letter, x, y, size, tone) {
  const r = size * 0.18;
  const grad = ctx.createLinearGradient(x, y, x, y + size);
  if (tone === 'gold') {
    grad.addColorStop(0, '#ffd968');
    grad.addColorStop(1, PALETTE.goldDeep);
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#8a5f0e';
  } else if (tone === 'ghost') {
    ctx.fillStyle = 'rgba(46,39,96,0.35)';
    ctx.strokeStyle = 'rgba(87,73,156,0.5)';
  } else {
    grad.addColorStop(0, '#3a3179');
    grad.addColorStop(1, PALETTE.tile);
    ctx.fillStyle = grad;
    ctx.strokeStyle = PALETTE.tileEdge;
  }
  roundRect(ctx, x, y, size, size, r);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, size * 0.04);
  ctx.stroke();
  ctx.fillStyle = tone === 'gold' ? PALETTE.ink : tone === 'ghost' ? PALETTE.muted : PALETTE.text;
  ctx.font = `700 ${size * 0.58}px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter.toUpperCase(), x + size / 2, y + size / 2 + size * 0.03);
}

/** A word as a row of tiles, its last `goldLast` letters (or first `goldFirst`) in gold. */
function wordTiles(ctx, word, cx, y, size, { goldLast = 0, goldFirst = 0, gap = 5 } = {}) {
  const total = word.length * size + (word.length - 1) * gap;
  let x = cx - total / 2;
  for (let i = 0; i < word.length; i += 1) {
    const gold = i >= word.length - goldLast || i < goldFirst;
    tile(ctx, word[i], x, y, size, gold ? 'gold' : 'plain');
    x += size + gap;
  }
  return total;
}

function text(ctx, value, x, y, { size = 24, font = BODY_FONT, weight = 400, color = PALETTE.text, align = 'center' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

/** The backdrop: a deep-violet night with drifting dust motes and faint giant runes. */
function backdrop(ctx, fx) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, PALETTE.backdrop);
  grad.addColorStop(1, PALETTE.backdropDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 340px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Æ', 150, 560);
  ctx.fillText('ᚱ', 1160, 190);
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  for (const mote of fx.motes) {
    const y = (mote.y - fx.time * mote.speed + 720) % 720;
    ctx.globalAlpha = mote.alpha;
    ctx.beginPath();
    ctx.arc(mote.x, y, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, chain, fx, best) {
  text(ctx, 'C H A I N S P E L L', W / 2, 92, { size: 76, font: DISPLAY_FONT, weight: 700, color: PALETTE.gold });
  text(ctx, 'the word-chain duel against the clock', W / 2, 152, { size: 25, color: PALETTE.muted });
  // The chain, shown once so the idea lands before a word of rules: link letters gold.
  wordTiles(ctx, 'spell', W / 2 - 190, 196, 44, { goldLast: 2 });
  text(ctx, '➜', W / 2 - 28, 218, { size: 34, color: PALETTE.gold });
  wordTiles(ctx, 'llama', W / 2 + 190, 196, 44, { goldFirst: 2, goldLast: 2 });

  panel(ctx, 190, 286, 900, 268);
  text(ctx, 'HOW TO PLAY', W / 2, 322, { size: 26, weight: 700, color: PALETTE.gold });
  const rules = [
    ['1', 'A word is dealt. Type a word that OPENS with its last two letters.'],
    ['2', 'Longer words score more. Q · Z · X · J are golden, worth bonus points.'],
    ['3', 'Cast fast to grow your COMBO — up to ×4. Wrong words break it.'],
    ['4', '60 seconds; every cast buys time back. A burnt fuse breaks it too.'],
    ['', 'Dead links turn WILD — only the last letter is needed.'],
  ];
  rules.forEach(([n, line], i) => {
    const y = 366 + i * 36;
    if (n) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(244, y, 13, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, n, 244, y + 1, { size: 17, weight: 700, color: PALETTE.ink });
    }
    text(ctx, line, 274, y, { size: 20.5, align: 'left', color: PALETTE.text });
  });

  const pulse = 0.72 + 0.28 * Math.sin(fx.time * 3.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to play — just type, ENTER casts, ⌫ erases', W / 2, 606, { size: 26, weight: 700, color: PALETTE.text });
  ctx.restore();
  if (best > 0) text(ctx, `Best score so far: ${best}`, W / 2, 652, { size: 20, color: PALETTE.muted });
}

function drawHud(ctx, chain) {
  const s = chain.state;
  text(ctx, `SCORE ${s.score}`, 48, 44, { size: 27, weight: 700, align: 'left', color: PALETTE.text });
  // The clock: a bar that drains and reddens.
  const frac = Math.max(0, s.timeLeft / ROUND_SECONDS);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, 440, 30, 400, 22, 11);
  ctx.fill();
  ctx.fillStyle = frac > 0.35 ? PALETTE.good : frac > 0.18 ? PALETTE.gold : PALETTE.bad;
  if (frac > 0) {
    roundRect(ctx, 440, 30, 400 * frac, 22, 11);
    ctx.fill();
  }
  text(ctx, `${Math.ceil(s.timeLeft)}s`, W / 2, 70, { size: 19, weight: 700, color: PALETTE.muted });
  const mult = chain.multiplier();
  const hot = s.streak >= 3;
  text(ctx, `${hot ? '🔥 ' : ''}COMBO ×${mult.toFixed(2).replace(/\.?0+$/, '')}`, 1232, 44, {
    size: 27,
    weight: 700,
    align: 'right',
    color: hot ? PALETTE.ember : PALETTE.muted,
  });
  if (s.streak > 0) text(ctx, `${s.streak} casts in a row`, 1232, 72, { size: 17, align: 'right', color: PALETTE.muted });
}

/** The ribbon of recent words, oldest fading left, the newest word's link in gold. */
function drawRibbon(ctx, chain) {
  const words = chain.state.chain.slice(-4);
  const gap = 5;
  const arrow = 30;
  // A junction is a pair link, or a wild one when the next word opens with only the
  // last letter (its pair was a dead link): gold exactly the letters that linked.
  const junction = words.map((word, i) => {
    if (i === 0) return 0;
    return word.startsWith(words[i - 1].slice(-2)) ? 2 : 1;
  });
  // Shrink the tiles until the ribbon fits the field, however long the words run.
  let size = 34;
  const totalWidth = () =>
    words.reduce((sum, w) => sum + w.length * size + (w.length - 1) * gap, 0) + arrow * (words.length - 1);
  while (totalWidth() > W - 80 && size > 18) size -= 2;
  let x = W / 2 - totalWidth() / 2;
  words.forEach((word, i) => {
    ctx.save();
    ctx.globalAlpha = 0.45 + 0.55 * ((i + 1) / words.length);
    let tx = x;
    for (let j = 0; j < word.length; j += 1) {
      const opensLink = j < junction[i];
      const closesLink = i < words.length - 1 ? j >= word.length - junction[i + 1] : j >= word.length - 2;
      tile(ctx, word[j], tx, 108, size, opensLink || closesLink ? 'gold' : 'plain');
      tx += size + gap;
    }
    ctx.restore();
    x += word.length * size + (word.length - 1) * gap;
    if (i < words.length - 1) {
      text(ctx, '➜', x + arrow / 2, 108 + size / 2, { size: 22, color: PALETTE.gold });
      x += arrow;
    }
  });
}

function drawPlay(ctx, chain, fx) {
  const s = chain.state;
  drawHud(ctx, chain);
  drawRibbon(ctx, chain);

  const current = s.chain[s.chain.length - 1];
  text(ctx, 'the chain rests on', W / 2, 196, { size: 20, color: PALETTE.muted });
  wordTiles(ctx, current, W / 2, 216, 54, { goldLast: s.required.kind === 'pair' ? 2 : 1 });

  const need = s.required;
  if (need.kind === 'wild') {
    ctx.save();
    ctx.globalAlpha = 0.85 + 0.15 * Math.sin(fx.time * 5);
    text(ctx, '✦ WILD LINK ✦', W / 2, 316, { size: 27, weight: 700, color: PALETTE.violet });
    ctx.restore();
    text(ctx, 'no word opens with those letters — cast any word opening with', W / 2, 350, { size: 21, color: PALETTE.text });
  } else {
    text(ctx, 'cast a word opening with', W / 2, 332, { size: 23, color: PALETTE.text });
  }
  const shown = need.kind === 'wild' ? need.text : need.text;
  wordTiles(ctx, shown, W / 2 - (need.kind === 'wild' ? 0 : 0), 372, 62, { goldLast: shown.length });
  const openings = chain.openings();
  text(ctx, `${openings} word${openings === 1 ? '' : 's'} in the hoard open${need.kind === 'wild' ? ' with it' : ''} that way`, W / 2, 462, { size: 18, color: PALETTE.muted });

  // The fuse: a burning cord under the prompt.
  const fuseFrac = Math.max(0, s.fuse / s.fuseMax);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, 340, 492, 600, 10, 5);
  ctx.fill();
  ctx.fillStyle = fuseFrac > 0.4 ? PALETTE.gold : PALETTE.ember;
  if (fuseFrac > 0) {
    roundRect(ctx, 340, 492, 600 * fuseFrac, 10, 5);
    ctx.fill();
  }
  const sparkX = 340 + 600 * fuseFrac;
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.arc(sparkX, 497, 5 + Math.sin(fx.time * 18) * 1.6, 0, Math.PI * 2);
  ctx.fill();

  // The word being typed, as tiles on a casting line, with a blinking caret.
  const typed = s.typed;
  const tSize = 46;
  const tGap = 5;
  const total = typed.length * tSize + Math.max(0, typed.length - 1) * tGap;
  let tx = W / 2 - total / 2;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(340, 596);
  ctx.lineTo(940, 596);
  ctx.stroke();
  for (let i = 0; i < typed.length; i += 1) {
    const opens = i < need.text.length;
    tile(ctx, typed[i], tx, 528, tSize, opens && typed[i] === need.text[i] ? 'gold' : 'plain');
    tx += tSize + tGap;
  }
  if (typed.length === 0) {
    text(ctx, 'type your word…', W / 2, 551, { size: 23, color: PALETTE.muted });
  } else if (Math.floor(fx.time * 1.6) % 2 === 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(Math.min(tx + 4, 936), 532, 3, 38);
  }

  const hint = chain.hint();
  if (hint && typed.length === 0) text(ctx, `the hoard whispers: ${hint}`, W / 2, 630, { size: 19, color: PALETTE.violet });

  if (s.message) {
    ctx.save();
    if (s.messageKind === 'bad') ctx.translate(Math.sin(fx.time * 40) * fx.shake * 6, 0);
    text(ctx, s.message, W / 2, 668, { size: 22, weight: 700, color: s.messageKind === 'bad' ? PALETTE.bad : PALETTE.good });
    ctx.restore();
  }

  // Score floaters from the last casts.
  for (const floater of fx.floaters) {
    const age = fx.time - floater.at;
    if (age < 0 || age > 1.4) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age / 1.4;
    text(ctx, floater.text, floater.x, floater.y - age * 56, { size: 30, weight: 700, color: floater.color });
    ctx.restore();
  }
}

function drawOver(ctx, chain, fx, best) {
  const s = chain.state;
  text(ctx, 'THE CHAIN BREAKS', W / 2, 84, { size: 54, font: DISPLAY_FONT, weight: 700, color: PALETTE.gold });
  text(ctx, `final score`, W / 2, 140, { size: 20, color: PALETTE.muted });
  text(ctx, `${s.score}`, W / 2, 186, { size: 64, weight: 700, color: PALETTE.text });
  const stats = [
    `${s.casts} words cast`,
    `longest streak ×${(1 + s.bestStreak * 0.25).toFixed(2).replace(/\.?0+$/, '')} combo`,
    s.bestWord ? `best word ${s.bestWord.word.toUpperCase()} · ${s.bestWord.points}` : 'no words cast',
    `best score ${Math.max(best, s.score)}`,
  ];
  text(ctx, stats.join('      '), W / 2, 244, { size: 21, color: PALETTE.muted });

  panel(ctx, 140, 282, 1000, 300);
  text(ctx, 'YOUR CHAIN', W / 2, 318, { size: 22, weight: 700, color: PALETTE.gold });
  // Lay the whole chain out as running text, link letters gold, wrapping in the
  // panel. Every letter is measured, so wide capitals never crowd each other.
  const words = s.chain;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const fontSize = words.length > 12 ? 21 : 25;
  ctx.font = `700 ${fontSize}px ${DISPLAY_FONT}`;
  const letterW = (ch) => ctx.measureText(ch).width + fontSize * 0.06;
  const wordW = (word) => [...word.toUpperCase()].reduce((sum, ch) => sum + letterW(ch), 0);
  const arrowW = letterW('➜') + fontSize * 0.5;
  let x = 190;
  let y = 368;
  const maxX = 1090;
  words.forEach((word, wi) => {
    if (x + wordW(word) > maxX && wi > 0) {
      x = 190;
      y += fontSize * 1.9;
    }
    // The junction into this word: a pair link, or a wild one-letter link.
    const into = wi === 0 ? 0 : word.startsWith(words[wi - 1].slice(-2)) ? 2 : 1;
    const out = wi === words.length - 1 ? 2 : words[wi + 1].startsWith(word.slice(-2)) ? 2 : 1;
    for (let i = 0; i < word.length; i += 1) {
      const ch = word[i].toUpperCase();
      ctx.fillStyle = i < into || i >= word.length - out ? PALETTE.gold : PALETTE.text;
      ctx.fillText(ch, x, y);
      x += letterW(ch);
    }
    if (wi < words.length - 1) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('➜', x + fontSize * 0.25, y);
      x += arrowW;
    }
  });

  const pulse = 0.72 + 0.28 * Math.sin(fx.time * 3.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to cast a new chain', W / 2, 640, { size: 25, weight: 700 });
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    scale = Math.min(canvas.width / W, canvas.height / H);
    offsetX = (canvas.width - W * scale) / 2;
    offsetY = (canvas.height - H * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    draw(chain, fx, best) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.backdropDeep;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      backdrop(ctx, fx);
      const screen = chain.state.screen;
      if (screen === SCREEN_TITLE) drawTitle(ctx, chain, fx, best);
      else if (screen === SCREEN_PLAY) drawPlay(ctx, chain, fx);
      else if (screen === SCREEN_OVER) drawOver(ctx, chain, fx, best);
    },
  };
}
