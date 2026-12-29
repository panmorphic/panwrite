'use strict';
// The plugin as agents install it: current, complete, and within the Agent Plugins standard.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { build } = require('../scripts/build');

const at = (...parts) => path.join(__dirname, '..', ...parts);
const read = (...parts) => fs.readFileSync(at(...parts), 'utf8');
const { version } = require('../package.json');

test('the native files of each agent are what the pages build', () => assert.deepEqual(build({ check: true }), []));

test('versions agree', () => {
  for (const file of ['plugin/plugin.json', 'plugin/.claude-plugin/plugin.json']) assert.equal(JSON.parse(read(file)).version, version, file);
  assert.match(read('CITATION.cff'), new RegExp(`^version: "?${version}"?$`, 'mu'));
  assert.match(read('CHANGELOG.md'), new RegExp(`^## \\[?${version}`, 'mu'));
});

test('mcp.json holds only what the standard allows, since strict agents drop a server with more', () => {
  const { $schema, mcpServers, ...rest } = JSON.parse(read('plugin/mcp.json'));
  assert.deepEqual([$schema, rest], [JSON.parse(read('plugin/plugin.json')).$schema.replace('/plugin.', '/mcp.'), {}]);
  for (const [name, server] of Object.entries(mcpServers)) assert.deepEqual(Object.keys(server).filter((key) => !['type', 'command', 'args', 'env', 'cwd'].includes(key)), [], name);
});

test('every marketplace points at the plugin, and every file a page links is there', () => {
  for (const file of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json', '.github/plugin/marketplace.json']) {
    const [{ source }] = JSON.parse(read(file)).plugins;
    assert.ok(fs.existsSync(at(source.path ?? source, 'plugin.json')), file);
  }
  const skill = at('plugin/skills/panwrite');
  for (const file of fs.readdirSync(skill, { recursive: true }).filter((name) => name.endsWith('.md'))) {
    for (const [, link] of read('plugin/skills/panwrite', file).matchAll(/\]\((?!https?:|#)([^)\s]+)\)/gu)) if (!/figure/u.test(link)) assert.ok(fs.existsSync(path.resolve(skill, path.dirname(file), link)), `${file} links ${link}`);
  }
});
