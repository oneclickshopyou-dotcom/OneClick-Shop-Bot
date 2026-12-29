import serverless from 'serverless-http';
import { createApiApp } from '../../server/app.ts';

const app = createApiApp();

const baseHandler = serverless(app, {
  request: (req: { url?: string }, event: { rawUrl?: string; path?: string }) => {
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
  },
});

export const handler = baseHandler;
