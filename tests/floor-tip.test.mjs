/* the one-off floor tip that replaced the first-visit tour, run against a stand-in page */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadComponent } from './helpers/dc.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('jrm-tour-v1'));

function el(tag) {
  const on = {};
  return {
    tag, attrs: {}, style: {}, children: [], textContent: '', className: '', focused: 0,
    setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { c.parent = this; this.children.push(c); return c; },
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); },
    addEventListener(t, fn) { on[t] = fn; }, click() { on.click && on.click(); }, focus() { this.focused++; }
  };
}

function page({ seen = false, search = '', hash = '', phone = false, caption = null } = {}) {
  const store = new Map(seen ? [['jrm-tour-v1', '1']] : []);
  const body = el('body'), head = el('head'), made = [];
  const rect = (r) => ({ getBoundingClientRect: () => r });
  const rail = rect(phone ? { width: 0, height: 0 } : { left: 1300, top: 140, width: 50, height: 260 });
  const bar = rect(phone ? { left: 0, top: 660, width: 390, height: 60 } : { width: 0, height: 0 });
  const g = { innerWidth: phone ? 390 : 1366, innerHeight: phone ? 720 : 650, listeners: {} };
  const document = {
    body, head, createElement: (t) => { const e = el(t); made.push(e); return e; },
    querySelector: (s) => (s === '.hs-rail' ? rail : s === '.hs-bar' ? bar : s === '.hs-cap:not(#hs-welcome)' && caption ? rect(caption) : null)
  };
  new Function('window', 'document', 'location', 'localStorage', script)(
    { ...g, addEventListener: (t, fn) => { g.listeners[t] = fn; }, removeEventListener: (t) => { delete g.listeners[t]; }, get api() { return this.JRM_TIP; }, set JRM_TIP(v) { g.tip = v; } },
    document, { search, hash }, { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
  const region = body.children.find((c) => c.attrs.role === 'status');
  const all = (n) => [n, ...(n.children || []).flatMap(all)];
  return { g, store, body, made, region, card: () => region.children[0], text: () => all(region).map((n) => n.textContent).join(' '), buttons: () => all(region).filter((n) => n.tag === 'button') };
}

test('nothing shows on arrival; the tip appears at the first door and only once', () => {
  const p = page();
  assert.equal(p.text().trim(), '');
  assert.equal(p.store.size, 0);
  p.g.tip.show(); p.g.tip.show();
  assert.match(p.text(), /Use these floor numbers to jump to any room\./);
  assert.equal(p.region.children.length, 1);
  assert.equal(p.store.get('jrm-tour-v1'), '1');
  assert.deepEqual(p.buttons().map((b) => b.textContent), ['Got it']);
});

test('it takes no focus and Got it removes it for good', () => {
  const p = page(); p.g.tip.show();
  assert.ok(p.made.every((e) => e.focused === 0));
  p.buttons()[0].click();
  assert.equal(p.region.children.length, 0);
  p.g.tip.show();
  assert.equal(p.region.children.length, 0);
});

test('it goes away when a room opens', () => {
  const p = page(); p.g.tip.show(); p.g.tip.hide();
  assert.equal(p.region.children.length, 0);
});

test('a returning visitor, or one on a shared link, is not interrupted; ?tour=1 shows it again', () => {
  for (const o of [{ seen: true }, { hash: '#workshop' }, { hash: '#quick' }]) {
    const p = page(o); p.g.tip?.show();
    assert.ok(!p.region || p.region.children.length === 0, JSON.stringify(o));
  }
  const again = page({ seen: true, search: '?tour=1' }); again.g.tip.show();
  assert.equal(again.region.children.length, 1);
});

test('it sits beside the floor rail, or above the floor bar on a phone', () => {
  const wide = page(); wide.g.tip.show();
  assert.equal(wide.card().style.right, (1366 - 1300 + 4) + 'px');
  assert.equal(wide.card().style.top, '140px');
  const phone = page({ phone: true }); phone.g.tip.show();
  assert.equal(phone.card().style.bottom, (720 - 660 + 10) + 'px');
  assert.equal(phone.card().style.left, '16px');
});

test('reaching a door shows the tip and opening a room hides it', () => {
  globalThis.window = globalThis;
  const calls = [];
  globalThis.JRM_TIP = { show: () => calls.push('show'), hide: () => calls.push('hide') };
  globalThis.document = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null };
  const c = new (loadComponent('index.html'))();
  c.doorReached(-1); c.doorReached(2);
  assert.deepEqual(calls, ['show']);
  c.setBgInert(true); c.setBgInert(false);
  assert.deepEqual(calls, ['show', 'hide']);
  assert.match(html, /this\.doorReached\(at\)/);
});

test('the old tour is gone', () => {
  assert.doesNotMatch(html, /jt-spot|Skip tour|Show me around/);
});

test('on a phone it sits above the door caption, so it never covers the button there', () => {
  const caption = { left: 16, top: 460, width: 358, height: 180 };
  const p = page({ phone: true, caption }); p.g.tip.show();
  assert.equal(p.card().style.bottom, (720 - 460 + 10) + 'px');
  caption.top = 430; p.g.tip.show(); /* another floor, a longer caption */
  assert.equal(p.card().style.bottom, (720 - 430 + 10) + 'px');
  assert.equal(p.region.children.length, 1);
});
