// Normalize Pinterest's organic outbound tags before GA4 and enquiry attribution read them.
(() => {
  if (!['maariteal.com', 'www.maariteal.com'].includes(location.hostname)) return;
  try {
    const url = new URL(location.href);
    const source = url.searchParams.get('utm_source') || '';
    const medium = url.searchParams.get('utm_medium') || '';
    if (source.toLowerCase() !== 'pinterest' || !['organic', 'organic_social', 'social'].includes(medium.toLowerCase())) return;
    if (source === 'pinterest' && medium === 'organic_social') return;
    url.searchParams.set('utm_source', 'pinterest');
    url.searchParams.set('utm_medium', 'organic_social');
    history.replaceState(history.state, '', url.href);
  } catch {}
})();

(() => {
  if (!['maariteal.com', 'www.maariteal.com'].includes(location.hostname)) return;
  const main = document.querySelector('main');
  if (!main || main.dataset.analyticsInitialized === 'true') return;
  main.dataset.analyticsInitialized = 'true';

  const measurementId = 'G-PEETXFXYVF';
  const key = 'maariteal-analytics-choice';
  const disableKey = 'ga-disable-' + measurementId;
  let loaded = false;
  const internalKey = 'maariteal-internal-v1';
  // Keep a test tab excluded until a fresh navigation, even if another tab opts out.
  let excluded = false;
  function isInternal() {
    try { excluded ||= localStorage.getItem(internalKey) === 'on'; } catch {}
    if (excluded) {
      window[disableKey] = true;
      try { sessionStorage.removeItem('mt-enquiry-v1'); } catch {}
    }
    return excluded;
  }
  isInternal();
  window.addEventListener('pageshow', isInternal);

  function readChoice() {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function gtag() { window.dataLayer.push(arguments); }

  // Never send text entered into the form. Only the fixed service codes are allowed.
  const services = new Set(['branding', 'packaging', 'art_direction', 'ai', 'other']);
  let started=false;
  document.addEventListener('project-brief-input',()=>{
    if(!started && loaded && !isInternal() && !window[disableKey]){
      started=true;
      gtag('event','project_brief_start',{send_to:measurementId});
    }
  });
  document.addEventListener('project-brief-saved',event=>{
    started=false;
    if (!loaded || isInternal() || window[disableKey]) return;
    const params = {send_to: measurementId};
    if (services.has(event?.detail)) params.project_type = event.detail;
    gtag('event','generate_lead',params);
  });

  function trackContactClick(event) {
    if (!loaded || isInternal() || window[disableKey]) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    let name;
    if (link.protocol === 'mailto:') name = 'email_link_click';
    else if (link.origin === 'https://cal.com' && link.pathname === '/maryam-talebinia-6fmgmq/15min') name = 'book_call_click';
    if (name) gtag('event', name, { send_to: measurementId });
  }

  document.addEventListener('click', trackContactClick);

  function enable() {
    if (isInternal()) return;
    window[disableKey] = false;
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);

    if (main.hasAttribute?.('data-missing-page')) {
      gtag('event', 'page_not_found', {send_to: measurementId});
    }
  }

  function disable() {
    window[disableKey] = true;
    const cookies = document.cookie.split(';').map(part => part.trim().split('=')[0]);
    for (const name of cookies.filter(name => /^_ga(?:_|$)/.test(name))) {
      for (const domain of ['', '; Domain=' + location.hostname, '; Domain=maariteal.com']) {
        document.cookie = name + '=; Path=/; Max-Age=0; SameSite=Lax' + domain;
      }
    }
  }

  const strings = {
    "en": [
      "Analytics preferences",
      "May I use Google Analytics cookies and attach this visit’s source, campaign, landing page and last portfolio view to your enquiry? Change your choice on Contact.",
      "Allow analytics",
      "Decline"
    ],
    "fr": [
      "Préférences de mesure d’audience",
      "Puis-je utiliser les cookies Google Analytics et joindre à votre demande la source, la campagne, la page d’arrivée et le dernier projet consulté ? Choix modifiable sur Contact.",
      "Accepter",
      "Refuser"
    ],
    "de": [
      "Analyse-Einstellungen",
      "Darf ich Google Analytics-Cookies nutzen und Quelle, Kampagne, Einstiegsseite und zuletzt angesehenes Projekt Ihrer Anfrage zuordnen? Änderung unter Kontakt.",
      "Analyse erlauben",
      "Ablehnen"
    ],
    "fa": ["تنظیمات آمار بازدید","اجازه می‌دهید از کوکی‌های گوگل آنالیتیکس استفاده کنم و منبع بازدید، کمپین، صفحهٔ ورود و آخرین پروژه‌ای را که دیدید به درخواستتان پیوند بدهم؟ می‌توانید انتخابتان را در صفحهٔ تماس تغییر دهید.","اجازه می‌دهم","رد کردن"],
    "ar": [
      "تفضيلات التحليلات",
      "هل تسمح بملفات Google Analytics وربط مصدر الزيارة والحملة وصفحة الوصول وآخر مشروع شاهدته بطلبك؟ يمكنك التغيير في صفحة التواصل.",
      "السماح بالتحليلات",
      "رفض"
    ]
  };
  const labels = strings[document.documentElement.lang] || strings.en;
  if (main.hasAttribute?.('data-missing-page')) {
    if (readChoice() === 'allow') enable();
    window.addEventListener('storage', event => {
      if (event.key === internalKey) isInternal();
      if ((event.key === key || event.key === null) && readChoice() !== 'allow') disable();
    });
    return;
  }
  let panel = document.querySelector('#analytics-choice');
  if (!panel) {
    // Keep consent usable when the source HTML is served without the deploy step.
    panel = document.createElement('section');
    panel.id = 'analytics-choice';
    panel.className = 'analytics-choice';
    panel.setAttribute('aria-label', labels[0]);
    panel.innerHTML = `<p>${labels[1]}</p><div><button type="button" value="allow">${labels[2]}</button><button type="button" value="decline">${labels[3]}</button></div>`;
    main.before(panel);
  }

  let settings;
  if (/^\/(?:(?:ar|de|fr)\/)?contact\/(?:index\.html)?$/.test(location.pathname)) {
    settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'analytics-settings';
    settings.textContent = labels[0];
    settings.setAttribute('aria-controls', panel.id);
    settings.addEventListener('click', () => {
      panel.hidden = false;
      panel.querySelector('button').focus();
    });
    main.append(settings);
  }

  const visitKey='mt-enquiry-v1';
  const permission=visitKey+'-allowed';
  function rememberVisit(){
    try {
      if(isInternal()||readChoice()!=='allow'||localStorage.getItem(permission)!=='yes')return;
      const path=location.pathname.replace(/index\.html$/,'');
      if(!/^\/[a-z0-9_/-]{0,180}$/i.test(path))return;
      const params=new URLSearchParams(location.search);
      const tag=k=>{
        const v=params.get('utm_'+k)||'';
        return /^[\p{L}\p{N}_. -]{1,100}$/u.test(v)?v:'';
      };
      const host=document.referrer?new URL(document.referrer).hostname:'';
      const external=host&&!['maariteal.com','www.maariteal.com'].includes(host);
      const visit=JSON.parse(sessionStorage.getItem(visitKey)||'null')||{
        source:tag('source')||(external?host:''),
        medium:tag('medium')||(!tag('source')&&external?'referral':''),
        campaign:tag('campaign'),landing:path
      };
      const slug=path.replace(/^\/(?:ar|de|fr)\//,'/').split('/')[1];
      if(["ai-fashion-retail-visuals-campaigns-e-commerce","ai-furniture-material-swaps-product-visualization","ai-jewelry-visuals-ecommerce-product-campaign-imagery","ai-rug-imagery-lifestyle-product-visualization","ai-s-summer-dream-a-child-s-smile","alpha-barber-shop","art-platform","cerave-therapeutic-hand-cream-visual-appeal","coffee-gap","dr-spine","dreamscape-dimensions","dreamy-creature-collection-ai-generated-3d-illustrations-of-soft-fantasy-characters","keshtyaar","la-nuit-porte-conseil","mr-tony","mute","nature-s-canvas-coder-s-dream","paaye","peel-club","porcelain-dreams-ai-still-life-series","prada-ai-couture-campaign-nature-light-emotion","redcrow-studio","ruba-sushi","sera-hydrating-serum-ai-beauty-campaign-product-video","sunset-hues-portrait","surreal-stories-in-creative-branding","sweet-girl-ginger-cat-animation-short","the-art-of-taste-ai-food-motion-series","the-day-the-cat-got-big","tom-ford-perfume-campaignai-photoreal-product-visualization","wild-wonders-a-spectrum-of-life"].includes(slug))visit.viewed=path;
      sessionStorage.setItem(visitKey,JSON.stringify(visit));
    }catch{}
  }
  window.enquiryVisit=()=>{
    try{
      if(!isInternal()&&readChoice()==='allow'&&localStorage.getItem(permission)==='yes')return JSON.parse(sessionStorage.getItem(visitKey)||'null');
    }catch{}
    return null;
  };
  function apply(choice) {
    if(choice==='allow')rememberVisit();
    else try{sessionStorage.removeItem(visitKey)}catch{}
    panel.hidden = choice === 'allow' || choice === 'decline';
    if (choice === 'allow') enable();
    else if (choice === 'decline') disable();
    else window[disableKey] = true;
  }
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    try { localStorage.setItem(permission,button.value==='allow'?'yes':'no'); localStorage.setItem(key, button.value); } catch { /* Use this choice for the current page. */ }
    apply(button.value);
    if (settings) settings.focus();
  });
  window.addEventListener('storage', event => {
    if (event.key === internalKey) isInternal();
    if (event.key === key || event.key === null) apply(readChoice());
  });
  apply(readChoice());
})();
