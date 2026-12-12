/* the 3D house is only built once somebody is there to walk it */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from './helpers/dc.mjs';
await import('../assets/js/route.js');

const listeners = new Map();
globalThis.window = globalThis;
globalThis.addEventListener = (type, fn) => listeners.set(type, [...(listeners.get(type) || []), fn]);
globalThis.removeEventListener = (type, fn) => listeners.set(type, (listeners.get(type) || []).filter((f) => f !== fn));
globalThis.requestAnimationFrame = () => 0;
globalThis.cancelAnimationFrame = () => {};
globalThis.document = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, createElement: () => null, addEventListener() {}, removeEventListener() {} };
const Page = loadComponent('index.html');

const SIGNS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'];
const fire = (type) => [...(listeners.get(type) || [])].forEach((fn) => fn({ type }));
const waiting = () => SIGNS.reduce((n, t) => n + (listeners.get(t) || []).length, 0);

function mount({ search = '', hash = '' } = {}) {
  listeners.clear();
  globalThis.location = { pathname: '/', search, hash };
  const c = new Page(); let built = 0;
  c.initGL = () => { built++; };
  c.whenIdle = (fn) => fn();
  c.preloadRooms = c.hashOpen = () => {};
  c.later = () => {};
  c.componentDidMount();
  return { c, built: () => built };
}

test('a page nobody has touched builds no house', () => {
  const t = mount();
  assert.equal(t.built(), 0);
});

test('the first sign of a visitor builds it, once, and the listening stops', () => {
  for (const sign of SIGNS) {
    const t = mount();
    fire(sign);
    assert.equal(t.built(), 1, sign);
    assert.equal(waiting(), 0, sign);
    SIGNS.forEach(fire);
    assert.equal(t.built(), 1, sign);
  }
});

test('a shared link to a room builds the house straight away', () => {
  assert.equal(mount({ hash: '#workshop' }).built(), 1);
});

test('Quick view and the poster version are not woken by the pointer', () => {
  for (const o of [{ hash: '#quick' }, { search: '?gl=0' }]) {
    const t = mount(o);
    SIGNS.forEach(fire);
    assert.equal(t.built(), 0, JSON.stringify(o));
  }
});

test('leaving the page stops the listening', () => {
  const t = mount();
  t.c.componentWillUnmount();
  assert.equal(waiting(), 0);
});
