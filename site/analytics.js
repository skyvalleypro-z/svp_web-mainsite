// Visitor statistics. Nothing here loads until the visitor accepts all cookies.
(() => {
  const GA = 'G-GLQRL8BRNV';
  const CLARITY = 'zy41ntvlle';
  const KEY = 'sv-stats', YEAR = 365 * 864e5;

  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      return v && Date.now() - v.at < YEAR ? v.ok : null;
    } catch { return null; }
  };
  const save = ok => { try { localStorage.setItem(KEY, JSON.stringify({ ok, at: Date.now() })); } catch {} };
  const load = src => {
    const s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.append(s);
  };

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  let on = false;
  const start = () => {
    if (on) return;
    on = true;
    const no = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    gtag('consent', 'default', { ...no, analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', GA, { allow_google_signals: false, allow_ad_personalization_signals: false });
    load(`https://www.googletagmanager.com/gtag/js?id=${GA}`);
    if (CLARITY) {
      window.clarity = window.clarity || function () { (clarity.q = clarity.q || []).push(arguments); };
      clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      load(`https://www.clarity.ms/tag/${CLARITY}`);
    }
  };
  const forget = () => {
    const site = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^(_ga|_clck|_clsk)/.test(n)).forEach(n => {
      ['', `;domain=.${site}`].forEach(d => { document.cookie = `${n}=;path=/;max-age=0${d}`; });
    });
  };

  // Which buttons people use, never what they write
  document.addEventListener('click', e => {
    if (!on) return;
    const go = e.target.closest('[data-start]'), send = e.target.closest('.send button');
    if (go) gtag('event', 'start_project', { topic: go.dataset.start || 'general' });
    if (send && send.form.checkValidity()) gtag('event', 'generate_lead', { method: send.value });
  }, true);

  let bar;
  const ask = () => {
    if (bar) return;
    bar = document.createElement('section');
    bar.className = 'consent';
    bar.setAttribute('aria-label', 'Cookies');
    bar.innerHTML = '<p>Essential cookies keep this website working. All cookies also help us see which pages are useful. No ads. <a href="/privacy#cookies">Read more</a></p><div><button class="btn ghost" type="button" value="no">Essential only</button><button class="btn" type="button" value="yes">Accept all</button></div>';
    bar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const ok = b.value === 'yes';
      save(ok);
      bar.remove();
      bar = null;
      if (ok) start();
      else { forget(); if (on) location.reload(); }
    });
    document.body.append(bar);
  };

  const said = read();
  if (said) start();
  else if (said === null) ask();
  document.querySelectorAll('[data-cookies]').forEach(b => b.addEventListener('click', ask));
})();
