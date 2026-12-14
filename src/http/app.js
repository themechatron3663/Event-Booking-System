import { openApiDocument } from './openapi.js';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createRouter } from './router.js';
import { MemoryRepository } from '../repositories/memory.js';
import { EventService } from '../services/eventService.js';
import { BookingService } from '../services/bookingService.js';
import { MockPaymentGateway } from '../lib/mockPaymentGateway.js';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const publicRoot = resolve(projectRoot, 'public');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8'
  });
  response.end(JSON.stringify(body));
}

async function readJsonBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);

  if (!chunks.length) return {};

  const raw = Buffer.concat(chunks).toString('utf8');
  return raw.trim() ? JSON.parse(raw) : {};
}

function errorResult(error) {
  const status = {
    VALIDATION_ERROR: 400,
    INVALID_TRANSITION: 400,
    INSUFFICIENT_INVENTORY: 409,
    SOLD_OUT: 409,
    NOT_FOUND: 404,
    FORBIDDEN: 403
  }[error.code] ?? 500;

  return {
    status,
    body: {
      error: {
        code: error.code ?? 'INTERNAL_ERROR',
        message: status === 500
          ? 'An internal server error occurred'
          : error.message
      }
    }
  };
}

export function createApp(options = {}) {
  const repository = options.repository ?? new MemoryRepository();
  const gateway = options.paymentGateway ?? new MockPaymentGateway();
  const events = new EventService(repository);
  const bookings = new BookingService(repository, gateway);
  const router = createRouter();

  router.add('GET', '/health', () => ({
    status: 200,
    body: { status: 'ok' }
  }));

  router.add('GET', '/openapi.json', () => ({
  status: 200,
  body: openApiDocument
}));

  router.add('POST', '/api/events', async ({ body }) => ({
    status: 201,
    body: { data: await events.createEvent(body) }
  }));

  router.add('POST', '/api/events/:id/tiers', async ({ params, body }) => ({
    status: 201,
    body: { data: await events.addTier(params.id, body) }
  }));

  router.add('POST', '/api/events/:id/publish', async ({ params }) => ({
    status: 200,
    body: { data: await events.publishEvent(params.id) }
  }));

  router.add('GET', '/api/events', async ({ request }) => {
    const url = new URL(request.url, 'http://localhost');
    const query = Object.fromEntries(url.searchParams);

    if (query.maxPriceCents !== undefined) {
      query.maxPriceCents = Number(query.maxPriceCents);
    }

    if (query.onlyAvailable !== undefined) {
      if (!['true', 'false'].includes(query.onlyAvailable)) {
        throw Object.assign(new Error('onlyAvailable must be true or false'), {
          code: 'VALIDATION_ERROR'
        });
      }
      query.onlyAvailable = query.onlyAvailable === 'true';
    }

    const sortBy = query.sortBy ?? 'date';
    delete query.sortBy;

    return {
      status: 200,
      body: { data: await events.listEvents({ ...query, sortBy }) }
    };
  });

  router.add('POST', '/api/bookings', async ({ request, body }) => ({
    status: 201,
    body: {
      data: await bookings.createBooking({
        ...body,
        userId: request.headers['x-user-id']
      })
    }
  }));

  router.add('POST', '/api/bookings/:reference/pay', async ({ request, params, body }) => ({
    status: 200,
    body: {
      data: await bookings.payBooking(
        params.reference,
        request.headers['x-user-id'],
        body.paymentToken
      )
    }
  }));

  router.add('POST', '/api/bookings/:reference/cancel', async ({ request, params }) => ({
    status: 200,
    body: {
      data: await bookings.cancelBooking(
        params.reference,
        request.headers['x-user-id']
      )
    }
  }));

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host ?? 'localhost'}`);
      if (request.method === 'GET' && url.pathname === '/docs') {
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8'
  });

  response.end(`<!doctype html>
<html>
<head>
  <title>Event Booking API</title>
</head>
<body>
  <h1>Event Booking System API</h1>
  <p>API documentation</p>
  <a href="/openapi.json">View OpenAPI JSON</a>
</body>
</html>`);

  return;
}
      const body = ['GET', 'HEAD'].includes(request.method)
        ? {}
        : await readJsonBody(request);

      const matched = router.match(request.method, url.pathname);

      if (matched) {
        const result = await matched.handler({
          request,
          params: matched.params,
          body
        });

        sendJson(response, result?.status ?? 200, result?.body ?? {});
        return;
      }

      if (url.pathname.startsWith('/api')) {
        sendJson(response, 404, {
          error: { code: 'NOT_FOUND', message: 'API route not found' }
        });
        return;
      }

      if (request.method === 'GET') {
        const relative = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
        const path = resolve(publicRoot, relative);

        if (path.startsWith(publicRoot + sep) || path === publicRoot) {
          try {
            const file = await readFile(path);
            sendJson(response, 200, {
              message: 'Static file available',
              contentType: contentTypes[extname(path)] ?? 'application/octet-stream'
            });
            return;
          } catch {}
        }
      }

      sendJson(response, 404, {
        error: { code: 'NOT_FOUND', message: 'Resource not found' }
      });
    } catch (error) {
      if (response.headersSent) {
        response.destroy();
        return;
      }

      if (error instanceof SyntaxError) {
        sendJson(response, 400, {
          error: {
            code: 'INVALID_JSON',
            message: 'Request body contains invalid JSON'
          }
        });
        return;
      }

      const result = errorResult(error);
      sendJson(response, result.status, result.body);
    }
  });

  server.repository = repository;
  return server;
}

