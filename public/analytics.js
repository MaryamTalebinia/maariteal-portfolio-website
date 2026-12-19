(() => {
  if (!['maariteal.com', 'www.maariteal.com'].includes(location.hostname)) return;
  const main = document.querySelector('main');
  if (!main || main.dataset.analyticsInitialized === 'true') return;
  main.dataset.analyticsInitialized = 'true';

  const measurementId = 'G-PEETXFXYVF';
  const key = 'maariteal-analytics-choice';
  const disableKey = 'ga-disable-' + measurementId;
  let loaded = false;

  function readChoice() {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function gtag() { window.dataLayer.push(arguments); }

  // Count an opened brief only once per page. Never forward field values.
  let briefCounted = false;
  function trackBrief() {
    if (loaded && !window[disableKey] && !briefCounted && document.querySelector('#start-project[open]')) {
      briefCounted = true;
      gtag('event', 'project_brief_open', {send_to: measurementId});
    }
  }
  document.addEventListener('toggle', trackBrief, true);

  function trackContactClick(event) {
    if (!loaded || window[disableKey]) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    let name;
    if (link.protocol === 'mailto:') name = 'email_link_click';
    else if (link.origin === 'https://cal.com' && link.pathname === '/maryam-talebinia-6fmgmq/15min') name = 'book_call_click';
    if (name) gtag('event', name, { send_to: measurementId });
  }

  document.addEventListener('click', trackContactClick);

  document.addEventListener('project-draft-open', () => {
    if (loaded && !window[disableKey]) gtag('event', 'project_draft_open', {send_to: measurementId});
  });

  function enable() {
    window[disableKey] = false;
    if (loaded) { trackBrief(); return; }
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
    trackBrief();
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
      "May I use Google Analytics cookies to see which portfolio pages people visit? You can change your choice on the Contact page.",
      "Allow analytics",
      "Decline"
    ],
    "fr": [
      "Préférences de mesure d’audience",
      "Puis-je utiliser les cookies de Google Analytics pour connaître les pages consultées ? Vous pouvez modifier votre choix sur la page Contact.",
      "Accepter",
      "Refuser"
    ],
    "de": [
      "Analyse-Einstellungen",
      "Darf ich Google Analytics-Cookies verwenden, um zu erfahren, welche Seiten besucht werden? Sie können Ihre Auswahl auf der Kontaktseite ändern.",
      "Analyse erlauben",
      "Ablehnen"
    ],
    "ar": [
      "تفضيلات التحليلات",
      "هل تسمح باستخدام ملفات تعريف الارتباط من Google Analytics لمعرفة الصفحات التي يزورها الزوار؟ يمكنك تغيير اختيارك من صفحة التواصل.",
      "السماح بالتحليلات",
      "رفض"
    ]
  };
  const labels = strings[document.documentElement.lang] || strings.en;
  if (main.hasAttribute?.('data-missing-page')) {
    if (readChoice() === 'allow') enable();
    window.addEventListener('storage', event => {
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

  function apply(choice) {
    panel.hidden = choice === 'allow' || choice === 'decline';
    if (choice === 'allow') enable();
    else if (choice === 'decline') disable();
    else window[disableKey] = true;
  }
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    try { localStorage.setItem(key, button.value); } catch { /* Use this choice for the current page. */ }
    apply(button.value);
    if (settings) settings.focus();
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(readChoice());
  });
  apply(readChoice());
})();
