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
