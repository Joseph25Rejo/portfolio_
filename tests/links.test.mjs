/* the project pages are reached through Quick view: a real link in the page, the same button to a visitor */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadComponent } from './helpers/dc.mjs';
import { load } from '../scripts/build-pages.mjs';

globalThis.window = globalThis;
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const html = read('index.html');
const Page = loadComponent('index.html');

function click(props) {
  const c = new Page();
  let opened = 0, prevented = 0;
  c.openQuick = () => { opened++; };
  c.renderVals().quickLink({ button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, preventDefault: () => { prevented++; }, ...props });
  return [opened, prevented];
}

test('quick view control links to the overview', () => {
  const tag = html.match(/<a[^>]*id="hs-quick-btn"[^>]*>/);
  assert.ok(tag, 'no link with id hs-quick-btn');
  assert.match(tag[0], /href="\/projects\/"/);
  assert.match(tag[0], /class="hs-btn hs-btn-solid"/);
  assert.match(tag[0], /onClick="\{\{ quickLink \}\}"/);
  /* a button sizes itself by its border box; the link has to be told to */
  assert.match(tag[0], /style="[^"]*text-decoration:none[^"]*box-sizing:border-box/);
});

test('plain click opens Quick view', () => assert.deepEqual(click({}), [1, 1]));

test('modified click follows the link', () => {
  for (const props of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) assert.deepEqual(click(props), [0, 0], JSON.stringify(props));
});

test('Quick view links each project page', () => {
  const projects = new (loadComponent('RoomQuick.dc.html'))().renderVals().projects;
  const { profile } = load();
  assert.deepEqual(projects.map((p) => p.page).sort(), profile.projects.map((p) => `/projects/${p.slug}/`).sort());
  for (const p of projects) assert.ok(profile.projects.find((x) => x.name === p.name && p.page === `/projects/${x.slug}/`), p.name);
  assert.match(read('RoomQuick.dc.html'), /<a href="\{\{ p\.page \}\}">Project page/);
});
