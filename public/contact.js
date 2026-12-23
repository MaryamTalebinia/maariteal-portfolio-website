const copyLabels = ({"fr": ["Adresse e-mail copiée.", "Adresse sélectionnée. Utilisez la commande Copier."], "de": ["E-Mail-Adresse kopiert.", "Adresse ausgewählt. Verwenden Sie den Kopierbefehl."], "fa": ["نشانی ایمیل کپی شد.","نشانی انتخاب شد. آن را کپی کنید."], "ar": ["تم نسخ عنوان البريد الإلكتروني.", "تم تحديد العنوان. استخدم أمر النسخ."]})[document.documentElement.lang] || ["Email address copied.", "Address selected. Use your device’s Copy command."];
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

(() => {
  const endpoint='https://maariteal-inbox.mariamtalebinia.workers.dev/contact';
  const labels={
    en:['Start a project','Name','Email','Brand or company','Website or Instagram','Project type','Choose a project type','Brand Identity','Packaging Design','Art Direction','AI Campaign & Imagery','Other','Tell me about your project','Estimated budget','Timeline','optional','Send brief','Sending…','Thank you. I’ve received your brief and will usually reply within two business days.','I couldn’t confirm delivery. Please try again or email info@maariteal.com.','Privacy'],
    fr:['Démarrer un projet','Nom','E-mail','Marque ou entreprise','Site web ou Instagram','Type de projet','Choisissez un type de projet','Identité visuelle','Design de packaging','Direction artistique','Campagne et visuels IA','Autre','Parlez-moi de votre projet','Budget estimé','Calendrier','facultatif','Envoyer','Envoi…','Merci, j’ai bien reçu votre demande. Je réponds généralement sous deux jours ouvrés.','Envoi non confirmé. Réessayez ou écrivez à info@maariteal.com.','Confidentialité'],
    de:['Projekt anfragen','Name','E-Mail','Marke oder Unternehmen','Website oder Instagram','Projektart','Projektart auswählen','Markenidentität','Verpackungsdesign','Art Direction','KI-Kampagne und Bildwelten','Sonstiges','Erzählen Sie mir von Ihrem Projekt','Geschätztes Budget','Zeitrahmen','optional','Anfrage senden','Wird gesendet…','Danke, Ihre Anfrage ist angekommen. Ich antworte in der Regel innerhalb von zwei Werktagen.','Versand unbestätigt. Bitte erneut versuchen oder an info@maariteal.com schreiben.','Datenschutz'],
    fa:['شروع پروژه','نام','ایمیل','برند یا شرکت','وب‌سایت یا اینستاگرام','نوع پروژه','نوع پروژه را انتخاب کنید','هویت بصری','طراحی بسته‌بندی','کارگردانی هنری','کمپین و تصویرسازی با هوش مصنوعی','سایر','دربارهٔ پروژه‌تان بنویسید','بودجهٔ تقریبی','زمان‌بندی','اختیاری','ارسال درخواست','در حال ارسال…','ممنون، درخواستتان را دریافت کردم. معمولاً تا دو روز کاری پاسخ می‌دهم.','ارسال تأیید نشد. دوباره تلاش کنید یا به info@maariteal.com ایمیل بزنید.','حریم خصوصی'],
    ar:['ابدأ مشروعًا','الاسم','البريد الإلكتروني','العلامة التجارية أو الشركة','الموقع الإلكتروني أو إنستغرام','نوع المشروع','اختر نوع المشروع','هوية بصرية','تصميم التغليف','إخراج فني','حملات وصور بالذكاء الاصطناعي','أخرى','أخبرني عن مشروعك','الميزانية التقديرية','الجدول الزمني','اختياري','إرسال الطلب','جارٍ الإرسال…','شكرًا، وصلني طلبك. أردّ عادةً خلال يومَي عمل.','لم يتأكد الإرسال. حاول مجددًا أو راسل info@maariteal.com.','الخصوصية']
  };
  const t=labels[document.documentElement.lang]||labels.en;
  const sourceCopy=({
    en:['How did you hear about me?','Recommendation','AI search','Other','Please shorten your project description by this many characters'],
    fa:['چطور با من آشنا شدید؟','معرفی دوستان یا همکاران','جست‌وجو با هوش مصنوعی','سایر','لطفاً به این تعداد نویسه از توضیحات پروژه کم کنید'],
    ar:['كيف سمعت عني؟','توصية','البحث بالذكاء الاصطناعي','أخرى','يرجى تقصير وصف المشروع بهذا العدد من الأحرف'],
    fr:['Comment avez-vous entendu parler de moi ?','Recommandation','Recherche par IA','Autre','Nombre de caractères à retirer de la description'],
    de:['Wie sind Sie auf mich aufmerksam geworden?','Empfehlung','KI-Suche','Sonstiges','Bitte kürzen Sie die Projektbeschreibung um diese Zeichenzahl']
  })[document.documentElement.lang]||['How did you hear about me?','Recommendation','AI search','Other','Please shorten the description by'];
  const sourceRequired=({fr:'obligatoire',de:'Pflichtfeld',fa:'الزامی',ar:'مطلوب'})[document.documentElement.lang]||'required';
  const sources=['Google','Instagram','Pinterest','Behance','LinkedIn','Upwork','Referral','AI search','Other'];
  const panel=document.createElement('section');
  panel.className='project-brief';
  panel.id='start-project';
  const optional=i=>t[i]+' ('+t[15]+')';
  panel.innerHTML=`<h2>${t[0]}</h2><form autocomplete="on">
    <div><label>${t[1]}<input id="brief-name" dir="auto" autocomplete="name" required maxlength="80"></label>
    <label>${t[2]}<input id="brief-email" type="email" autocomplete="email" dir="ltr" required maxlength="160" pattern=".+@.+[.].+"></label></div>
    <div><label>${optional(3)}<input id="brief-brand" dir="auto" autocomplete="organization" maxlength="90"></label>
    <label>${optional(4)}<input id="brief-web" dir="ltr" maxlength="250"></label></div>
    <label>${t[5]}<select id="brief-type" required><option value="">${t[6]}</option>${t.slice(7,12).map((v,i)=>'<option value="'+labels.en[7+i]+'">'+v+'</option>').join('')}</select></label>
    <label>${t[12]}<textarea id="brief-project" dir="auto" required rows="4" maxlength="800"></textarea></label>
    <div><label>${optional(13)}<input id="brief-budget" dir="auto" maxlength="100"></label>
    <label>${optional(14)}<input id="brief-timeline" dir="auto" maxlength="90"></label></div>
    <label>${sourceCopy[0]} (${sourceRequired})<select id="brief-source" required><option value="">—</option>${sources.map((v,i)=>'<option value="'+v+'">'+(i<6?v:sourceCopy[i-5])+'</option>').join('')}</select></label>
    <div><button type="submit">${t[16]}</button></div>
    <span role="status" tabindex="-1"></span>
    <small><a href="${new URL('/privacy',endpoint)}" target="_blank" rel="noopener noreferrer">${t[20]}</a></small></form>`;
  const form=panel.querySelector('form');
  const source=form.querySelector('#brief-source');
  const fields=['name','email','type','project','timeline','brand','web','budget'].map(k=>form.querySelector('#brief-'+k));
  // Only use the referring portfolio path, never its query or any visitor data.
  if (document.referrer) {
    const from = new URL(document.referrer);
    if (from.origin === location.origin) {
      const slug = from.pathname.replace(/\/index\.html$/, '/').split('/').filter(Boolean).pop();
      const groups = [
        ['identities','paaye','keshtyaar','redcrow-studio','brand-book','alpha-barber-shop','art-platform','dr-spine','la-nuit-porte-conseil','brand-identity-design-cost-europe'],
        ['coffee-gap','peel-club','ruba-sushi','mr-tony','mute','packaging-design-cost-europe'],
        [],
        ['campaigns','ai-fashion-retail-visuals-campaigns-e-commerce','ai-jewelry-visuals-ecommerce-product-campaign-imagery','sera-hydrating-serum-ai-beauty-campaign-product-video','prada-ai-couture-campaign-nature-light-emotion','ai-fashion-campaigns-product-accuracy']
      ];
      const type = groups.findIndex(items => items.includes(slug));
      if (type >= 0) fields[2].selectedIndex = type + 1;
    }
  }
  const output = form.querySelector('[role=status]');
  const submit=form.querySelector('button');
  // The select always uses the same English option values in all languages.
  const services = new Map([
    ['Brand Identity','branding'], ['Packaging Design','packaging'],
    ['Art Direction','art_direction'], ['AI Campaign & Imagery','ai'], ['Other','other']
  ]);
  const testLabels = ({
    fr:['Tester sans envoyer','Test réussi. Aucune demande envoyée.'],
    de:['Ohne Versand testen','Test erfolgreich. Keine Anfrage gesendet.'],
    fa:['بررسی فرم','فرم به‌درستی تکمیل شده است.','حالت آزمایشی فعال است. درخواستی ارسال نمی‌شود.'],
    ar:['اختبار دون إرسال','نجح الاختبار. لم يُرسل أي طلب.']
  })[document.documentElement.lang] || ['Test without sending','Test passed. No enquiry was sent.'];
  // Also work if the visitor blocks analytics.js. A test tab cannot silently go live.
  let testMode=false, testHint;
  function checkMode(){
    try { testMode ||= localStorage.getItem('maariteal-internal-v1') === 'on'; } catch {}
    if(testMode){
      submit.textContent=testLabels[0];
      if(testLabels[2] && !testHint){
        testHint=document.createElement('small');
        testHint.id='brief-test-hint';
        testHint.textContent=testLabels[2];
        testHint.setAttribute('style','align-self:center');
        submit.setAttribute('aria-describedby',testHint.id);
        submit.after(testHint);
      }
    }
    return testMode;
  }
  checkMode();
  window.addEventListener('storage',checkMode);
  window.addEventListener('pageshow',checkMode);
  let pending;
  form.addEventListener('input',()=>{
    document.dispatchEvent(new Event('project-brief-input'));
    output.textContent='';
    for(const i of [0,3])fields[i].setCustomValidity('');
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    const values=fields.map(f=>f.value.trim());
    for(const i of [0,3])fields[i].setCustomValidity(values[i]?'':t[i===0?1:12]);
    if(source.value && values[3]){
      values[3]+='\n\nSource: '+source.value;
      if(values[3].length>800)fields[3].setCustomValidity(sourceCopy[4]+' '+(values[3].length-800));
    }
    if(!form.reportValidity())return;
    if(checkMode()){
      output.textContent=testLabels[1];
      output.focus();
      return;
    }
    if(!pending||JSON.stringify(pending.fields)!==JSON.stringify(values))pending={id:crypto.randomUUID(),fields:values};
    for(const field of [...fields,source,submit])field.disabled=true;
    submit.textContent=t[17];
    output.textContent='';
    try{
      const res=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',body:JSON.stringify({...pending,attribution:window.enquiryVisit?.()}),signal:AbortSignal.timeout(22000)});
      if(!res.ok||!(await res.json()).saved)throw Error();
      pending=null;
      form.reset();
      output.textContent=t[18];
      document.dispatchEvent(new CustomEvent('project-brief-saved',{detail:services.get(values[2])}));
    }catch{output.textContent=t[19]}
    finally{
      for(const field of [...fields,source,submit])field.disabled=false;
      if(!checkMode())submit.textContent=t[16];
      output.focus();
    }
  });
  document.querySelector('main h1 + p').after(panel);
  if(location.hash==='#start-project')panel.scrollIntoView({block:'start'});
})();
