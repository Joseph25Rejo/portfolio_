/* Cloudflare Pages ignores .assetsignore, so a function has to keep the project's own files off the site */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onRequest } from '../functions/_middleware.js';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ignored = read('.assetsignore').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const routes = JSON.parse(read('_routes.json'));

const PASSED = Symbol('passed on');
const visit = (path) => onRequest({ request: new Request('https://josephrm.pages.dev' + path), next: () => PASSED });
/* Pages only runs a function for paths in _routes.json; `*` stands for anything */
const routed = (path) => routes.include.some((r) => new RegExp('^' + r.replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$').test(path));

/* what each line of .assetsignore looks like as a request; .env* never reaches a deploy from git */
const asRequests = (entry) => {
  if (entry === '.env.*') return ['/.env.local'];
  if (['.gitignore', '.assetsignore', '.dev.vars', '.env'].includes(entry) || (/\.[a-z0-9]+$/i.test(entry) && !entry.startsWith('.'))) return ['/' + entry];
  return ['/' + entry + '/anything.txt']; /* a folder: only what is inside it can be served */
};

test('everything listed in .assetsignore answers 404', async () => {
  for (const path of ignored.flatMap(asRequests)) {
    assert.ok(routed(path), path + ' never reaches the function');
    assert.equal((await visit(path)).status, 404, path);
  }
});

test('the short forms Pages serves for .html files are blocked too', async () => {
  for (const path of ['/house', '/brand/preview']) {
    assert.ok(routed(path), path);
    assert.equal((await visit(path)).status, 404, path);
  }
});

test('the site itself is untouched, and most of it never runs the function', async () => {
  for (const path of ['/', '/index.html', '/RoomQuick.dc.html', '/house/shell.js', '/assets/videos/Lume-web.mp4', '/brand/favicon.svg', '/llms.txt']) {
    assert.equal(routed(path), false, path);
    assert.equal(await visit(path), PASSED, path);
  }
  assert.ok(routed('/api/github'), 'the API still runs');
  assert.equal(await visit('/api/github'), PASSED);
});
