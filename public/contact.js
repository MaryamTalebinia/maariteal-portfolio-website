const copyLabels = ({"fr": ["Adresse e-mail copiée.", "Adresse sélectionnée. Utilisez la commande Copier."], "de": ["E-Mail-Adresse kopiert.", "Adresse ausgewählt. Verwenden Sie den Kopierbefehl."], "ar": ["تم نسخ عنوان البريد الإلكتروني.", "تم تحديد العنوان. استخدم أمر النسخ."]})[document.documentElement.lang] || ["Email address copied.", "Address selected. Use your device’s Copy command."];
const button = document.querySelector('.copy-email');
const address = document.querySelector('main a[href^="mailto:"]');
const status = document.querySelector('.copy-status');
if (navigator.clipboard?.writeText) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
      status.textContent = copyLabels[0];
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(address);
      status.textContent = copyLabels[1];
    }
  });
}
