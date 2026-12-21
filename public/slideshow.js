const album = document.querySelector('[data-slideshow]');
if (album) {
  const sources = Array.from(album.querySelectorAll('.gallery-photo'));
  const viewer = document.querySelector('#image-viewer');
  const stage = document.createElement('section');
  stage.className = 'slide-stage';
  stage.setAttribute('aria-label', 'Project images');
  stage.setAttribute('aria-roledescription', 'carousel');

  const controls = document.createElement('div');
  controls.className = 'slide-controls';
  controls.innerHTML = '<button type="button" class="step" aria-label="Previous image">‹</button><output aria-live="polite"></output><button type="button" class="step" aria-label="Next image">›</button><button type="button" class="expand-slide">Full size</button>';
  const [previous, next, expand] = controls.querySelectorAll('button');
  const labels = {
    fa: ['قبلی','بعدی','اندازهٔ اصلی','تصاویر پروژه','انتخاب تصویر','تصویر'],
    ar: ['السابق','التالي','الحجم الكامل','صور المشروع','اختيار صورة','صورة'],
    fr: ['Précédente','Suivante','Plein format','Images du projet','Choisir une image','Image'],
    de: ['Zurück','Weiter','Vollbild','Projektbilder','Bild auswählen','Bild']
  }[document.documentElement.lang] || ['Previous image','Next image','Full size','Project images','Choose an image','Show image'];
  previous.setAttribute('aria-label', labels[0]);
  next.setAttribute('aria-label', labels[1]);
  expand.textContent = labels[2];
  stage.setAttribute('aria-label', labels[3]);
  const status = controls.querySelector('output');
  const strip = document.createElement('div');
  strip.className = 'slide-thumbs';
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', labels[4]);
  const bar = document.createElement('div');
  bar.className = 'slide-bar';
  bar.append(strip, controls);
  album.after(stage, bar);
  album.hidden = true;

  let current = 0;
  let suppressClickUntil = 0;
  let selection = 0;
  const wrap = index => (index + sources.length) % sources.length;
  const slides = [];
  const thumbs = [];
  sources.forEach((source, index) => {
    const photo = source.querySelector('img');
    const slide = document.createElement('button');
    slide.type = 'button';
    slide.className = 'slide-image';
    const image = new Image(photo.width, photo.height);
    image.alt = photo.alt;
    for (const key of ['pinUrl', 'pinMedia', 'pinDescription']) {
      if (photo.dataset[key]) image.dataset[key] = photo.dataset[key];
      else delete image.dataset[key];
    }
    image.decoding = "async";
    image.draggable = false;
    slide.append(image);
    stage.append(slide);
    slides.push(slide);
    slide.addEventListener('click', event => {
      if (event.detail && performance.now() < suppressClickUntil) return;
      void select(index === current ? current + 1 : index, 'stage');
    });

    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.setAttribute('aria-label', labels[5] + ' ' + (index + 1) + ': ' + photo.alt);
    const thumbnail = new Image();
    thumbnail.loading = 'lazy';
    thumbnail.src = photo.dataset.thumb || photo.src;
    thumbnail.alt = '';
    thumb.append(thumbnail);
    strip.append(thumb);
    thumbs.push(thumb);
    thumb.addEventListener('click', () => select(index));
  });

  function loadSlide(index, priority = 'low') {
    const image = slides[index].firstElementChild;
    const original = sources[index].querySelector('img');
    // Neighbours use the same viewing resolution as the centre image, so moving
    // a preview into the centre does not start a second, larger download.
    image.fetchPriority = priority;
    image.sizes = original.sizes;
    if (!image.hasAttribute('src')) {
      image.srcset = original.srcset;
      image.src = original.src;
    }
    return image;
  }

  function render(index) {
    current = index;
    slides.forEach((slide, i) => {
      const slot = i === current ? 'current' : i === wrap(current - 1) ? 'previous' : i === wrap(current + 1) ? 'next' : 'off';
      slide.dataset.slot = slot;
      slide.inert = slot === 'off';
      slide.tabIndex = slot === 'current' ? 0 : -1;
      const image = slide.firstElementChild;
      const action = slot === 'previous' ? labels[0] : labels[1];
      slide.setAttribute('aria-label', slot === 'current' ? image.alt + '. ' + labels[1] : action + ': ' + image.alt);
      thumbs[i].setAttribute('aria-pressed', String(i === current));
    });
    status.textContent = (current + 1) + ' / ' + slides.length;
    const thumb = thumbs[current].getBoundingClientRect();
    const bounds = strip.getBoundingClientRect();
    if (thumb.left < bounds.left || thumb.right > bounds.right) {
      strip.scrollLeft += thumb.left - bounds.left - (bounds.width - thumb.width) / 2;
    }
    const neighbours = new Set([wrap(current - 1), wrap(current + 1)]);
    neighbours.delete(current);
    neighbours.forEach(i => loadSlide(i));
  }

  async function select(index, focus) {
    const target = wrap(index);
    const request = ++selection;
    const image = loadSlide(target, 'high');
    stage.setAttribute('aria-busy', 'true');
    try {
      // Keep the existing photograph visible until its replacement is decoded.
      await image.decode();
      if (request !== selection) return;
      render(target);
      if (focus === 'stage') slides[current].focus({preventScroll: true});
      else if (focus === 'strip') thumbs[current].focus({preventScroll: true});
    } catch {
      // A failed request leaves the previous slide and controls usable.
    } finally {
      if (request === selection) stage.setAttribute('aria-busy', 'false');
    }
  }

  function keyStep(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const focus = stage.contains(event.target) ? 'stage' : strip.contains(event.target) ? 'strip' : null;
    void select(current + (event.key === 'ArrowRight' ? 1 : -1), focus);
  }
  stage.addEventListener('keydown', keyStep);
  bar.addEventListener('keydown', keyStep);
  previous.addEventListener('click', () => select(current - 1));
  next.addEventListener('click', () => select(current + 1));
  expand.addEventListener('click', () => sources[current].click());
  viewer.addEventListener('close', () => {
    const i = sources.findIndex(source => source.href === viewer.querySelector('img').src);
    if (i >= 0) select(i);
    expand.focus({preventScroll:true});
  });

  let start;
  stage.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) start = {id:event.pointerId, x:event.clientX, y:event.clientY};
  });
  stage.addEventListener('pointercancel', () => { start = null; });
  stage.addEventListener('pointerup', event => {
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) < 32 || Math.abs(dx) <= Math.abs(dy)) return;
    suppressClickUntil = performance.now() + 450;
    select(current + (dx < 0 ? 1 : -1));
  });
  const first = sources.findIndex(source => source.dataset.initialPhoto === 'true');
  current = Math.max(0, first);
  loadSlide(current, 'high');
  render(current);
}
