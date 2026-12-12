import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadComponent, tick } from './helpers/dc.mjs';

const events = [];
globalThis.window = globalThis;
globalThis.JRM_TRACK = { send: (...a) => events.push(a) };
globalThis.document = { querySelectorAll: () => [], getElementById: () => null };
globalThis.history = { replaceState() {}, pushState() {}, state: null };
globalThis.location = { hash: '', pathname: '/', search: '' };

const page = () => { const c = new (loadComponent('index.html'))(); c._timers = []; c.later = () => {}; c._fb = true; return c; };

test('opening the quick view and a room are recorded once each', () => {
  events.length = 0;
  const c = page();
  c.openQuick(); c.openQuick();
  assert.deepEqual(events, [['quick_view_open']]);
  events.length = 0;
  const d = page();
  d.openDoor(1); d.openDoor(1);
  assert.deepEqual(events, [['room_open', { room: 'workshop' }]]);
});

test('the contact form records a sent message and nothing about it', async () => {
  const Contact = loadComponent('RoomContact.dc.html');
  const submit = async (success) => {
    events.length = 0;
    globalThis.fetch = () => Promise.resolve(new Response(JSON.stringify({ success })));
    const c = new Contact();
    const fields = Object.fromEntries(['name', 'email', 'phone', 'message'].map((n) => [n, { value: 'private ' + n }]));
    c.renderVals().submit({ preventDefault() {}, target: { checkValidity: () => true, reset() {}, elements: fields } });
    await tick(); await tick(); await tick();
    return events.slice();
  };
  assert.deepEqual(await submit(true), [['contact_sent']]);
  assert.deepEqual(await submit(false), []);
});

test('the script is in the page head and tests stay out of the deploy', () => {
  const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.match(read('index.html').split('</head>')[0], /<script defer src="\.\/assets\/js\/track\.js"><\/script>/);
  const ignored = read('.assetsignore').split(/\r?\n/);
  for (const p of ['tests', 'docs', '.claude', '.superpowers']) assert.ok(ignored.includes(p), p);
});
