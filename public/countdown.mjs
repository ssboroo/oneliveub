const offset = 8 * 3600000;
const day = 86400000;
const names = ['Өдөр', 'Цаг', 'Минут', 'Секунд'];

export function countdownValue(starts, now = Date.now()) {
  if (typeof starts !== 'string') return null;
  const exact = starts.length === 16;
  if (!exact && starts.length !== 10) return null;
  const deadline = Date.parse(starts + (exact ? ':00' : 'T00:00:00') + '+08:00');
  if (!Number.isFinite(deadline)) return null;
  if (!exact) {
    return { exact, values: [Math.floor((deadline + offset) / day) - Math.floor((now + offset) / day)] };
  }
  const seconds = Math.ceil((deadline - now) / 1000);
  if (seconds <= 0) return { exact, values: [] };
  return { exact, values: [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60] };
}

export function createCountdown(starts) {
  if (!countdownValue(starts)) return null;
  const timer = document.createElement('div');
  timer.className = 'sports-countdown';
  timer.dataset.sportsStart = starts;
  timer.setAttribute('role', 'timer');
  timer.setAttribute('aria-label', 'Үлдсэн хугацаа');
  return timer;
}

export function updateCountdowns(root, now = Date.now()) {
  for (const timer of root.querySelectorAll('[data-sports-start]')) {
    const current = countdownValue(timer.dataset.sportsStart, now);
    if (!current) continue;
    const values = current.values;
    const waiting = current.exact ? (values.length ? '' : 'Товлосон цаг болсон') :
      values[0] > 0 ? '' : values[0] === 0 ? 'Товлосон өдөр өнөөдөр' : 'Товлосон өдөр эхэлсэн';
    const mode = waiting ? 'text' : current.exact ? 'exact' : 'date';
    if (timer.dataset.mode !== mode) {
      timer.dataset.mode = mode;
      timer.replaceChildren();
      if (waiting) {
        const label = document.createElement('span');
        label.className = 'countdown-message';
        timer.append(label);
      } else {
        for (let index = 0; index < values.length; index++) {
          const tile = document.createElement('span');
          tile.className = 'countdown-unit';
          const digits = document.createElement('strong');
          const label = document.createElement('small');
          label.textContent = names[index];
          tile.append(digits, label);
          timer.append(tile);
        }
      }
    }
    if (waiting) {
      if (timer.firstChild.textContent !== waiting) timer.firstChild.textContent = waiting;
    } else {
      values.forEach((value, index) => {
        const digits = timer.children[index].firstChild;
        const text = String(value).padStart(2, '0');
        if (digits.textContent !== text) digits.textContent = text;
      });
    }
  }
}
