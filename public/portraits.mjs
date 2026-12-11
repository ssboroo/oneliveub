export function portrait(athlete, eager = false) {
  const frame = document.createElement('span');
  frame.className = 'athlete-portrait';

  function showInitials() {
    frame.textContent = athlete.name.split(' ').at(-1).slice(0, 2).toUpperCase();
    frame.setAttribute('role', 'img');
    frame.setAttribute('aria-label', athlete.name);
  }

  function showImage(src, onError) {
    const image = document.createElement('img');
    image.alt = athlete.name;
    image.loading = eager ? 'eager' : 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', onError, { once: true });
    frame.replaceChildren(image);
    image.src = src;
  }

  function showOriginal() {
    frame.classList.remove('athlete-portrait--tile');
    if (athlete.photo) showImage(athlete.photo, showInitials);
    else showInitials();
  }

  const tile = athlete.portraitTile;
  if (tile) {
    frame.classList.add('athlete-portrait--tile');
    frame.style.setProperty('--portrait-x', String(tile.col * -100) + '%');
    frame.style.setProperty('--portrait-y', String(tile.row * -100) + '%');
    showImage('/rainy/' + tile.file, showOriginal);
  } else {
    showOriginal();
  }
  return frame;
}
