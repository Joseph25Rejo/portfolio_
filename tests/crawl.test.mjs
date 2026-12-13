/* what search engines are told to keep, drop and answer 404 for */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

/* _headers: an unindented line is a path pattern, the indented lines under it are its headers */
const rules = () => read('_headers').split('\n').reduce((all, line) => {
  if (!line.trim() || line.startsWith('#')) return all;
  if (/^\s/.test(line)) all.at(-1).headers.push(line.trim()); else all.push({ path: line.trim(), headers: [] });
  return all;
}, []);
const noindexed = (path) => rules().some((r) => r.headers.includes('X-Robots-Tag: noindex') && new RegExp('^' + r.path.replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$').test(path));

test('room files are noindex', () => {
  for (const path of ['/RoomQuick.dc', '/RoomQuick.dc.html', '/RoomExperience.dc']) assert.ok(noindexed(path), path);
  for (const path of ['/', '/projects/', '/assets/JOSEPH_FINAL_RESUME_2026.pdf']) assert.equal(noindexed(path), false, path);
});

test('the old résumé is noindex', () => assert.ok(noindexed('/assets/e347ca2a9ec4bb8d9925776a0b9444c4.pdf')));

test('404 page exists and links home', () => {
  const page = read('404.html');
  assert.match(page, /<meta name="robots" content="noindex">/);
  assert.match(page, /href="\/"/);
  /* it answers for any depth of address, so nothing on it may be relative */
  for (const [, url] of page.matchAll(/(?:href|src)="([^"]*)"/g)) assert.match(url, /^(\/|https:|mailto:)/, url);
});

test('robots does not block rooms', () => {
  for (const [, rule] of read('robots.txt').matchAll(/^Disallow:\s*(\S+)/gm)) assert.equal('/RoomQuick.dc'.startsWith(rule.replace(/\*.*$/, '')), false, rule);
});

/* url() in a stylesheet is relative to the stylesheet; the 404 page and the project pages rely on these */
test('every font in fonts.css exists', () => {
  const css = new URL('../assets/fonts/fonts.css', import.meta.url);
  const urls = [...read('assets/fonts/fonts.css').matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
  assert.ok(urls.length);
  for (const url of urls) assert.ok(existsSync(new URL(url, css)), url);
});
