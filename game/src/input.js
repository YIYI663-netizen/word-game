// Keyboard and pointer input. The player types a word letter by letter, casts it with
// Enter and rubs letters out with Backspace; on the title and game-over screens Enter
// (or a click or tap anywhere) is the confirm that starts a run. The input layer only
// reports what happened — the chain decides what it means.

export const ACTION_TYPE = 'type';
export const ACTION_ERASE = 'erase';
export const ACTION_CAST = 'cast';
export const ACTION_CONFIRM = 'confirm';

export function createInput(target, handler) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      handler(ACTION_CAST);
      handler(ACTION_CONFIRM);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      handler(ACTION_ERASE);
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      handler(ACTION_TYPE, event.key.toLowerCase());
    }
  });
  target.addEventListener('pointerdown', () => handler(ACTION_CONFIRM));
}
