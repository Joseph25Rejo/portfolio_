/* the house page's Back and Forward behaviour, driven through a stand-in browser history */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadComponent } from './helpers/dc.mjs';
await import('../assets/js/route.js');

globalThis.window = globalThis;
globalThis.document = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, addEventListener() {}, removeEventListener() {} };
const Page = loadComponent('index.html');

function setup({ url = '/', fb = false } = {}) {
  const entries = [{ url, state: null }]; let i = 0;
  const queued = [], calls = [];
  const at = (u) => { globalThis.location = { pathname: '/', search: '', hash: u.includes('#') ? u.slice(u.indexOf('#')) : '' }; };
  globalThis.history = {
    get state() { return entries[i].state; },
    pushState(state, _, u) { calls.push('push ' + u); entries.splice(i + 1); entries.push({ url: u, state }); i++; at(u); },
    replaceState(state, _, u) { calls.push('replace ' + u); entries[i] = { url: u, state }; at(u); },
    back() { calls.push('back'); queued.push(-1); }
  };
  at(url);
  const c = new Page(); const timers = [];
  c._timers = []; c._fb = fb; c._px = c._u = 0; c._d0 = 3400; c.later = (fn) => timers.push(fn);
  const run = () => { for (let n = 0; timers.length && n < 50; n++) timers.shift()(); };
  const finish = () => { for (let n = 0; c._anim && n < 10; n++) { const a = c._anim; c._anim = null; c._dolly = a.to; a.done(); run(); } };
  const traverse = (d) => { if (i + d < 0 || i + d >= entries.length) return 'left the site'; i += d; at(entries[i].url); c.onPopState(); };
  return {
    c, calls, run, finish,
    settle() { run(); finish(); },
    open(k) { c._u = k; c.openDoor(k); run(); finish(); },
    back() { return traverse(-1); },
    forward() { return traverse(1); },
    /* history.back() lands a moment later, as in a browser */
    deliver() { while (queued.length) traverse(queued.shift()); run(); finish(); },
    hash: () => globalThis.location.hash,
    onHouse: () => c.state.openK === null && c.state.room === null && !c.state.roomVis
  };
}

test('browser Back closes an open room and Forward reopens it', () => {
  const t = setup();
  t.open(1);
  assert.equal(t.hash(), '#workshop');
  t.back(); t.settle();
  assert.ok(t.onHouse());
  t.forward(); t.settle();
  assert.equal(t.c.state.room, 1);
  assert.equal(t.c.state.roomVis, true);
});

test('Back while the door is still swinging leaves no room open', () => {
  const t = setup();
  t.c._u = 1; t.c.openDoor(1);
  t.back();
  t.settle();
  assert.ok(t.onHouse(), JSON.stringify(t.c.state));
});

test('Back, then Forward, while the door is still swinging ends in the room', () => {
  const t = setup();
  t.c._u = 1; t.c.openDoor(1);
  t.back(); t.forward();
  t.settle();
  assert.equal(t.c.state.room, 1);
  assert.equal(t.c.state.roomVis, true);
});

test('Forward while the room is still closing reopens it once the door has shut', () => {
  const t = setup({ fb: true });
  t.open(1);
  t.back(); t.forward();
  t.settle();
  assert.equal(t.c.state.room, 1);
  assert.equal(t.c.state.roomVis, true);
});

test('the page Back button and Escape go through history, once', () => {
  const t = setup();
  t.open(2);
  t.c.leaveRoom(); t.c.onKey({ key: 'Escape' });
  assert.equal(t.calls.filter((x) => x === 'back').length, 1);
  t.deliver();
  assert.ok(t.onHouse());
});

test('a shared link closes to the house and stays on the site', () => {
  const t = setup({ url: '/#workshop', fb: true });
  t.c.hashOpen(); t.settle();
  assert.equal(t.c.state.room, 1);
  assert.deepEqual(t.calls, []);
  t.c.leaveRoom(); t.settle();
  assert.ok(t.onHouse());
  assert.deepEqual(t.calls, ['replace /']);
});

test('the quick view opens and closes with history too', () => {
  const t = setup();
  t.c.openQuick(); t.run();
  assert.equal(t.hash(), '#quick');
  t.back(); t.settle();
  assert.ok(t.onHouse());
  t.forward(); t.settle();
  assert.equal(t.c.state.room, 7);
});

test('Back during the walk to a reopened door cancels the opening', () => {
  const t = setup();
  t.open(1);
  t.back(); t.settle();
  t.c._u = 4; /* the visitor has scrolled away, so Forward has to walk back first */
  globalThis.document.getElementById = (id) => (id === 'hs-scroller' ? { scrollTo() {} } : null);
  t.forward(); t.back();
  t.settle();
  globalThis.document.getElementById = () => null;
  assert.ok(t.onHouse(), JSON.stringify(t.c.state));
});

test('the page listens for popstate, and the logo link adds no history', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html.split('</head>')[0], /<script defer src="\.\/assets\/js\/route\.js"><\/script>/);
  assert.match(html, /addEventListener\('popstate', this\.onPopState\)/);
  assert.match(html, /removeEventListener\('popstate', this\.onPopState\)/);
  assert.match(html, /<a href="#entrance"[^>]*onClick="\{\{ home \}\}"/);
  let prevented = false;
  setup().c.renderVals().home({ preventDefault() { prevented = true; } });
  assert.ok(prevented);
});
