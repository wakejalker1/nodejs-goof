const tap = require('tap');
const http = require('http');
const st = require('st');
const express = require('express');
const path = require('path');

tap.test('st static file server', (t) => {
  const app = express();
  app.use(st({ path: path.join(__dirname, '../public'), url: '/public' }));
  const server = http.createServer(app);

  t.beforeEach((done) => {
    server.listen(0, done);
  });

  t.afterEach((done) => {
    server.close(done);
  });

  t.test('serves files from the public directory', (t) => {
    const port = server.address().port;
    http.get(`http://127.0.0.1:${port}/public/about.html`, (res) => {
      t.equal(res.statusCode, 200);
      res.resume();
      t.end();
    }).on('error', t.threw);
  });

  t.test('blocks URL-encoded directory traversal', (t) => {
    const port = server.address().port;
    http.get(
      `http://127.0.0.1:${port}/public/%2e%2e/%2e%2e/%2e%2e/etc/passwd`,
      (res) => {
        t.not(res.statusCode, 200);
        res.resume();
        t.end();
      }
    ).on('error', t.threw);
  });

  t.end();
});
