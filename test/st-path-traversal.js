var http = require('http');
var st = require('st');
var tap = require('tap');
var path = require('path');

var mount = st({ path: path.join(__dirname, '../public'), url: '/public' });
var server = http.createServer(function (req, res) {
  mount(req, res, function () {
    res.statusCode = 404;
    res.end('not found');
  });
});

server.listen(0, function () {
  var port = server.address().port;
  var traversalPath = '/public/%2e%2E/%2e%2E/%2e%2E/%2e%2E/%2e%2E/%2e%2E/etc/passwd';

  tap.test('st blocks URL-encoded directory traversal', function (t) {
    http.get('http://127.0.0.1:' + port + traversalPath, function (res) {
      t.equal(res.statusCode, 404, 'traversal request must not read files outside public/');
      res.resume();
      res.on('end', function () {
        server.close(t.end);
      });
    }).on('error', function (err) {
      server.close(function () {
        t.error(err);
      });
    });
  });
});
