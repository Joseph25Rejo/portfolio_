import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent, tick } from './helpers/dc.mjs';

globalThis.window = globalThis;
const Quick = loadComponent('RoomQuick.dc.html');

async function mounted(fetchImpl) {
  globalThis.fetch = fetchImpl;
  const c = new Quick();
  c.componentDidMount?.();
  await tick(); await tick();
  return c.renderVals().gh;
}
const reply = (body, status = 200) => () => Promise.resolve(new Response(body, { status }));

test('shows the GitHub contribution total', async () => {
  const asked = [];
  const gh = await mounted((u) => { asked.push(u); return reply('{"total":1185}')(); });
  assert.deepEqual(asked, ['/api/github']);
  assert.equal(gh, '1,185 GitHub contributions in the last year');
});

test('shows no line when /api/github cannot be trusted', async () => {
  assert.equal(await mounted(reply('not found', 404)), '', '404');
  assert.equal(await mounted(reply('<html>', 200)), '', 'not JSON');
  assert.equal(await mounted(reply('{}')), '', 'no total');
  assert.equal(await mounted(reply('{"total":"1185"}')), '', 'total as text');
  assert.equal(await mounted(reply('{"total":0}')), '', 'zero');
  assert.equal(await mounted(() => Promise.reject(new Error('offline'))), '', 'offline');
});
