/* the crawlable surfaces are written by scripts/build-pages.mjs from assets/data/, and committed */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { build, load } from '../scripts/build-pages.mjs';

const at = (f) => new URL('../' + f, import.meta.url);
const read = (f) => readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');
const { profile, experience } = load();
const jsonld = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('committed files match the generator', () => {
  const files = build(profile, experience);
  assert.ok(files.size >= 3);
  for (const [path, content] of files) {
    assert.ok(existsSync(at(path)), path + ' is missing: run node scripts/build-pages.mjs');
    assert.equal(read(path), content.replace(/\r\n/g, '\n'), path + ' differs: run node scripts/build-pages.mjs');
  }
});

test('markup is escaped', () => {
  const odd = structuredClone(profile);
  odd.projects[0].line = 'a <b> & "c"';
  odd.skills = [...odd.skills, '</script><b>&'];
  const html = build(odd, experience).get('index.html');
  assert.ok(html.includes('a &lt;b&gt; &amp; &quot;c&quot;'));
  assert.ok(!html.includes('a <b> & "c"'));
  const person = jsonld(html).find((b) => b['@type'] === 'ProfilePage').mainEntity;
  assert.ok(person.knowsAbout.includes('</script><b>&'));
});

test('the home page describes a profile page about a person', () => {
  const blocks = jsonld(read('index.html'));
  assert.deepEqual(blocks.map((b) => b['@type']), ['WebSite', 'ProfilePage']);
  const p = blocks[1].mainEntity;
  assert.equal(p['@type'], 'Person');
  assert.ok(p.knowsAbout.includes('Next.js'));
  assert.equal(p.alumniOf['@type'], 'EducationalOrganization');
  assert.ok(existsSync(at(new URL(p.image).pathname.slice(1))), p.image);
});

test('private lists include scripts', () => {
  assert.ok(read('.assetsignore').split('\n').includes('scripts'));
  assert.ok(JSON.parse(read('_routes.json')).include.includes('/scripts/*'));
});
