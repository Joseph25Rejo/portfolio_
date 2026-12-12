import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
await import('../assets/js/track.js');
const { eventFor } = globalThis.JRM_TRACK;

test('classifies the links that matter', () => {
  assert.equal(eventFor('./assets/JOSEPH_FINAL_RESUME_2026.pdf').name, 'resume_open');
  assert.deepEqual(eventFor('https://hatch-iota.vercel.app/'), { name: 'project_open', props: { target: 'hatch-iota.vercel.app/' } });
  assert.equal(eventFor('https://github.com/Joseph25Rejo/ParknGo-appln').name, 'project_open');
  assert.equal(eventFor('https://github.com/AdityaKaushik295/Hatch').name, 'project_open');
  assert.equal(eventFor('https://github.com/Joseph25Rejo'), null);
  assert.equal(eventFor('mailto:a@b.co').name, 'email_click');
  assert.equal(eventFor('#entrance'), null);
});

test('an email click carries no address', () => {
  assert.deepEqual(eventFor('mailto:a@b.co?subject=Hi').props, {});
});

test('send is silent without a key', () => {
  const r = recorder(), { api } = keyed({ key: '', ...r });
  api.send('quick_view_open');
  assert.equal(r.sent.length, 0);
});

/* behaviour is checked on the source with a stand-in key, so nothing here depends on the real one */
function keyed({ key = 'phc_test', host = 'josephrm.pages.dev', dnt = null, fetch } = {}) {
  const src = readFileSync(new URL('../assets/js/track.js', import.meta.url), 'utf8');
  assert.match(src, /const KEY = '(phc_[A-Za-z0-9]+)?';/, 'only a public project token may be in the page');
  const g = {}, clicks = [];
  const document = { addEventListener: (type, fn, capture) => clicks.push({ type, fn, capture }) };
  new Function('globalThis', 'document', 'location', 'navigator', 'fetch', src.replace(/const KEY = '[^']*';/, `const KEY = '${key}';`))(
    g, document, { hostname: host }, { doNotTrack: dnt }, fetch);
  return { api: g.JRM_TRACK, clicks };
}
const recorder = () => { const sent = []; return { sent, fetch: (url, o) => { sent.push({ url, ...o, body: JSON.parse(o.body) }); return Promise.resolve(); } }; };

test('with a key, posts an anonymous event that survives leaving the page', () => {
  const r = recorder(), { api } = keyed(r);
  api.send('room_open', { room: 'workshop' });
  api.send('contact_sent');
  assert.equal(r.sent.length, 2);
  const [a, b] = r.sent;
  assert.equal(a.url, 'https://us.i.posthog.com/i/v0/e/');
  assert.equal(a.method, 'POST');
  assert.equal(a.keepalive, true);
  assert.equal(a.body.api_key, 'phc_test');
  assert.equal(a.body.event, 'room_open');
  assert.deepEqual(a.body.properties, { room: 'workshop', $process_person_profile: false });
  assert.ok(a.body.distinct_id.length >= 8);
  assert.equal(b.body.distinct_id, a.body.distinct_id);
});

test('sends nothing on a local host or with Do Not Track', () => {
  for (const o of [{ host: 'localhost' }, { host: '127.0.0.1' }, { dnt: '1' }]) {
    const r = recorder(), { api } = keyed({ ...o, ...r });
    api.send('quick_view_open');
    assert.equal(r.sent.length, 0, JSON.stringify(o));
  }
});

test('a blocked request never reaches the page', async () => {
  assert.doesNotThrow(() => keyed({ fetch: () => { throw new Error('blocked'); } }).api.send('quick_view_open'));
  keyed({ fetch: () => Promise.reject(new Error('blocked')) }).api.send('quick_view_open');
  await new Promise((r) => setTimeout(r, 0));
});

test('one capture-phase click listener records links, without touching the click', () => {
  const r = recorder(), { clicks } = keyed(r);
  assert.equal(clicks.length, 1);
  assert.equal(clicks[0].type, 'click');
  assert.equal(clicks[0].capture, true);
  const link = (href, inViewer = false) => ({ getAttribute: () => href, closest: (s) => (s === '#rv' && inViewer ? {} : null) });
  const click = (a) => clicks[0].fn({ target: { closest: () => a }, preventDefault: () => assert.fail('prevented'), stopPropagation: () => assert.fail('stopped') });
  click(link('./assets/JOSEPH_FINAL_RESUME_2026.pdf'));
  click(link('./assets/JOSEPH_FINAL_RESUME_2026.pdf', true)); /* the Download button inside the viewer is the same visit */
  click(link('#entrance'));
  click(null);
  clicks[0].fn({ target: {} });
  assert.deepEqual(r.sent.map((s) => s.body.event), ['resume_open']);
});
