const showcase = document.querySelector('.project-showcase');
const desktop = matchMedia('(min-width: 961px)');

if (CSS.supports('selector(details::details-content)')) {
  showcase.addEventListener('click', event => {
    const summary = event.target.closest('.project-choice');
    if (desktop.matches && summary?.parentElement.open) event.preventDefault();
  });
}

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
