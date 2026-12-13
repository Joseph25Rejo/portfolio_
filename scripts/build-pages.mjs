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
- [Projects and experience](${url('projects/')}): Plain pages, one per project, readable without JavaScript.
- [Résumé (PDF)](${url(l.resume)}): Current résumé.

## Projects

${p.projects.map((x) => `- [${x.name}](${url(`projects/${x.slug}/`)}): ${x.line} ${x.stack.join(', ')}.`).join('\n')}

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

/* ---------- the pages under /projects/ ---------- */
const resumeLink = (p, text) => `<a href="/${p.links.resume}" download="Joseph_Rejo_Mathew_Resume.pdf">${text}</a>`;
const sized = (x, w) => ({ src: `/projects/img/${x.slug}-${w}.webp`, w, h: Math.round((w * x.image.height) / x.image.width) });
const cover = (x, eager) => {
  const small = sized(x, 640), big = sized(x, 1280);
  return `<img class="cover" src="${small.src}" srcset="${small.src} 640w, ${big.src} 1280w" sizes="(max-width:860px) calc(100vw - 40px), 820px" width="${big.w}" height="${big.h}" alt="${esc(x.name)} screenshot"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
};
const items = (list) => `<ul>\n${list.map((v) => `<li>${esc(v)}</li>`).join('\n')}\n</ul>`;
const tags = (list) => `<ul class="tags">\n${list.map((v) => `<li>${esc(v)}</li>`).join('\n')}\n</ul>`;
const linkRow = (x) => {
  const links = [x.live && [x.live, 'Live demo'], x.repo && [x.repo, 'Code on GitHub'], x.doc && ['/' + x.doc.replace(/^\.\//, ''), 'Patent journal entry (PDF)']].filter(Boolean);
  return `<ul class="links">\n${links.map(([href, text]) => `<li><a href="${esc(href)}">${text}</a></li>`).join('\n')}\n</ul>`;
};
const crumbs = (trail) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(path) })) });

function shell(p, { path, title, description, image, data, body, others }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#120F0A">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url(path)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(p.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url(path)}">
<meta property="og:image" content="${url(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${data.map(ld).join('\n')}
<link rel="preload" href="/assets/fonts/CormorantGaramond-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/InstrumentSans-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/brand/favicon.ico" sizes="48x48">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<link rel="stylesheet" href="/projects/projects.css">
<script defer src="/assets/js/track.js"></script>
</head>
<body>
<header><nav class="wrap" aria-label="Site"><ul>
<li><a href="/">${esc(p.name)}</a></li>
<li><a href="/projects/">Projects</a></li>
<li><a href="/#workshop">3D Workshop</a></li>
<li>${resumeLink(p, 'Résumé (PDF)')}</li>
</ul></nav></header>
<main class="wrap">
${body}
</main>
<footer class="wrap">
<h2>${others.heading}</h2>
<ul class="links">
${others.list.map((x) => `<li><a href="/projects/${x.slug}/">${esc(x.name)}</a></li>`).join('\n')}
</ul>
<p>${esc(`${p.name}, ${p.headline.charAt(0).toLowerCase() + p.headline.slice(1)} at ${p.education.school}, ${p.city}. ${p.gradYear} batch. ${p.availability}`)}</p>
<ul class="links">
<li><a href="mailto:${p.links.email}">${p.links.email}</a></li>
<li><a href="${p.links.linkedin}">LinkedIn</a></li>
<li><a href="${p.links.github}">GitHub</a></li>
</ul>
</footer>
</body>
</html>
`;
}

function projectPage(p, x) {
  const path = `projects/${x.slug}/`, image = `projects/img/${x.slug}-og.jpg`;
  const description = `${x.name}, ${x.kind.toLowerCase()}, by ${p.name}. Built with ${x.stack.slice(0, 4).join(', ')}.`;
  return shell(p, {
    path, title: `${x.name}: ${x.kind.toLowerCase()} | ${p.name}`, description, image,
    data: [
      {
        '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: x.name, description: x.line, url: url(path), image: url(image),
        codeRepository: x.repo || undefined, keywords: x.stack.join(', '),
        [x.doc ? 'contributor' : 'author']: { '@type': 'Person', name: p.name, url: url('') }
      },
      crumbs([['Home', ''], ['Projects', 'projects/'], [x.name, path]])
    ],
    others: { heading: 'Other projects', list: p.projects.filter((o) => o !== x) },
    body: `<h1>${esc(x.name)}</h1>
<p class="kind">${esc(x.kind)}</p>
<p>${esc(x.line)}</p>
${linkRow(x)}
${cover(x, true)}
<h2>What it does</h2>
${items(x.features)}
<h2>My part</h2>
<p>${esc(x.part)}</p>
<h2>In numbers</h2>
${items(x.numbers)}
<h2>Built with</h2>
${tags(x.stack)}
<h2>Architecture</h2>
<a class="arch" href="/${x.arch.src}"><img src="/${x.arch.src}" width="${x.arch.width}" height="${x.arch.height}" alt="${esc(x.name)} system architecture diagram" loading="lazy" decoding="async"></a>`
  });
}

function overview(p, roles) {
  const job = roles[0];
  const description = `Work by ${p.name} (RVCE ${p.gradYear} batch): ${job.company} internship, ${p.projects.map((x) => x.name).join(', ')}.`;
  return shell(p, {
    path: 'projects/', title: `Projects and experience | ${p.name}, ${p.roles[0].toLowerCase()}, ${p.city}`, description, image: 'assets/og-image.jpg',
    data: [crumbs([['Home', ''], ['Projects', 'projects/']])],
    others: { heading: 'Each project on its own page', list: p.projects },
    body: `<h1>Projects and experience</h1>
<p>${esc(`${p.name}. ${p.headline}, ${p.city}, ${p.gradYear} batch.`)} ${resumeLink(p, 'Download the résumé')}.</p>
<h2>Experience</h2>
${roles.map((r) => `<article>
<h3>${esc(`${r.title}, ${r.company}`)}</h3>
<p class="kind">${esc(`${org(r)}. ${when(r)}.`)}</p>
<p>${esc(r.quick || r.short || r.summary)}</p>
${r.stack ? tags(r.stack) : ''}
</article>`).join('\n')}
<h2>Projects</h2>
${p.projects.map((x, i) => `<article>
<h3><a href="/projects/${x.slug}/">${esc(x.name)}</a></h3>
<p class="kind">${esc(x.kind)}</p>
${cover(x, false)}
<p>${esc(x.line)}</p>
${tags(x.stack)}
${linkRow(x)}
</article>`).join('\n')}`
  });
}

export function build(profile, experience) {
  const roles = experience.roles;
  let home = read('index.html').replace(/\r\n/g, '\n');
  home = fill(home, 'jsonld', homeData(profile));
  home = fill(home, 'noscript', fallback(profile, roles));
  return new Map([
    ['index.html', home],
    ['llms.txt', llms(profile, roles)],
    ['sitemap.xml', sitemap(['', 'projects/', ...profile.projects.map((x) => `projects/${x.slug}/`)])],
    ['projects/index.html', overview(profile, roles)],
    ...profile.projects.map((x) => [`projects/${x.slug}/index.html`, projectPage(profile, x)])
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
