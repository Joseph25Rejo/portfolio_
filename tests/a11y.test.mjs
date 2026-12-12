import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadComponent } from './helpers/dc.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the first thing on the page is a link that skips to the quick view', () => {
  const root = html.slice(html.indexOf('<div id="hs-root"'));
  const first = root.slice(root.indexOf('>') + 1).match(/<(a|button|input|div)\b[^>]*>[^<]*/)[0];
  assert.match(first, /^<a href="#quick" class="hs-skip" onClick="\{\{ skipToQuick \}\}">Skip to Quick view$/);
  assert.match(html, /\.hs-skip:focus-visible\{[^}]*clip-path:none/);
});

test('the skip link opens the quick view, and is set aside while a room is open', () => {
  globalThis.window = globalThis;
  globalThis.document = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null };
  const c = new (loadComponent('index.html'))();
  let opened = 0, prevented = 0;
  c.openQuick = () => { opened++; };
  c.renderVals().skipToQuick({ preventDefault: () => { prevented++; } });
  assert.deepEqual([opened, prevented], [1, 1]);
  const inert = [];
  globalThis.document.querySelectorAll = (s) => (s.includes('hs-skip') ? [{ setAttribute: (k) => inert.push(k), removeAttribute() {} }] : []);
  c.setBgInert(true);
  assert.deepEqual(inert, ['inert']);
});

/* a page where focus() only takes on something that is showing */
function focusPage() {
  const doc = { body: {}, querySelectorAll: () => [], getElementById: (id) => els[id] || null };
  doc.activeElement = doc.body;
  const el = (showing = true) => ({ showing, offsetParent: {}, focus() { if (this.showing) doc.activeElement = this; } });
  const els = { 'hs-quick-btn': el(), welcome: el(false), caption: el(), rail: el(), opener: el() };
  doc.querySelector = (s) => {
    if (s === '.hs-cap .hs-btn') return els.welcome; /* the welcome card comes first in the page, and is hidden */
    if (s === '.hs-cap:not(#hs-welcome) .hs-btn') return els.caption;
    if (s.startsWith('.hs-rail')) return els.rail;
    return null;
  };
  globalThis.window = globalThis;
  globalThis.document = doc;
  globalThis.history = { pushState() {}, replaceState() {}, state: null };
  globalThis.location = { hash: '', pathname: '/', search: '' };
  const c = new (loadComponent('index.html'))(); const timers = [];
  c._timers = []; c._fb = true; c._px = c._u = 0; c.later = (fn) => timers.push(fn);
  const run = () => { for (let n = 0; n < 40; n++) { if (timers.length) timers.shift()(); else if (c._anim) { const a = c._anim; c._anim = null; a.done(); } else return; } };
  return { c, doc, els, run };
}

test('closing a room puts keyboard focus back where it was opened from', async () => {
  await import('../assets/js/route.js');
  const p = focusPage();
  p.els.opener.focus(); p.c.openDoor(3); p.run();
  p.doc.activeElement = p.doc.body; p.c.closeRoom(); p.run();
  assert.equal(p.doc.activeElement, p.els.opener);
});

test('if that control has gone, focus lands on the door caption, never on nothing', () => {
  const p = focusPage();
  p.els.opener.focus(); p.c.openDoor(3); p.run();
  p.els.opener.showing = false; p.doc.activeElement = p.doc.body; p.c.closeRoom(); p.run();
  assert.equal(p.doc.activeElement, p.els.caption);
  const q = focusPage();
  q.els.caption.showing = false; q.c.openDoor(3); q.run(); q.c.closeRoom(); q.run();
  assert.equal(q.doc.activeElement, q.els.rail);
});

test('closing the quick view returns focus too', () => {
  const p = focusPage();
  p.els.opener.focus(); p.c.openQuick(); p.run(); p.doc.activeElement = p.doc.body; p.c.closeRoom(); p.run();
  assert.equal(p.doc.activeElement, p.els.opener);
});
