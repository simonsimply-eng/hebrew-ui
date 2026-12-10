// Checks every dictionary and the site registry, so a contributor's typo is caught early.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createMatcher } = require('../extension/core/matcher.js');

const ext = path.join(__dirname, '..', 'extension');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ext, p), 'utf8'));
const registry = read('sites/sites.json');
const manifest = read('manifest.json');

test('every site has a valid dictionary and is covered by the manifest', () => {
  const matches = manifest.content_scripts[0].matches;
  for (const site of registry.sites) {
    assert.ok(site.id && site.name && site.hosts.length, 'site entry is complete: ' + site.id);
    assert.ok(fs.existsSync(path.join(ext, 'sites', site.dictionary)), 'dictionary exists: ' + site.dictionary);
    if (site.css) assert.ok(fs.existsSync(path.join(ext, 'sites', site.css)), 'css exists: ' + site.css);
    for (const host of site.hosts) {
      assert.ok(matches.includes('https://' + host + '/*'), 'manifest content script matches ' + host);
      assert.ok(manifest.host_permissions.includes('https://' + host + '/*'), 'manifest permission for ' + host);
    }
  }
});

test('keep patterns are valid regular expressions', () => {
  for (const src of registry.keep) assert.doesNotThrow(() => new RegExp(src));
  for (const site of registry.sites) for (const src of site.keep || []) assert.doesNotThrow(() => new RegExp(src));
});

for (const site of registry.sites) {
  test('dictionary ' + site.dictionary + ': entries are well formed', () => {
    const dict = read('sites/' + site.dictionary);
    const entries = Object.entries(dict).filter(([k]) => !k.startsWith('_'));
    assert.ok(entries.length >= 30, 'has a useful number of entries');
    for (const [en, he] of entries) {
      assert.equal(typeof he, 'string', en);
      assert.ok(he.trim(), 'translation is not empty: ' + en);
      assert.ok(/[֐-׿]/.test(he), 'translation contains Hebrew: ' + en);
      assert.equal(en, en.trim(), 'no stray spaces around: ' + en);
      const inEn = (en.match(/\{\w+\}/g) || []).sort().join();
      const inHe = (he.match(/\{\w+\}/g) || []).sort().join();
      assert.equal(inHe, inEn, 'same {placeholders} on both sides: ' + en);
    }
    const m = createMatcher(dict, { keep: registry.keep.concat(site.keep || []) });
    for (const [en] of entries) {
      if (/\{\w+\}/.test(en)) continue;
      assert.notEqual(m.translate(en), null, 'entry is reachable (not blocked by a keep pattern): ' + en);
    }
  });
}
