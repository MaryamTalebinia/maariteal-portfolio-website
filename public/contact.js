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

// Prepare a private email draft. The static site never receives the form data.
(() => {
  const labels = {
    en: ['Start a project','Name','Email','Project type','Brand identity','Packaging','Art direction','AI imagery','Other','Project description','Timeline (optional)','Open email draft','Copy brief','Send the draft in your email app, or copy your brief and email it to info@maariteal.com.','Brief copied.','Copy the selected text below.','Choose a project type','Your draft is ready. Send it in your email app. If nothing opened, use the copy option.'],
    fr: ['Parler de votre projet','Nom','E-mail','Type de projet','Identité visuelle','Packaging','Direction artistique','Imagerie IA','Autre','Description du projet','Calendrier (facultatif)','Ouvrir le brouillon','Copier le brief','Envoyez le brouillon depuis votre messagerie ou copiez le brief et envoyez-le à info@maariteal.com.','Brief copié.','Copiez le texte sélectionné ci-dessous.','Choisir un type de projet','Votre brouillon est prêt. Envoyez-le depuis votre messagerie. Si rien ne s’ouvre, copiez le brief.'],
    de: ['Projekt anfragen','Name','E-Mail','Projektart','Markenidentität','Verpackungsdesign','Art Direction','KI-Bilder','Sonstiges','Projektbeschreibung','Zeitrahmen (optional)','E-Mail-Entwurf öffnen','Briefing kopieren','Senden Sie den Entwurf in Ihrem E-Mail-Programm oder kopieren Sie das Briefing und schicken Sie es an info@maariteal.com.','Briefing kopiert.','Kopieren Sie den unten markierten Text.','Projektart auswählen','Der Entwurf ist fertig. Senden Sie ihn in Ihrem E-Mail-Programm. Falls sich nichts öffnet, kopieren Sie das Briefing.'],
    ar: ['ابدأ مشروعًا','الاسم','البريد الإلكتروني','نوع المشروع','هوية بصرية','تصميم التغليف','إخراج فني','صور بالذكاء الاصطناعي','أخرى','وصف المشروع','الجدول الزمني (اختياري)','فتح مسودة البريد','نسخ الموجز','أرسل المسودة من تطبيق البريد، أو انسخ الموجز وأرسله إلى info@maariteal.com','تم نسخ الموجز.','انسخ النص المحدد أدناه.','اختر نوع المشروع','المسودة جاهزة. أرسلها من تطبيق البريد. إذا لم يفتح التطبيق، انسخ الموجز.']
  };
  const t = labels[document.documentElement.lang] || labels.en;
  const panel = document.createElement('details');
  panel.className = 'project-brief';
  panel.id = 'start-a-project';
  const budgetLabel = ({en:'Budget range (optional)',fr:'Budget indicatif (facultatif)',de:'Budgetrahmen (optional)',ar:'الميزانية التقريبية (اختياري)'})[document.documentElement.lang] || 'Budget range (optional)';
  panel.innerHTML = `<summary>${t[0]}</summary><form autocomplete="on">
    <label>${t[1]}<input dir="auto" autocomplete="name" required maxlength="80" pattern=".*\\S.*"></label>
    <label>${t[2]}<input type="email" autocomplete="email" dir="ltr" required maxlength="160"></label>
    <label>${t[3]}<select required><option value="">${t[16]}</option>${t.slice(4,9).map(v=>'<option>'+v+'</option>').join('')}</select></label>
    <label>${t[9]}<textarea dir="auto" required rows="4" maxlength="800"></textarea></label>
    <label>${t[10]}<input dir="auto" maxlength="90"></label>
    <label>${budgetLabel}<input dir="auto" maxlength="80"></label>
    <p>${t[13]}</p><div><button type="submit">${t[11]}</button><button type="button">${t[12]}</button></div>
    <span role="status"></span><textarea readonly hidden rows="7" aria-label="${t[9]}"></textarea></form>`;
  const form = panel.querySelector('form');
  const fields = [...form.querySelectorAll('input,select,textarea:not([readonly])')];
  const output = form.querySelector('[role=status]');
  const manual = form.querySelector('[readonly]');
  const brief = () => fields.map((f,i)=>f.value.trim() ? [t[1],t[2],t[3],t[9],t[10],budgetLabel][i]+': '+f.value.trim() : '').filter(Boolean).join('\n\n');
  form.addEventListener('input',()=>{manual.hidden=true;output.textContent='';fields[3].setCustomValidity('')});
  async function copyBrief() {
    try { await navigator.clipboard.writeText(brief()); output.textContent=t[14]; }
    catch { manual.value=brief(); manual.hidden=false; manual.focus(); manual.select(); output.textContent=t[15]; }
  }
  function valid() {
    fields[3].setCustomValidity(fields[3].value.trim() ? '' : t[9]);
    return form.reportValidity();
  }
  form.querySelector('[type=button]').addEventListener('click',()=>{if(valid()) copyBrief()});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if (!valid()) return;
    const url='mailto:info@maariteal.com?subject='+encodeURIComponent(t[0]+' — '+fields[2].value)+'&body='+encodeURIComponent(brief());
    output.textContent=t[17];
    if(url.length>1900){manual.hidden=false;manual.value=brief();manual.focus();manual.select();output.textContent=t[15];return}
    const link=document.createElement('a');
    link.href=url;
    link.click();
    document.dispatchEvent(new Event('project-draft-open'));
  });
  document.querySelector('main h1').after(panel);
  function openRequestedBrief() {
    if (location.hash === '#start-a-project') { panel.open = true; panel.scrollIntoView({block:'start'}); }
  }
  openRequestedBrief();
  window.addEventListener('hashchange', openRequestedBrief);
})();
