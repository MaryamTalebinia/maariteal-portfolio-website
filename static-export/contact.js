const button = document.querySelector('.copy-email');
const address = document.querySelector('main a[href^="mailto:"]');
const status = document.querySelector('.copy-status');
if (navigator.clipboard?.writeText) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
      status.textContent = 'Email address copied.';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(address);
      status.textContent = 'Address selected. Use your device’s Copy command.';
    }
  });
}
