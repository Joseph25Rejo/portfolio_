/* one crawlable page per project, and /projects/ as the static form of the quick view */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build, load } from '../scripts/build-pages.mjs';

const { profile, experience } = load();
const files = build(profile, experience);
const slugs = profile.projects.map((p) => p.slug);
const paths = ['projects/index.html', ...slugs.map((s) => `projects/${s}/index.html`)];
const page = (path) => { assert.ok(files.has(path), path + ' is not generated'); return files.get(path); };
const at = (p) => new URL('../' + p.replace(/^\//, ''), import.meta.url);
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const one = (html, re) => { const found = all(html, re); assert.equal(found.length, 1, String(re)); return found[0]; };
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const ld = (html) => all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((j) => JSON.parse(j));

test('each page has one h1, its own title and description, and a self canonical', () => {
  const titles = new Set(), descriptions = new Set();
  for (const path of paths) {
    const html = page(path);
    assert.equal(all(html, /<h1[\s>]()/g).length, 1, path);
    titles.add(one(html, /<title>([^<]+)<\/title>/g));
    const d = one(html, /<meta name="description" content="([^"]+)"/g);
    assert.ok(d.length < 160, path + ': ' + d.length);
    descriptions.add(d);
    assert.equal(one(html, /<link rel="canonical" href="([^"]+)"/g), 'https://josephrm.pages.dev/' + path.replace('index.html', ''));
    assert.ok(!html.includes('{{'), path);
  }
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
});

test('a project page states its stack and part as text, with search data', () => {
  for (const p of profile.projects) {
    const html = page(`projects/${p.slug}/index.html`), words = text(html);
    for (const s of [p.name, ...p.stack, ...p.features, ...p.numbers]) assert.ok(words.includes(s), p.slug + ': ' + s);
    const data = ld(html), code = data.find((d) => d['@type'] === 'SoftwareSourceCode'), crumbs = data.find((d) => d['@type'] === 'BreadcrumbList');
    assert.equal(code.name, p.name);
    assert.equal(code.codeRepository, p.repo || undefined);
    assert.deepEqual(crumbs.itemListElement.map((i) => i.name), ['Home', 'Projects', p.name]);
  }
});

test('every page links the house, the Workshop, the résumé and the other projects', () => {
  for (const path of paths) {
    const links = all(page(path), /<a [^>]*href="([^"]+)"/g);
    for (const href of ['/', '/#workshop', '/assets/JOSEPH_FINAL_RESUME_2026.pdf']) assert.ok(links.includes(href), path + ' -> ' + href);
    for (const slug of slugs) if (!path.includes('/' + slug + '/')) assert.ok(links.includes(`/projects/${slug}/`), path + ' -> ' + slug);
  }
});

test('images say what they are and how big, and every local file exists', () => {
  for (const path of paths) {
    const html = page(path);
    for (const img of all(html, /(<img [^>]*>)/g)) for (const attr of ['alt="[^"]+"', 'width="\\d+"', 'height="\\d+"']) assert.match(img, new RegExp(attr), path + ' ' + img);
    const urls = [...all(html, /(?:href|src)="(\/[^"#?]*)/g), ...all(html, /srcset="([^"]+)"/g).flatMap((s) => s.split(',').map((x) => x.trim().split(' ')[0]))];
    for (const u of urls) if (/\.[a-z0-9]+$/.test(u)) assert.ok(existsSync(at(u)), path + ': ' + u);
  }
});

test('the only script is analytics: no React, no Three.js', () => {
  for (const path of paths) assert.deepEqual(all(page(path), /<script[^>]* src="([^"]+)"/g), ['/assets/js/track.js'], path);
});

test('the overview puts Lume above the projects', () => {
  const words = text(page('projects/index.html'));
  const lume = words.indexOf('Founding Engineer (internship)');
  assert.ok(lume > 0);
  assert.match(words, /One of two developers, alongside the CTO/);
  assert.ok(lume < words.indexOf('QuarksFinance'));
});

test('ORION is an application that was filed, never a granted patent', () => {
  const words = text(page('projects/orion/index.html'));
  assert.match(words, /patent application/i);
  assert.match(words, /not yet granted/);
  assert.doesNotMatch(words, /patented|granted patent|patent holder/i);
});

test('the sitemap lists the home page, the overview and every project', () => {
  assert.deepEqual(all(files.get('sitemap.xml'), /<loc>([^<]+)<\/loc>/g), ['', 'projects/', ...slugs.map((s) => `projects/${s}/`)].map((p) => 'https://josephrm.pages.dev/' + p));
});

test('the stylesheet the pages ask for is there', () => assert.ok(readFileSync(at('projects/projects.css'), 'utf8').length));

/* LinkedIn and several chat apps do not show a WebP preview */
test('a shared link previews with a JPEG or PNG of the stated size', () => {
  for (const path of paths) {
    const html = page(path), image = one(html, /<meta property="og:image" content="https:\/\/josephrm\.pages\.dev\/([^"]+)"/g);
    assert.match(image, /\.(jpg|png)$/, path);
    assert.ok(existsSync(at(image)), image);
    assert.ok(Number(one(html, /<meta property="og:image:width" content="(\d+)"/g)) >= 1200, path);
    assert.ok(Number(one(html, /<meta property="og:image:height" content="(\d+)"/g)) >= 600, path);
  }
});

test('odd characters in a stack stay text on a project page', () => {
  const odd = structuredClone(profile);
  odd.projects[0].stack = ['</script><b>&"'];
  const html = build(odd, experience).get('projects/quarksfinance/index.html');
  assert.ok(!html.includes('</script><b>'));
  assert.ok(ld(html).find((d) => d['@type'] === 'SoftwareSourceCode').keywords.includes('</script><b>'));
});
