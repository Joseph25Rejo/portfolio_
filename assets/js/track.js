/* Anonymous usage events, sent straight to PostHog's capture endpoint: no SDK, no cookies, nothing stored,
   and never a name, an address or anything typed into the form.
   KEY is the public project token; an empty string switches events off. */
(function () {
  const KEY = 'phc_vFcei9zhFWSDx35BiCgFH8i347AiRTNm4MvunRZPy9Yx';
  const HOST = 'https://us.i.posthog.com';
  const LIVE = ['hatch-iota.vercel.app', 'quarks-nu.vercel.app'];
  /* my own repositories, plus the team repository Hatch lives in */
  const REPO = /^\/(Joseph25Rejo|AdityaKaushik295)\/[^/]+/;
  const id = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

  function eventFor(href) {
    const h = String(href || '');
    if (/^mailto:/i.test(h)) return { name: 'email_click', props: {} };
    if (/JOSEPH_FINAL_RESUME[^/]*\.pdf/i.test(h)) return { name: 'resume_open', props: {} };
    let u;
    try { u = new URL(h, 'https://josephrm.pages.dev/'); } catch (e) { return null; }
    if (LIVE.includes(u.hostname) || (u.hostname === 'github.com' && REPO.test(u.pathname))) return { name: 'project_open', props: { target: u.hostname + u.pathname } };
    return null;
  }

  function send(name, props) {
    try {
      if (!KEY || location.hostname === 'localhost' || location.hostname === '127.0.0.1' || navigator.doNotTrack === '1') return;
      const body = JSON.stringify({ api_key: KEY, event: name, distinct_id: id, properties: Object.assign({}, props, { $process_person_profile: false }) });
      fetch(HOST + '/i/v0/e/', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
    } catch (e) { /* a blocked request must never be noticed by the page */ }
  }

  globalThis.JRM_TRACK = { eventFor, send };

  /* capture phase: the previews on the page take these clicks over before they would bubble */
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[href]');
      if (!a || a.closest('#rv')) return;
      const ev = eventFor(a.getAttribute('href'));
      if (ev) send(ev.name, ev.props);
    }, true);
  }
})();
