import serverless from 'serverless-http';
import { createApiApp } from '../../server/app.ts';

const app = createApiApp();

interface ServerlessEvent {
  rawUrl?: string;
  path?: string;
  body?: string | Buffer | null;
  isBase64Encoded?: boolean;
}

const baseHandler = serverless(app, {
  request: (req: { url?: string; rawBody?: Buffer }, event: ServerlessEvent) => {
    const incomingUrl = req.url || '';
    if (incomingUrl.startsWith('/.netlify/functions/api')) {
      const rewritten = incomingUrl.replace('/.netlify/functions/api', '/api');
      req.url = rewritten || '/api';
    } else if (
      event.path &&
      !incomingUrl.startsWith('/api') &&
      event.path.startsWith('/.netlify/functions/api')
    ) {
      const qIndex = incomingUrl.indexOf('?');
      const query = qIndex >= 0 ? incomingUrl.slice(qIndex) : '';
      req.url = event.path.replace('/.netlify/functions/api', '/api') + query;
    }

    // Preserve exact incoming payload bytes from Netlify so Meta X-Hub-Signature-256 HMAC matches.
    if (event.body && !req.rawBody) {
      if (Buffer.isBuffer(event.body)) {
        req.rawBody = event.body;
      } else if (typeof event.body === 'string') {
        req.rawBody = Buffer.from(event.body, event.isBase64Encoded ? 'base64' : 'utf8');
      }
    }
  },
});

export const handler = baseHandler;
