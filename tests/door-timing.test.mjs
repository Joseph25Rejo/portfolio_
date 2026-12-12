/* how long the page takes over opening and closing a room door */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from './helpers/dc.mjs';
await import('../assets/js/route.js');

globalThis.window = globalThis;
globalThis.location = { pathname: '/', search: '', hash: '' };
globalThis.history = { state: null, pushState() {}, replaceState() {}, back() {} };
globalThis.document = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, addEventListener() {}, removeEventListener() {} };
const Page = loadComponent('index.html');

function setup() {
  const c = new Page(); const timers = [];
  c._timers = []; c._fb = false; c._px = c._u = 1; c._d0 = 3400; c.later = (fn, ms) => timers.push({ fn, ms });
  return { c, timers };
}

test('one move of about 1.2 seconds, then the room', () => {
  const { c, timers } = setup();
  c.openDoor(1);
  const wait = timers[0].ms;
  timers.shift().fn();
  const a = c._anim;
  assert.equal(a.from, 0);
  assert.equal(a.to, 1);
  assert.ok(wait + a.dur >= 900 && wait + a.dur <= 1250, `${wait} + ${a.dur}`);
  c._anim = null; a.done();
  assert.equal(c._anim, null, 'no second stage');
  assert.equal(c.state.room, 1);
  assert.equal(c.state.roomVis, true);
});

test('closing is a quick pull back', () => {
  const { c } = setup();
  c.state = { ...c.state, openK: 1, room: 1, roomVis: true };
  c._dolly = 1;
  c.retreat();
  assert.equal(c._anim.to, 0);
  assert.ok(c._anim.dur <= 800, String(c._anim.dur));
});

test('the light comes up through the doorway during the last part of the move', () => {
  const { c } = setup();
  assert.equal(c.flashAt(0), 0);
  assert.equal(c.flashAt(0.6), 0);
  assert.ok(c.flashAt(0.8) > 0.3 && c.flashAt(0.8) < 0.7);
  assert.equal(c.flashAt(1), 1);
});
