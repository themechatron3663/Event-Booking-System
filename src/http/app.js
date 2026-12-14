
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import {
  dirname,
  extname,
  resolve,
  sep,
} from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRouter } from './router.js';

const projectRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../..'
);

const publicRoot = resolve(projectRoot, 'public');

const router = createRouter();

router.add('GET', '/health', () => ({
  status: 200,
  body: { status: 'ok' },
}));

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });

  response.end(JSON.stringify(body));
}

async function readJsonBody(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  const rawBody = Buffer.concat(chunks).toString('utf8');

  if (!rawBody.trim()) {
    return {};
  }

  return JSON.parse(rawBody);
}

async function serveStaticFile(pathname, response) {
  let decodedPath;

  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return false;
  }

  const relativePath =
    decodedPath === '/' ? 'index.html' : decodedPath.slice(1);

  const filePath = resolve(publicRoot, relativePath);

  if (
    filePath !== publicRoot &&
    !filePath.startsWith(publicRoot + sep)
  ) {
    return false;
  }

  try {
    const file = await readFile(filePath);
    const extension = extname(filePath).toLowerCase();

    response.writeHead(200, {
      'Content-Type':
        contentTypes[extension] ?? 'application/octet-stream',
    });

    response.end(file);
    return true;
  } catch {
    return false;
  }
}

export function createApp() {
  return createServer(async (request, response) => {
    try {
      const url = new URL(
        request.url,
        `http://${request.headers.host ?? 'localhost'}`
      );
      const body =
  request.method === 'GET' || request.method === 'HEAD'
    ? {}
    : await readJsonBody(request);
      const matchedRoute = router.match(
        request.method,
        url.pathname
      );

      if (matchedRoute) {
        const result = await matchedRoute.handler({
          request,
          params: matchedRoute.params,
          body,
        });

        sendJson(
          response,
          result?.status ?? 200,
          result?.body ?? {}
        );

        return;
      }

      if (url.pathname.startsWith('/api')) {
        sendJson(response, 404, {
          error: {
            code: 'NOT_FOUND',
            message: 'API route not found',
          },
        });
        return;
      }

      if (
        request.method === 'GET' &&
        await serveStaticFile(url.pathname, response)
      ) {
        return;
      }

      sendJson(response, 404, {
        error: {
          code: 'NOT_FOUND',
          message: 'Resource not found',
        },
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
            message: 'Request body contains invalid JSON',
          },
        });
        return;
      }

      const statusCode =
        error.code === 'INVALID_TRANSITION' ? 400 : 500;

      sendJson(response, statusCode, {
        error: {
          code: error.code ?? 'INTERNAL_ERROR',
          message:
            statusCode === 500
              ? 'An internal server error occurred'
              : error.message,
        },
      });
    }
  });
}
