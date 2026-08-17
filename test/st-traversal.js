'use strict';

const assert = require('assert');
const http = require('http');
const st = require('st');

const mount = st({ path: './public', url: '/public' });
const server = http.createServer((req, res) => {
  if (!mount(req, res)) {
    res.statusCode = 404;
    res.end('not found');
  }
});

function get(path) {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:3998' + path, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

server.listen(3998, async () => {
  try {
    const ok = await get('/public/about.html');
    assert.strictEqual(ok.status, 200);
    assert.ok(ok.body.includes('todo app'));

    const encodedTraversal = await get(
      '/public/%2e%2e/%2e%2e/%2e%2e/%2E%2E/%2e%2e/%2e%2e/%2e%2e/%2e%2e/%2e%2e/%2e%2e/%2e%2e/etc/passwd'
    );
    assert.notStrictEqual(encodedTraversal.status, 200);
    assert.ok(!encodedTraversal.body.includes('root:'));

    const literalTraversal = await get('/public/../../../etc/passwd');
    assert.notStrictEqual(literalTraversal.status, 200);
    assert.ok(!literalTraversal.body.includes('root:'));

    console.log('st directory traversal checks passed');
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
