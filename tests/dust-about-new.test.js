const tap = require('tap');
const utils = require('../utils');

tap.test('normalizeDeviceQuery allows Desktop', (t) => {
  const result = utils.normalizeDeviceQuery('Desktop');
  t.equal(result.device, 'Desktop');
  t.equal(result.isDesktop, true);
  t.end();
});

tap.test('normalizeDeviceQuery defaults unknown strings to Mobile', (t) => {
  const result = utils.normalizeDeviceQuery("Desktop'-require('child_process')-'");
  t.equal(result.device, 'Mobile');
  t.equal(result.isDesktop, false);
  t.end();
});

tap.test('normalizeDeviceQuery rejects array query values', (t) => {
  const result = utils.normalizeDeviceQuery(['Desktop']);
  t.equal(result.device, 'Mobile');
  t.equal(result.isDesktop, false);
  t.end();
});
