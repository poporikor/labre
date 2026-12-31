const showcase = document.querySelector('.project-showcase');
const desktop = matchMedia('(min-width: 961px)');
let ready = false;

if (CSS.supports('selector(details::details-content)')) {
  showcase.addEventListener('click', event => {
    const summary = event.target.closest('.project-choice');
    if (desktop.matches && summary?.parentElement.open) event.preventDefault();
  });
}

showcase.addEventListener('toggle', event => {
  if (!ready || !event.target.open) return;
  if (document.documentElement.classList.contains('motion-paused')) return;
  const panel = event.target.querySelector('.project-panel');
  const summary = event.target.querySelector('.project-choice');
  if (!panel || !summary) return;
  if (desktop.matches) {
    const sRect = summary.getBoundingClientRect();
    const scRect = showcase.getBoundingClientRect();
    const targetEl = panel.querySelector('figure:not([hidden]) .project-frame, .project-empty') || panel.querySelector('.project-media');
    const tRect = targetEl ? targetEl.getBoundingClientRect() : panel.getBoundingClientRect();
    const pLeft = panel.getBoundingClientRect().left;
    const streakY = (sRect.top + sRect.height / 2) - scRect.top;
    const startX = sRect.right - pLeft;
    const endX = (tRect.width >= 20) ? Math.max(startX + 24, tRect.left - pLeft) : 0;
    panel.style.setProperty('--streak-y', `${streakY.toFixed(1)}px`);
    panel.style.setProperty('--streak-x', `${startX.toFixed(1)}px`);
    panel.style.setProperty('--streak-dist', `${(endX - startX).toFixed(1)}px`);
  }
  panel.classList.remove('is-pulsing');
  void panel.offsetWidth;
  panel.classList.add('is-pulsing');
  const clear = () => { panel.classList.remove('is-pulsing'); };
  panel.addEventListener('animationend', clear, { once: true });
  setTimeout(clear, 560);
}, true);

requestAnimationFrame(() => { ready = true; });

for (const gallery of showcase.querySelectorAll('.project-media')) {
  const figures = [...gallery.querySelectorAll('figure')];
  if (figures.length < 2) continue;

  const thumbnails = document.createElement('div');
  thumbnails.className = 'project-thumbnails';
  const buttons = figures.map((figure, index) => {
    const image = figure.querySelector('img');
    const button = document.createElement('button');
    const thumbnail = document.createElement('img');
    figure.id = `${gallery.closest('details').id}-preview-${index + 1}`;
    button.type = 'button';
    button.setAttribute('aria-controls', figure.id);
    thumbnail.src = image.getAttribute('src');
    thumbnail.alt = '';
    thumbnail.loading = 'lazy';
    button.append(thumbnail);
    button.addEventListener('click', () => select(index));
    return button;
  });

  function select(selected) {
    figures.forEach((figure, index) => {
      figure.hidden = index !== selected;
      buttons[index].setAttribute('aria-pressed', String(index === selected));
    });
  }

  function labelThumbnails() {
    figures.forEach((figure, index) => {
      buttons[index].setAttribute('aria-label', figure.querySelector('img').alt);
    });
  }

  select(0);
  labelThumbnails();
  window.addEventListener('labre-lang', labelThumbnails);
  thumbnails.append(...buttons);
  gallery.append(thumbnails);
}
