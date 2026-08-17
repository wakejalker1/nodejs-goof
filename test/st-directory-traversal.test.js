'use strict';

const http = require('http');
const express = require('express');
const st = require('st');
const tap = require('tap');

function request(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

tap.test('st blocks URL-encoded directory traversal (CWE-22)', (t) => {
  const app = express();
  app.use(st({ path: './public', url: '/public' }));
  const server = http.createServer(app);

  server.listen(0, async () => {
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      const normal = await request(`${base}/public/about.html`);
      t.equal(normal.status, 200, 'serves files under public');

      const traversal = await request(
        `${base}/public/%2e%2e/%2e%2e/%2e%2e/%2e%2e/%2e%2e/etc/passwd`
      );
      t.notEqual(traversal.status, 200, 'blocks encoded traversal');
      t.equal(traversal.body.includes('root:'), false, 'does not leak /etc/passwd');
    } finally {
      server.close();
      t.end();
    }
  });
});
