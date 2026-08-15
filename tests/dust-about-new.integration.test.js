const tap = require('tap');
const http = require('http');
const express = require('express');
const path = require('path');
const cons = require('consolidate');
require('dustjs-linkedin');
const dustHelpers = require('dustjs-helpers');
const utils = require('../utils');

cons.dust.helpers = dustHelpers;

const app = express();
app.engine('dust', cons.dust);
app.set('views', path.join(__dirname, '../views'));
app.set('view engine', 'dust');

app.get('/about_new', function (req, res) {
  var deviceContext = utils.normalizeDeviceQuery(req.query.device);

  return res.render('about_new.dust', {
    title: 'Patch TODO List',
    subhead: 'Vulnerabilities at their best',
    device: deviceContext.device,
    bodyStyle: deviceContext.bodyStyle,
  });
});

function request(pathname) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      http.get(`http://127.0.0.1:${port}${pathname}`, (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          server.close(() => resolve({ statusCode: res.statusCode, body }));
        });
      }).on('error', (err) => {
        server.close(() => reject(err));
      });
    });
  });
}

tap.test('about_new renders Desktop styling for valid device', async (t) => {
  const { statusCode, body } = await request('/about_new?device=Desktop');
  t.equal(statusCode, 200);
  t.match(body, /font-size: medium/);
  t.match(body, /Device string \(debug\): Desktop/);
});

tap.test('about_new ignores malicious array device payloads', async (t) => {
  const payload = encodeURIComponent("Desktop'-console.log('FrontendConf Was Here')-'");
  const { statusCode, body } = await request(`/about_new?device[]=${payload}`);
  t.equal(statusCode, 200);
  t.match(body, /font-size: x-large/);
  t.match(body, /Device string \(debug\): Mobile/);
});
