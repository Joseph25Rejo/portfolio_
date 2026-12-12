import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeDom } from './helpers/canvas.mjs';
import { loadComponent } from './helpers/dc.mjs';

fakeDom();
const { Scene } = await import('../vendor/three.module.min.js');
const shellModule = await import('../house/shell.js');
const kernel = () => ({ invalidate() {}, camera: null });

test('the house is built in steps, and in one go for the harness', () => {
  assert.equal(typeof shellModule.buildShellSteps, 'function');
  const scene = new Scene(), steps = shellModule.buildShellSteps(scene, kernel());
  const sizes = [];
  let r = steps.next();
  while (!r.done) { sizes.push(scene.children.length); r = steps.next(); }
  assert.ok(sizes.length >= 10, 'pauses (the exterior is the heaviest part and pauses inside too): ' + sizes.length);
  assert.ok(sizes[0] < scene.children.length, 'work is spread across the pauses');
  const whole = shellModule.buildShell(new Scene(), kernel());
  assert.deepEqual(Object.keys(r.value), Object.keys(whole));
  assert.equal(typeof whole.setDoorAngle, 'function');
});

test('the canvas stays hidden until the house is built', () => {
  const mount = readFileSync(new URL('../house/mount.js', import.meta.url), 'utf8');
  assert.match(mount, /export async function mountHouse/);
  assert.match(mount, /buildShellSteps/);
  assert.match(mount, /style\.opacity = '0'/);
  assert.match(mount, /style\.opacity = ''/);
});

/* the page, when the finished house arrives */
globalThis.window = globalThis;
const Page = loadComponent('index.html');
const sc = { scrollTop: 0, scrollTo() {} };
const controller = () => { const log = []; return { log, total: 12000, doorPx: (k) => 3800 + k * 1120, hearthPx: () => 2500, dispose: () => log.push('dispose'), setSignEnabled: (on) => log.push('sign ' + on) }; };
const page = () => {
  globalThis.document = { querySelector: () => null, getElementById: (id) => (id === 'hs-scroller' ? sc : null), querySelectorAll: () => [] };
  sc.scrollTop = 0;
  const c = new Page(); c._alive = true; c._timers = []; c.later = () => {}; c._d0 = 3400; c._px = 0; return c;
};

test('a floor asked for during the build is where the visitor lands', () => {
  const c = page(); c.goTo(2);
  c.adoptHouse(controller());
  assert.equal(sc.scrollTop, 3800 + 2 * 1120);
});

test('a room opened during the build keeps the sign off it', () => {
  const c = page(); c.state.room = 7; c.state.roomVis = true;
  const ctl = controller(); c.adoptHouse(ctl);
  assert.deepEqual(ctl.log, ['sign false']);
});

test('a house that arrives after the page has gone is thrown away', () => {
  const c = page(); c._alive = false;
  const ctl = controller(); c.adoptHouse(ctl);
  assert.deepEqual(ctl.log, ['dispose']);
  assert.equal(c._gl, undefined);
});

test('no controller means the poster', () => {
  const c = page(); let fell = 0; c.fallbackPoster = () => { fell++; };
  c.adoptHouse(null);
  assert.equal(fell, 1);
});

test('a font that fails to load during the build raises nothing, and the plaques are still redrawn', async () => {
  const dom = fakeDom();
  document.fonts = { load: () => Promise.reject(new Error('A network error occurred.')) };
  let changed = 0;
  const api = shellModule.buildShell(new Scene(), kernel());
  api.onChange = () => { changed++; };
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(changed, 1);
});
