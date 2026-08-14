const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const st = require('st');
const tap = require('tap');

tap.test('st blocks URL-encoded directory traversal (CVE-2014-3744)', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'st-public-'));
  fs.writeFileSync(path.join(root, 'about.html'), 'ok');

  const mount = st({ path: root, url: '/public' });
  const server = http.createServer((req, res) => {
    if (!mount(req, res)) {
      res.statusCode = 404;
      res.end();
    }
  });

  server.listen(0, () => {
    const { port } = server.address();
    const traversalPath =
      '/public/%2e%2e/%2e%2e/%2E%2E/%2e%2e/%2e%2e/%2e%2e/%2e%2e/%2e%2e/%2e%2e/%2e%2e/etc/passwd';

    http.get(`http://127.0.0.1:${port}${traversalPath}`, (res) => {
      t.equal(res.statusCode, 404, 'encoded ../ sequences must not escape the public root');
      res.resume();
      res.on('end', () => {
        server.close(() => {
          fs.rmSync(root, { recursive: true, force: true });
          t.end();
        });
      });
    }).on('error', (err) => {
      server.close(() => {
        fs.rmSync(root, { recursive: true, force: true });
        t.fail(err);
        t.end();
      });
    });
  });
});
