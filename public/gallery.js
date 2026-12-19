const photos = Array.from(document.querySelectorAll('.gallery-photo'));
const viewer = document.querySelector('#image-viewer');
if (viewer && photos.length) {
  const full = viewer.querySelector('img');
  const counter = viewer.querySelector('output');
  const previous = viewer.querySelector('[data-previous]');
  const next = viewer.querySelector('[data-next]');
  let current = 0;
  let opener;
  function show(index) {
    current = (index + photos.length) % photos.length;
    const link = photos[current];
    full.src = link.href;
    const thumbnail = link.querySelector('img');
    full.alt = thumbnail.alt;
    for (const key of ['pinUrl', 'pinMedia', 'pinDescription']) {
      if (thumbnail.dataset[key]) full.dataset[key] = thumbnail.dataset[key];
      else delete full.dataset[key];
    }
    const aspectRatio = Number(thumbnail.getAttribute('width')) / Number(thumbnail.getAttribute('height'));
    if (Number.isFinite(aspectRatio) && aspectRatio > 0) {
      viewer.style.setProperty('--photo-ratio', String(aspectRatio));
    }
    counter.textContent = (current + 1) + ' / ' + photos.length;
  }
  photos.forEach((link, index) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
    event.preventDefault();
    opener = link;
    show(index);
    viewer.showModal();
    document.documentElement.classList.add('viewing-image');
  }));
  previous.hidden = next.hidden = photos.length < 2;
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    document.documentElement.classList.remove('viewing-image');
    if (opener) opener.focus({preventScroll: true});
  });
}

// Deep-link a saved image without changing the order of the portfolio.
if (!location.hash) {
  const params = new URLSearchParams(location.search);
  const pin = params.get('utm_source') === 'pinterest' && params.get('utm_content');
  const requested = params.get('image') || pin;
  if (requested) {
    const target = photos.find(photo => {
      const url = photo.querySelector('img')?.dataset.pinUrl;
      return url && new URL(url, document.baseURI).searchParams.get('utm_content') === requested;
    });
    if (target) {
      target.dataset.initialPhoto = 'true';
      if (!target.closest('[data-slideshow]')) {
        requestAnimationFrame(() => target.scrollIntoView({block: 'center', behavior: 'instant'}));
      }
    }
  }
}
