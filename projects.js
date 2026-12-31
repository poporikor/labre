const showcase = document.querySelector('.project-showcase');
const bpLeader = showcase?.querySelector('.bp-leader');
const supportsDetailsContent = CSS.supports('selector(details::details-content)');
const desktop = matchMedia('(min-width: 961px)');
let ready = false;

if (supportsDetailsContent) {
  showcase.addEventListener('click', event => {
    const summary = event.target.closest('.project-choice');
    if (summary?.parentElement.open) event.preventDefault();
  });
}

showcase.addEventListener('toggle', event => {
  if (!ready || !event.target.open) return;
  if (document.documentElement.classList.contains('motion-paused')) return;
  const panel = event.target.querySelector('.project-panel');
  const summary = event.target.querySelector('.project-choice');
  if (!panel || !summary) return;
  if (supportsDetailsContent) {
    const sRect = summary.getBoundingClientRect();
    const pRect = panel.getBoundingClientRect();
    const streakX = (sRect.left + sRect.width / 2) - pRect.left;
    const clampedX = Math.max(12, Math.min(pRect.width - 12, streakX));
    panel.style.setProperty('--streak-x', `${clampedX.toFixed(1)}px`);
  }
  panel.classList.remove('is-pulsing');
  void panel.offsetWidth;
  panel.classList.add('is-pulsing');
  const clear = () => { panel.classList.remove('is-pulsing'); };
  panel.addEventListener('animationend', clear, { once: true });
  setTimeout(clear, 560);
}, true);

requestAnimationFrame(() => { ready = true; });

function syncCalloutLabels() {
  const dict = (window.LABRE_T && window.LABRE_T[window.__labreLang || 'ko']) || {};
  const listLabel = dict.bp_callouts_label || '화면 주석';
  const pinPrefix = dict.bp_pin_prefix || '주석';
  for (const list of showcase.querySelectorAll('.bp-calls')) {
    list.setAttribute('aria-label', listLabel);
  }
  for (const sheet of showcase.querySelectorAll('.bp-sheet')) {
    const calls = {};
    for (const btn of sheet.querySelectorAll('.bp-call[data-call]')) {
      const id = btn.dataset.call;
      const text = btn.querySelector('[data-i18n]')?.textContent?.trim() || '';
      calls[id] = text;
    }
    for (const pin of sheet.querySelectorAll('.bp-pin[data-call]')) {
      const id = pin.dataset.call;
      const label = calls[id] ? `${pinPrefix} ${id}: ${calls[id]}` : `${pinPrefix} ${id}`;
      pin.setAttribute('aria-label', label);
    }
  }
}

function setActiveCall(sheet, id) {
  if (!sheet) return;
  const active = id ? String(id) : '';
  for (const el of sheet.querySelectorAll('.bp-pin, .bp-call')) {
    el.classList.toggle('is-active', !!active && el.dataset.call === active);
  }
}

for (const sheet of showcase.querySelectorAll('.bp-sheet')) {
  let lockedCall = '';
  const items = sheet.querySelectorAll('.bp-pin[data-call], .bp-call[data-call]');
  for (const el of items) {
    const id = el.dataset.call;
    el.addEventListener('pointerenter', () => setActiveCall(sheet, id));
    el.addEventListener('pointerleave', () => setActiveCall(sheet, lockedCall));
    el.addEventListener('focus', () => setActiveCall(sheet, id));
    el.addEventListener('blur', () => setActiveCall(sheet, lockedCall));
    el.addEventListener('click', () => {
      lockedCall = lockedCall === id ? '' : id;
      setActiveCall(sheet, lockedCall);
    });
  }
}

syncCalloutLabels();
window.addEventListener('labre-lang', syncCalloutLabels);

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
    thumbnail.src = image.dataset.thumb || image.getAttribute('src');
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
    setActiveCall(gallery.closest('.bp-sheet'), '');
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

/* keep subtle horizontal leader line synced with desktop/mobile rail state */
if (bpLeader && window.MutationObserver) {
  const projDot = document.querySelector('.node-dot.section-dot[data-section="projects"]');
  if (projDot) {
    const syncLeader = () => bpLeader.classList.toggle('is-lit', projDot.classList.contains('lit'));
    syncLeader();
    new MutationObserver(syncLeader).observe(projDot, { attributes: true, attributeFilter: ['class'] });
  }
}
