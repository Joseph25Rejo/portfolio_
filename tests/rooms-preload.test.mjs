/* the rooms are fetched ahead, so opening one never waits on the network */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from './helpers/dc.mjs';

globalThis.window = globalThis;
const Page = loadComponent('index.html');
const ROOMS = ['About', 'Workshop', 'Experience', 'Study', 'Library', 'Gallery', 'Contact', 'Quick'].map((n) => `./Room${n}.dc.html`);

function fakeFetch(fail = () => false) {
  const asked = [];
  globalThis.fetch = (url) => {
    asked.push(url);
    return fail(url) ? Promise.reject(new Error('offline')) : Promise.resolve({ ok: !url.includes('Study'), blob: () => Promise.resolve(new Blob([url])) });
  };
  return asked;
}

test('every room is fetched once and handed to the page runtime', async () => {
  delete window.__resourceBlobs;
  const asked = fakeFetch((u) => u.includes('Gallery')), c = new Page();
  await c.preloadRooms();
  await c.preloadRooms();
  assert.deepEqual([...asked].sort(), [...ROOMS].sort());
  /* a failed or refused fetch leaves nothing behind, so the runtime asks again itself */
  assert.deepEqual(Object.keys(window.__resourceBlobs).sort(), ROOMS.filter((r) => !/Study|Gallery/.test(r)).sort());
  assert.equal(await window.__resourceBlobs['./RoomAbout.dc.html'].text(), './RoomAbout.dc.html');
});

test('the rooms named for fetching are the rooms the page imports', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.deepEqual([...page.matchAll(/<dc-import name="(Room\w+)"/g)].map((m) => `./${m[1]}.dc.html`).sort(), [...ROOMS].sort());
  assert.match(page, /this\.whenIdle\(\(\) => this\.preloadRooms\(\)\)/);
});
