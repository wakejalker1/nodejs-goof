const http = require('http');
const path = require('path');
const st = require('st');
const tap = require('tap');

const port = 0;
const publicPath = path.join(__dirname, '..', 'public');

tap.test('st blocks URL-encoded directory traversal', (t) => {
  const mount = st({ path: publicPath, url: '/public' });
  const server = http.createServer((req, res) => {
    if (!mount(req, res)) {
      res.statusCode = 404;
      res.end('Not found');
    }
  });

  server.listen(port, () => {
    const { port: listenPort } = server.address();
    const traversalUrl =
      'http://127.0.0.1:' +
      listenPort +
      '/public/%2e%2e/%2e%2e/%2e%2e/%2e%2e/%2e%2e/etc/passwd';

    http.get(traversalUrl, (res) => {
      t.equal(res.statusCode, 404, 'traversal request must not succeed');
      server.close(() => t.end());
    }).on('error', (err) => {
      server.close(() => t.fail(err));
    });
  });
});
