import test from 'node:test';
import assert from 'node:assert/strict';
await import('../assets/js/route.js');
const { parse, onPop } = globalThis.JRM_ROUTE;

test('parse', () => {
  assert.equal(parse('#quick'), 'quick');
  assert.equal(parse('#entrance'), 0);
  assert.equal(parse('#landing'), 6);
  assert.equal(parse(''), null);
  assert.equal(parse('#nope'), null);
});

test('onPop', () => {
  assert.deepEqual(onPop(1, null), { do: 'close' });
  assert.deepEqual(onPop(null, 1), { do: 'open', target: 1 });
  assert.deepEqual(onPop(1, 'quick'), { do: 'switch', target: 'quick' });
  assert.deepEqual(onPop(1, 1), { do: 'none' });
  assert.deepEqual(onPop(null, null), { do: 'none' });
});
