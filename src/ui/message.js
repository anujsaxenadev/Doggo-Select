import { CONFIG } from '../config.js';

export function createMessage(element, { durationMs = CONFIG.messageDurationMs } = {}) {
  let timerId = null;

  function clearTimer() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function hide() {
    clearTimer();
    element.hidden = true;
    element.textContent = '';
    element.classList.remove('message--success', 'message--error');
  }

  function show(type, text) {
    clearTimer();
    element.classList.remove('message--success', 'message--error');
    element.classList.add(type === 'success' ? 'message--success' : 'message--error');
    element.textContent = text;
    element.hidden = false;

    if (durationMs > 0) {
      timerId = setTimeout(hide, durationMs);
    }
  }

  function destroy() {
    clearTimer();
  }

  return { show, hide, destroy };
}
