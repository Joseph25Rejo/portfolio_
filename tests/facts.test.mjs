/* the facts a recruiter searches by are stated, and every surface states them the same way */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const gradYear = '2027';
const lumeTitle = 'Founding Engineer (internship)';
const SURFACES = ['index.html', 'RoomAbout.dc.html', 'RoomQuick.dc.html', 'RoomWorkshop.dc.html', 'RoomGallery.dc.html', 'assets/data/experience.js', 'llms.txt'];

const html = read('index.html');
const hero = html.slice(html.indexOf('<div id="hs-hero"'), html.indexOf('<!-- Welcome'));
const noscript = html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>'));
const meta = (re) => html.match(re)[1];
const description = meta(/<meta name="description" content="([^"]*)"/);

test('graduation year is stated', () => {
  for (const [where, text] of Object.entries({ hero, noscript, description, 'llms.txt': read('llms.txt') })) assert.ok(text.includes(gradYear), where);
  assert.match(hero, />2027 batch\. Open to internships and full-time roles\.</);
});

test('the description names the role, city, batch and stack, and fits a search result', () => {
  for (const word of ['full stack developer', 'Bengaluru', gradYear, 'Next.js', 'Node.js', 'MongoDB']) assert.ok(description.toLowerCase().includes(word.toLowerCase()), word);
  assert.ok(description.length < 160, description.length + ' characters');
  assert.equal(meta(/<meta property="og:description" content="([^"]*)"/), description);
  assert.equal(meta(/<meta name="twitter:description" content="([^"]*)"/), description);
});

test('one Lume title everywhere', () => {
  for (const file of SURFACES) {
    const text = read(file);
    for (const m of text.matchAll(/founding[ -]engineer/gi)) assert.equal(text.slice(m.index, m.index + lumeTitle.length), lumeTitle, file + ': ' + text.slice(m.index - 40, m.index + 60));
  }
  assert.ok(read('assets/data/experience.js').includes(lumeTitle));
});

test('Lume reads as an internship that has ended, on a team of two', () => {
  globalThis.window = globalThis;
  new Function(read('assets/data/experience.js'))();
  const lume = window.JRM_EXP.roles.find((r) => r.id === 'lume');
  assert.deepEqual([lume.start, lume.end, lume.title], ['2026-06', '2026-10', lumeTitle]);
  for (const text of [noscript, read('RoomAbout.dc.html'), lume.summary]) assert.match(text, /one of two developers, alongside the CTO/i);
  assert.doesNotMatch(noscript, /to present/);
  assert.doesNotMatch(read('RoomAbout.dc.html'), />Now</);
  assert.doesNotMatch(read('RoomGallery.dc.html'), /Currently/);
  assert.doesNotMatch(html, /"worksFor"/);
});

test('education has an expected end, and WhiteHack one date', () => {
  for (const file of ['index.html', 'RoomAbout.dc.html']) assert.ok(read(file).includes('Aug 2023 to Jul 2027 (expected)'), file);
  for (const file of SURFACES) assert.doesNotMatch(read(file), /August 2025/, file);
});
