'use strict';
// The built packages: current, complete, and small enough for a prompt.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { build } = require('../scripts/build-adapters');

const ROOT = path.join(__dirname, '..');
const { version } = require('../package.json');

test('the packages in pancode/ are what the sources build', () => {
  assert.deepEqual(build({ check: true }), []);
});

test('versions agree', () => {
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, 'pancode/plugin/plugin.json'), 'utf8')).version, version);
  assert.match(fs.readFileSync(path.join(ROOT, 'pancode/extension/pancode-extension.yaml'), 'utf8'), new RegExp(`^version: ${version}$`, 'mu'));
  assert.match(fs.readFileSync(path.join(ROOT, 'CITATION.cff'), 'utf8'), new RegExp(`^version: "?${version}"?$`, 'mu'));
  assert.match(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8'), new RegExp(`^## \\[?${version}`, 'mu'));
});

test('every file an action or the skill names is in the plugin', () => {
  const plugin = path.join(ROOT, 'pancode/plugin');
  const skill = path.join(plugin, 'skills/panwrite');
  const texts = fs.readdirSync(skill, { recursive: true }).filter((name) => name.endsWith('.md')).map((name) => path.join(skill, name));
  for (const file of texts) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(!text.includes('{{'), `${file} has an open placeholder`);
    for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)\s]+)\)/gu)) if (!/figures\/|figure/u.test(link)) assert.ok(fs.existsSync(path.resolve(path.dirname(file), link)), `${file} links ${link}`);
  }
});
