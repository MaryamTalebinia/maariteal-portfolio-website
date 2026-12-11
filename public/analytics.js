(() => {
  if (!['maariteal.com', 'www.maariteal.com'].includes(location.hostname)) return;
  const main = document.querySelector('main');
  if (!main || document.querySelector('#analytics-choice')) return;

  const measurementId = 'G-PEETXFXYVF';
  const key = 'maariteal-analytics-choice';
  const disableKey = 'ga-disable-' + measurementId;
  let loaded = false;

  function readChoice() {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function gtag() { window.dataLayer.push(arguments); }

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

  function enable() {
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

  const panel = document.createElement('section');
  panel.id = 'analytics-choice';
  panel.className = 'analytics-choice';
  panel.setAttribute('aria-label', 'Analytics preferences');
  panel.innerHTML = '<p>May I use Google Analytics cookies to see which portfolio pages people visit? You can change your choice on the Contact page.</p><div><button type="button" value="allow">Allow analytics</button><button type="button" value="decline">Decline</button></div>';
  main.before(panel);

  let settings;
  if (/^\/contact\/(?:index\.html)?$/.test(location.pathname)) {
    settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'analytics-settings';
    settings.textContent = 'Analytics preferences';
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
