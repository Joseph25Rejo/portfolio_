import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeDom } from './helpers/canvas.mjs';
import { APO, D, DOORS, FRONT } from '../house/layout.js';

fakeDom();
const { Scene } = await import('../vendor/three.module.min.js');
const { buildShell } = await import('../house/shell.js');
const api = buildShell(new Scene(), { invalidate() {}, camera: null });

/* the wall trim's inner faces stand 6 proud of the wall: find their corners in the baked mesh */
const pos = api.meshes.shell.geometry.attributes.position;
const trim = [];
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
  for (let m = 0; m < 20; m++) {
    const a = m * 18 * D, rad = x * Math.sin(a) + z * Math.cos(a), lat = -x * Math.cos(a) + z * Math.sin(a);
    if (Math.abs(rad - (APO - 6)) < 0.05 && Math.abs(lat) <= 105 && [0, 18, 128, 136].some((h) => Math.abs(y - h) < 0.05)) trim.push({ az: m * 18, lat, y });
  }
}
const on = (az, y) => trim.filter((t) => t.az === az && Math.abs(t.y - y) < 0.05);

test('the ground floor has a skirting board and a dado rail', () => {
  for (const az of [18, 36, 144, 216]) for (const y of [0, 18, 128, 136]) assert.ok(on(az, y).length, `facet ${az} at ${y}`);
});

test('the trim stops short of the doors and the windows', () => {
  const clear = DOORS[0].az, front = FRONT.az;
  for (const az of [clear, front]) for (const y of [0, 18, 128, 136]) {
    assert.ok(on(az, y).length, `trim either side of the door on facet ${az}`);
    assert.deepEqual(on(az, y).filter((t) => Math.abs(t.lat) < 86.9), [], `facet ${az} crosses the doorway or its frame`);
  }
  for (const az of [72, 90, 108, 252, 270]) assert.deepEqual(on(az, 128).filter((t) => Math.abs(t.lat) < 90), [], `dado across the window on ${az}`);
});

test('the sconce glow is smaller and softer, so the brass reads inside it', () => {
  const { glow } = api.meshes;
  assert.equal(glow.geometry.parameters.width, 170);
  assert.ok(glow.material.opacity > 0.6 && glow.material.opacity < 0.75, String(glow.material.opacity));
});
