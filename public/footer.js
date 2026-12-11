const footer = document.querySelector('.shell > .footer');
if (footer) {
  const updateFooterHeight = () => {
    document.documentElement.style.setProperty('--footer-height', Math.ceil(footer.getBoundingClientRect().height) + 'px');
  };
  updateFooterHeight();
  if ('ResizeObserver' in window) {
    new ResizeObserver(updateFooterHeight).observe(footer);
  } else {
    window.addEventListener('resize', updateFooterHeight);
  }
}

const header = document.querySelector('.shell > .header');
const nav = header?.querySelector('.nav');
if (nav) {
  nav.id = 'primary-navigation';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'menu-toggle';
  toggle.setAttribute('aria-controls', nav.id);
  toggle.innerHTML = '<span aria-hidden="true"></span>';

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  setOpen(false);
  nav.before(toggle);
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') === 'false'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || nav.contains(event.target)) setOpen(false);
  });
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) setOpen(false);
  });
  window.matchMedia('(max-width: 720px)').addEventListener('change', () => setOpen(false));
  window.addEventListener('pageshow', () => setOpen(false));
}
