const cards = [...document.querySelectorAll('.home-covers .card')];
const control = document.querySelector('#rotation-toggle');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !motion.matches;
let timer;

async function prepareCard(card) {
  const response = await fetch(card.href);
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
  const frame = card.querySelector('.photo');
  const label = card.querySelector('.image-label');
  let position = projects.findIndex(project => project.name === label.textContent.trim());
  let next;

  async function preload() {
    for (let attempt = 0; attempt < projects.length; attempt++) {
      position = (position + 1) % projects.length;
      const project = projects[position];
      const image = new Image(project.width, project.height);
      image.alt = project.alt;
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
  }

  if (projects.length < 2) throw new Error('No alternate covers');
  await preload();
  if (!next) throw new Error('No available covers');
  return () => {
    if (!next) return;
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
  };
}

Promise.allSettled(cards.map(prepareCard)).then(results => {
  const rotations = results.filter(result => result.status === 'fulfilled').map(result => result.value);
  if (!rotations.length) return;
  control.hidden = false;
  function refresh() {
    clearInterval(timer);
    control.textContent = playing ? 'Pause rotation' : 'Play rotation';
    if (playing && !document.hidden) {
      timer = setInterval(() => rotations.forEach(rotate => rotate()), 5000);
    }
  }
  control.addEventListener('click', () => { playing = !playing; refresh(); });
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', () => { playing = !motion.matches; refresh(); });
  refresh();
});
