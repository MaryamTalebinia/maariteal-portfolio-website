const rotationLabels = ({"fr": ["Mettre en pause", "Relancer le défilement"], "de": ["Rotation pausieren", "Rotation starten"], "fa": ["توقف نمایش خودکار","ادامهٔ نمایش خودکار"], "ar": ["إيقاف التبديل مؤقتًا", "تشغيل التبديل"]})[document.documentElement.lang] || ["Pause rotation", "Play rotation"];
const cards = [...document.querySelectorAll('.home-covers .card')];
const control = document.querySelector('#rotation-toggle');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const connection = navigator.connection;
const constrained = connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '');
let playing = !motion.matches && !constrained;
let started = false;
let timer;

const states = cards.map(card => ({ card, visible: false, pending: false, rotation: null }));
const active = state => playing && state.visible && !document.hidden;

async function prepareCard(state) {
  const { card } = state;
  // The visible photograph always gets the connection before optional covers.
  await Promise.all(states.filter(item => item.visible).map(item =>
    item.card.querySelector('img').decode().catch(() => {})
  ));
  if (!active(state)) return null;
  const response = await fetch(card.href, { priority: 'low' });
  if (!response.ok) throw new Error('Project index unavailable');
  const index = document.createElement('template');
  index.innerHTML = await response.text();
  const projects = [...index.content.querySelectorAll('.project-grid .card')].map(project => {
    const photo = project.querySelector('img');
    return {
      name: project.querySelector('h2').textContent.trim(),
      src: new URL(photo.getAttribute('src'), response.url).href,
      srcset: photo.srcset ? photo.srcset.split(',').map(candidate => {
        const [url, ...descriptor] = candidate.trim().split(/\s+/);
        return [new URL(url, response.url).href, ...descriptor].join(' ');
      }).join(', ') : '',
      alt: photo.alt,
      width: photo.width || Number(photo.getAttribute('width')),
      height: photo.height || Number(photo.getAttribute('height'))
    };
  });
  if (projects.length < 2) throw new Error('No alternate covers');
  const frame = card.querySelector('.photo');
  const label = card.querySelector('.image-label');
  let position = projects.findIndex(project => project.name === label.textContent.trim());
  let next;
  let loading = false;

  async function preload() {
    if (next || loading || !active(state)) return;
    loading = true;
    try {
      for (let attempt = 0; attempt < projects.length && active(state); attempt++) {
        position = (position + 1) % projects.length;
        const project = projects[position];
        const image = new Image(project.width, project.height);
        image.alt = project.alt;
        image.decoding = 'async';
        image.fetchPriority = 'low';
        image.sizes = frame.querySelector('img').sizes;
        image.srcset = project.srcset;
        image.src = project.src;
        try {
          await image.decode();
          next = { image, project };
          return;
        } catch {
          // Skip a missing cover and keep the current photograph visible.
        }
      }
    } finally {
      loading = false;
    }
  }

  return {
    preload,
    rotate() {
      if (!next || !active(state)) return;
      const { image, project } = next;
      next = undefined;
      const previous = frame.querySelector('img');
      frame.replaceChildren(image);
      label.textContent = project.name;
      if (!motion.matches && previous.animate) {
        previous.classList.add('outgoing-cover');
        previous.setAttribute('aria-hidden', 'true');
        frame.append(previous);
        const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
        fade.onfinish = () => previous.remove();
      }
      void preload();
    }
  };
}

async function prepare(state) {
  if (!active(state) || state.pending) return;
  if (state.rotation) {
    void state.rotation.preload();
    return;
  }
  state.pending = true;
  try {
    state.rotation = await prepareCard(state);
    if (state.rotation) void state.rotation.preload();
  } catch {
    // Navigation and the original covers remain usable if rotation is unavailable.
  } finally {
    state.pending = false;
  }
}

function refresh() {
  clearInterval(timer);
  control.textContent = playing ? rotationLabels[0] : rotationLabels[1];
  if (!started || !playing || document.hidden) return;
  states.forEach(state => { void prepare(state); });
  if (states.some(state => state.visible)) {
    timer = setInterval(() => states.forEach(state => state.rotation?.rotate()), 5000);
  }
}

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    states.find(state => state.card === entry.target).visible = entry.isIntersecting;
  });
  refresh();
}, { threshold: 0.1 });
states.forEach(state => observer.observe(state.card));
control.addEventListener('click', () => { playing = !playing; refresh(); });
document.addEventListener('visibilitychange', refresh);
motion.addEventListener('change', () => { playing = !motion.matches && !constrained; refresh(); });

// This deferred script runs after the HTML is parsed. Visible photographs are
// awaited in prepareCard; unrelated page requests do not delay the controls.
started = true;
control.hidden = false;
refresh();
