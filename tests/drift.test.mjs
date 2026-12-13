/* the rooms keep their own copy of the project facts; this fails when they drift from assets/data/profile.js */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadComponent } from './helpers/dc.mjs';

globalThis.window = globalThis;
new Function(readFileSync(new URL('../assets/data/profile.js', import.meta.url), 'utf8'))();
const projects = window.JRM_PROFILE.projects;
const workshop = new (loadComponent('RoomWorkshop.dc.html'))().data();
const quick = new (loadComponent('RoomQuick.dc.html'))().renderVals().projects;
const find = (list, name) => { const p = list.find((x) => x.name === name); assert.ok(p, name + ' is missing'); return p; };

test('the four projects, in both rooms', () => {
  assert.deepEqual(projects.map((p) => p.slug).sort(), ['hatch', 'orion', 'parkngo', 'quarksfinance']);
  for (const list of [workshop, quick]) assert.deepEqual(list.map((p) => p.name).sort(), projects.map((p) => p.name).sort());
});

test('the Workshop states what the data states', () => {
  for (const p of projects) {
    const room = find(workshop, p.name);
    assert.deepEqual([room.kind, room.purpose, room.features, room.stack], [p.kind, p.line, p.features, p.stack], p.name);
    assert.deepEqual([room.live, room.repo, room.doc || ''], [p.live, p.repo, p.doc], p.name);
    assert.deepEqual([room.cover, room.arch], ['./' + p.image.src, './' + p.arch.src], p.name);
  }
});

test('Quick view links where the data links', () => {
  for (const p of projects) {
    const room = find(quick, p.name);
    assert.deepEqual([room.live, room.repo, room.doc], [p.live, p.repo, p.doc], p.name);
  }
});
