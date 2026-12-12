import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeDom } from './helpers/canvas.mjs';
import { buildHall } from '../house/hall.js';
import { APO, D, HEARTH } from '../house/layout.js';

const dom = fakeDom();
const slabs = [], meshes = [];
const hall = buildHall({ add: (m) => meshes.push(m) }, { quad() {} }, { slab: (az, l0, l1, y0, y1, r0, r1) => slabs.push({ l0, l1, y0, y1, d0: APO - r1, d1: APO - r0 }) }, { invalidate() {} });

/* where a wall-facing plane sits, in the hearth's own terms: lat to the right, height, depth into the room */
const spot = (m) => {
  const e = m.matrix.elements, a = HEARTH.az * D, x = e[12], z = e[14];
  return { lat: -x * Math.cos(a) + z * Math.sin(a), y: e[13], d: APO - (x * Math.sin(a) + z * Math.cos(a)), w: m.geometry.parameters.width, h: m.geometry.parameters.height };
};
const planes = () => meshes.filter((m) => m.isMesh && !m.isInstancedMesh && m.geometry.type === 'PlaneGeometry').map(spot);
const painting = () => spot(hall.frame);

test('a wide painting hangs over the mantel', () => {
  const p = painting();
  assert.deepEqual([p.w, p.h, Math.round(p.y)], [170, 116, 300]);
  assert.ok(Math.abs(p.lat) < 1);
});

test('the photo is a small snapshot standing on the mantel, a little off centre', () => {
  const small = planes().filter((p) => p.w === 56 && p.h === 70);
  assert.equal(small.length, 1);
  const s = small[0];
  assert.equal(Math.round(s.y - s.h / 2), 135, 'stands on the shelf');
  assert.ok(Math.abs(s.lat) >= 5 && Math.abs(s.lat) <= 40, 'off centre: ' + s.lat);
  assert.ok(s.d > 30 && s.d < 64, 'on the shelf, clear of the chimney breast: ' + s.d);
  /* nothing else on the shelf runs into it */
  const clash = slabs.filter((b) => b.y0 === 135 && b.l1 > s.lat - 28 && b.l0 < s.lat + 28);
  assert.deepEqual(clash, []);
});

test('no name plate, no candlesticks, no clock', () => {
  assert.equal(dom.text(), '');
  const shelf = slabs.filter((b) => b.y0 >= 135 && b.y0 < 200 && b.d0 >= 30);
  assert.ok(!shelf.some((b) => b.l1 < -70 || b.l0 > 70), 'something still stands at the ends of the mantel');
  assert.ok(!shelf.some((b) => b.y1 === 196), 'candle flames');
});

test('the page greets by name and the card moves right on desktop', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /Hey, I'm Joseph</);
  assert.match(html, /Come in and get comfortable\. Then scroll on: the first door, by the staircase, is About\./);
  assert.match(html, /@media \(min-width:761px\)\{\s*\.hs-cap\.hs-welcome\{left:auto;right:clamp\(90px,8vw,150px\)\}/);
});
