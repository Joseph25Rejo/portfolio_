/* opening a room door: the leaf swings away, a lit doorway stands behind it, and the visitor stops short of it */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeDom } from './helpers/canvas.mjs';
import { APO, D, DOORS, DOOR_OPEN, DOOR_STAND, doorMotion } from '../house/layout.js';

fakeDom();
const THREE = await import('../vendor/three.module.min.js');
const { buildShell } = await import('../house/shell.js');
const scene = new THREE.Scene();
const api = buildShell(scene, { invalidate() {}, camera: null });
const { shell, leaf, doorway } = api.meshes;

/* sideways from the middle of door k's opening, at distance `r` from the axis; only faces turned to the ray count */
function sideHit(mesh, k, side, r) {
  const d = DOORS[k], a = d.az * D;
  const from = new THREE.Vector3(Math.sin(a) * r, d.base + 150, Math.cos(a) * r);
  const dir = new THREE.Vector3(-Math.cos(a), 0, Math.sin(a)).multiplyScalar(side);
  scene.updateMatrixWorld(true);
  const hit = new THREE.Raycaster(from, dir).intersectObject(mesh)[0];
  return hit ? Math.round(hit.distance) : null;
}

test('with every door shut there is no doorway behind them, and nothing pokes out of the tower', () => {
  assert.equal(doorway.visible, false);
  const pos = shell.geometry.attributes.position;
  for (const d of DOORS) {
    const a = d.az * D;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const rad = x * Math.sin(a) + z * Math.cos(a), lat = -x * Math.cos(a) + z * Math.sin(a);
      /* (the garden, far beyond the wall, is in the same mesh) */
      if (rad < APO + 75 && Math.abs(lat) < 74 && y > d.base + 20 && y < d.base + 299) assert.ok(rad <= APO + 38.5, `door ${d.k}: ${rad.toFixed(0)}`);
    }
  }
});

test('the wall reveals around each opening face into it', () => {
  for (const d of DOORS) for (const side of [-1, 1]) assert.equal(sideHit(shell, d.k, side, APO + 15), 75, `door ${d.k} side ${side}`);
});

test('an open door has a doorway behind it with both side walls facing in, on every floor', () => {
  for (const d of DOORS) {
    api.setDoorAngle(d.k, DOOR_OPEN);
    assert.equal(doorway.visible, true);
    for (const side of [-1, 1]) for (const r of [APO + 40, APO + 140]) assert.equal(sideHit(doorway, d.k, side, r), 75, `door ${d.k} side ${side} at ${r}`);
    api.setDoorAngle(d.k, 0);
    assert.equal(doorway.visible, false);
  }
});

test('the open leaf swings away from the visitor and fits inside the doorway', () => {
  const free = new THREE.Vector3(), M = new THREE.Matrix4();
  for (const d of DOORS) {
    api.setDoorAngle(d.k, DOOR_OPEN);
    leaf.getMatrixAt(d.k, M); free.set(150, 150, 0).applyMatrix4(M);
    const rad = free.x * Math.sin(d.az * D) + free.z * Math.cos(d.az * D);
    assert.ok(rad > APO + 100, `door ${d.k} free edge at ${rad.toFixed(0)}`);
    scene.updateMatrixWorld(true);
    const back = new THREE.Box3().setFromObject(doorway);
    assert.ok(back.containsPoint(free.clone()), `door ${d.k} pokes through the doorway`);
    api.setDoorAngle(d.k, 0);
  }
});

test('the front door shows no room doorway', () => {
  api.setDoorAngle(7, -1.5);
  assert.equal(doorway.visible, false);
});

test('the door opens first, the visitor steps up, and never passes through', () => {
  assert.deepEqual(doorMotion(0), { walk: 0, swing: 0 });
  assert.deepEqual(doorMotion(1), { walk: 1, swing: 1 });
  assert.equal(doorMotion(0.7).swing, 1);
  assert.ok(doorMotion(0.35).swing > doorMotion(0.35).walk);
  assert.equal(doorMotion(2).walk, 1);
  assert.ok(DOOR_STAND >= 200 && DOOR_OPEN > 1);
});

test('the band round the outside of the tower does not cross a doorway floor', () => {
  for (const d of DOORS.slice(1)) {
    const a = d.az * D, r = APO + 34;
    scene.updateMatrixWorld(true);
    const hit = new THREE.Raycaster(new THREE.Vector3(Math.sin(a) * r, d.base + 50, Math.cos(a) * r), new THREE.Vector3(0, -1, 0)).intersectObject(shell)[0];
    assert.ok(!hit || hit.distance > 49, `door ${d.k}: something ${hit && (50 - hit.distance).toFixed(0)} above the floor`);
  }
});

test('nothing outside grows up through a doorway floor', () => {
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 289.5);
  for (const d of DOORS) {
    const a = d.az * D;
    for (let r = APO + 32; r <= APO + 168; r += 8) for (let lat = -72; lat <= 72; lat += 8) {
      ray.ray.origin.set(r * Math.sin(a) - lat * Math.cos(a), d.base + 290, r * Math.cos(a) + lat * Math.sin(a));
      const hit = ray.intersectObject(shell)[0];
      assert.ok(!hit, `door ${d.k}: something ${hit && (290 - hit.distance).toFixed(0)} above the floor, ${r - APO} beyond the wall`);
    }
  }
});

test('nothing outside lies level with a doorway floor, where the two would flicker', () => {
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 2);
  for (const d of DOORS) {
    const a = d.az * D;
    for (let r = APO + 31; r <= APO + 61; r += 3) for (const lat of [-60, -20, 20, 60]) {
      ray.ray.origin.set(r * Math.sin(a) - lat * Math.cos(a), d.base + 1.5, r * Math.cos(a) + lat * Math.sin(a));
      assert.ok(!ray.intersectObject(shell)[0], `door ${d.k}, ${r - APO} beyond the wall`);
    }
  }
});
