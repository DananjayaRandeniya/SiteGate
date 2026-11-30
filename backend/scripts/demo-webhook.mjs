import { createServer } from 'node:http';

const maxBytes = 16 * 1024;

createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    response.writeHead(204).end();
    return;
  }
  if (request.method !== 'POST' || request.url !== '/hook') {
    response.writeHead(404).end();
    return;
  }

  const chunks = [];
  let bytes = 0;
  let alert;
  try {
    for await (const chunk of request) {
      bytes += chunk.length;
      if (bytes <= maxBytes) chunks.push(chunk);
    }
    if (bytes > maxBytes) {
      response.writeHead(413).end();
      return;
    }
    alert = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    response.writeHead(400).end();
    return;
  }

  if (typeof alert?.alertId !== 'string' || typeof alert?.type !== 'string') {
    response.writeHead(400).end();
    return;
  }

  console.log(
    JSON.stringify({
      message: 'Alert received',
      alertId: alert.alertId,
      type: alert.type,
    }),
  );
  response.writeHead(204).end();
}).listen(4000, '0.0.0.0');
