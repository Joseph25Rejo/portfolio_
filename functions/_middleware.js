// Cloudflare Pages serves the whole repository and ignores .assetsignore, so the project's own files are turned
// away here. _routes.json sends only these paths (and /api/*) through functions; keep all three in step.
const PRIVATE = [
  '/tests', '/scripts', '/docs', '/.claude', '/.superpowers', '/.impeccable', '/Portfolio-4', '/node_modules', '/.wrangler', '/.git', '/.env', '/.dev.vars',
  '/PRODUCT.md', '/README.md', '/worker.js', '/wrangler.jsonc', '/.assetsignore', '/.gitignore',
  '/house.html', '/house', '/brand/preview.html', '/brand/preview', '/brand/brand.json', '/assets/people/source', '/assets/videos/Lume.mp4'
];
/* /house is the harness page, but everything under /house/ is the site's own 3D code */
const EXACT = ['/house'];

export function onRequest(context) {
  let path = new URL(context.request.url).pathname;
  try { path = decodeURIComponent(path); } catch (e) {}
  const hidden = path.startsWith('/.env') || PRIVATE.some((p) => path === p || (!EXACT.includes(p) && path.startsWith(p + '/')));
  return hidden ? new Response('Not found', { status: 404 }) : context.next();
}
