/* Writes the static, crawlable surfaces from assets/data/profile.js and experience.js.
   Run `node scripts/build-pages.mjs` after changing either, and commit the output: the deploy has no build step. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://josephrm.pages.dev';
const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');

export function load() {
  const window = {};
  for (const file of ['assets/data/profile.js', 'assets/data/experience.js']) new Function('window', read(file))(window);
  return { profile: window.JRM_PROFILE, experience: window.JRM_EXP };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (path) => ORIGIN + '/' + path.replace(/^\.?\//, '');
/* `<` is escaped so that no value can close the script block early */
const ld = (data) => '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const month = (v) => { const [y, m] = v.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; };
const when = (r) => month(r.start) + ' to ' + (r.end ? month(r.end) : 'present');
const org = (r) => (r.org ? r.org.replace(/<br\s*\/?>/gi, ', ') : '');

/* replace what stands between <!-- gen:NAME --> and <!-- /gen:NAME --> */
function fill(html, name, body) {
  const open = `<!-- gen:${name} -->`, close = `<!-- /gen:${name} -->`;
  const a = html.indexOf(open), b = html.indexOf(close);
  if (a < 0 || b < a) throw new Error('index.html has lost its gen:' + name + ' markers');
  return html.slice(0, a + open.length) + '\n' + body + '\n' + html.slice(b);
}

function homeData(p) {
  const e = p.education;
  return [
    ld({ '@context': 'https://schema.org', '@type': 'WebSite', name: p.name, alternateName: p.alternateNames.slice(0, 2), url: url('') }),
    ld({
      '@context': 'https://schema.org', '@type': 'ProfilePage', url: url(''),
      mainEntity: {
        '@type': 'Person', name: p.name, alternateName: p.alternateNames, url: url(''), image: url(p.portrait),
        jobTitle: p.roles[0], description: `${p.headline} at ${e.school}, ${p.city}, ${p.gradYear} batch.`,
        alumniOf: { '@type': 'EducationalOrganization', name: e.school },
        address: { '@type': 'PostalAddress', addressLocality: p.city, addressCountry: 'IN' },
        knowsAbout: p.skills,
        sameAs: [p.links.github, p.links.medium, p.links.instagram, p.links.linkedin]
      }
    })
  ].join('\n');
}

const projectLinks = (p) => [p.live && ['Live', p.live], p.repo && ['GitHub', p.repo], p.doc && ['Patent document', p.doc]].filter(Boolean);

function fallback(p, roles) {
  const e = p.education, l = p.links, job = roles[0];
  const contact = [['mailto:' + l.email, l.email], [l.linkedin, 'LinkedIn'], [l.github, 'GitHub'], [l.medium, 'Medium'], [l.instagram, 'Instagram'], ['./' + l.resume, 'Résumé (PDF)']]
    .map(([href, text]) => `<a href="${esc(href)}">${esc(text)}</a>`).join(' · ');
  return `<noscript>
<main style="font-family:Georgia,serif;max-width:720px;margin:0 auto;padding:32px 20px;color:#292925;background:#F4F0E8;line-height:1.6">
<h1>${esc(p.name)}</h1>
<p>${esc(`${p.headline} at ${e.school}, ${p.city}, ${p.gradYear} batch. ${job.title} at ${job.company}, ${when(job)}. ${p.availability}`)}</p>
<p>This site is an interactive 3D house and needs JavaScript. The same content in plain form:</p>
<p>${contact}</p>
<h2>Experience</h2>
${roles.map((r) => `<h3>${esc(`${r.title}, ${r.company} (${org(r)}), ${when(r)}`)}</h3>\n<p>${esc(r.quick || r.short || r.summary)}</p>`).join('\n')}
<h2>Projects</h2>
<ul>
${p.projects.map((x) => `<li><strong>${esc(x.name)}</strong>, ${esc(x.kind.toLowerCase())}. ${esc(x.line)} ${esc(x.stack.join(', '))}. ${projectLinks(x).map(([text, href]) => `<a href="${esc(href)}">${text}</a>`).join(' · ')}</li>`).join('\n')}
</ul>
<h2>Recognition</h2>
<ul>
${p.recognition.map((r) => `<li>${esc(r)}</li>`).join('\n')}
</ul>
<h2>Skills</h2>
<p>${esc(`Core stack: ${p.coreStack}. All of them: ${p.skills.join(', ')}.`)}</p>
<h2>Education</h2>
<p>${esc(`${e.degree}, ${e.school}, ${p.city}, ${e.start} to ${e.end}, CGPA ${e.cgpa}.`)}</p>
</main>
</noscript>`;
}

function llms(p, roles) {
  const e = p.education, l = p.links, job = roles[0];
  return `# ${p.name}

> Portfolio of ${p.name}: ${p.headline.charAt(0).toLowerCase() + p.headline.slice(1)} at ${e.school}, ${p.city}, ${p.gradYear} batch. ${job.title} at ${job.company}, ${when(job)}. ${p.availability} The site is an interactive 3D house and needs JavaScript; the links below give the same content in plain form.

Core stack: ${p.coreStack}.

## Site

- [Portfolio home](${url('')}): Interactive 3D house with rooms for experience, projects, study, writing and contact. A plain-HTML fallback is included in the page source.
- [Résumé (PDF)](${url(l.resume)}): Current résumé.

## Projects

${p.projects.map((x) => `- [${x.name}](${x.repo || x.live || url(x.doc)}): ${x.line} ${x.stack.join(', ')}.`).join('\n')}

## Profiles

- [GitHub](${l.github}): Source code and projects.
- [LinkedIn](${l.linkedin}): Professional profile.
- [Medium](${l.medium}): Articles.

## Optional

- [Sitemap](${url('sitemap.xml')})
`;
}

const sitemap = (paths) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${url(path)}</loc></url>`).join('\n')}
</urlset>
`;

export function build(profile, experience) {
  const roles = experience.roles;
  let home = read('index.html').replace(/\r\n/g, '\n');
  home = fill(home, 'jsonld', homeData(profile));
  home = fill(home, 'noscript', fallback(profile, roles));
  return new Map([
    ['index.html', home],
    ['llms.txt', llms(profile, roles)],
    ['sitemap.xml', sitemap([''])]
  ]);
}

/* keep each file's line endings as they are on disk */
function write(files) {
  for (const [path, content] of files) {
    const file = new URL(path, ROOT);
    let old = '';
    try { old = readFileSync(file, 'utf8'); } catch (e) {}
    mkdirSync(new URL('./', file), { recursive: true });
    writeFileSync(file, old.includes('\r\n') ? content.replace(/\n/g, '\r\n') : content);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { profile, experience } = load();
  const files = build(profile, experience);
  write(files);
  console.log('wrote ' + [...files.keys()].join(', '));
}
