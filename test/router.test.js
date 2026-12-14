
import test from 'node:test';
import assert from 'node:assert/strict';

import { createRouter } from '../src/http/router.js';

test('matches a registered route', () => {
  const router = createRouter();
  const handler = () => 'success';

  router.add('GET', '/health', handler);

  const result = router.match('GET', '/health');

  assert.equal(result.handler, handler);
  assert.deepEqual(result.params, {});
});

test('matches dynamic route parameters', () => {
  const router = createRouter();
  const handler = () => 'event';

  router.add('GET', '/api/events/:eventId', handler);

  const result = router.match('GET', '/api/events/123');

  assert.equal(result.handler, handler);
  assert.deepEqual(result.params, { eventId: '123' });
});

test('matches HTTP methods without case sensitivity', () => {
  const router = createRouter();
  const handler = () => 'success';

  router.add('GET', '/health', handler);

  assert.equal(router.match('get', '/health').handler, handler);
});

test('returns null for an unknown route', () => {
  const router = createRouter();

  assert.equal(router.match('GET', '/missing'), null);
});

test('does not match a different HTTP method', () => {
  const router = createRouter();

  router.add('GET', '/health', () => 'success');

  assert.equal(router.match('POST', '/health'), null);
});
