import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/http/app.js';

test('Build 4: event-to-booking API lifecycle', async (t) => {
  const server = createApp();
  await new Promise(resolve => server.listen(0, resolve));

  t.after(() => new Promise(resolve => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}`;

  async function request(path, method = 'GET', body, userId) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (userId) headers['x-user-id'] = userId;

    const response = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    const payload = await response.json();

    return {
      status: response.status,
      data: payload.data ?? payload
    };
  }

  const created = await request('/api/events', 'POST', {
    title: 'Build 4 Test Event',
    city: 'Lagos',
    venue: 'Test Arena',
    date: '2027-05-20T10:00:00Z'
  });

  assert.equal(created.status, 201);
  const eventId = created.data.id;

  const tierResult = await request(
    `/api/events/${eventId}/tiers`,
    'POST',
    { name: 'Regular', priceCents: 500000, quantity: 5 }
  );

  assert.equal(tierResult.status, 201, JSON.stringify({ event: created, tier: tierResult }));
  const tierId = tierResult.data.id;

  const published = await request(
    `/api/events/${eventId}/publish`,
    'POST'
  );
  assert.equal(published.status, 200);

  const bookingResult = await request('/api/bookings', 'POST', {
    eventId,
    tierId,
    quantity: 2
  }, 'user-001');

  assert.equal(bookingResult.status, 201);
  assert.equal(bookingResult.data.status, 'pending');

  const reference = bookingResult.data.reference;

  const paid = await request(
    `/api/bookings/${reference}/pay`,
    'POST',
    { paymentToken: 'tok_success' },
    'user-001'
  );

  assert.equal(paid.status, 200);
  assert.equal(paid.data.status, 'paid');

  const secondPayment = await request(
    `/api/bookings/${reference}/pay`,
    'POST',
    { paymentToken: 'tok_success' },
    'user-001'
  );

  assert.notEqual(secondPayment.status, 200);

  const otherUserPayment = await request(
    `/api/bookings/${reference}/pay`,
    'POST',
    { paymentToken: 'tok_success' },
    'user-002'
  );

  assert.equal(otherUserPayment.status, 403);
});


