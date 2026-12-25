import assert from 'node:assert/strict'
import test from 'node:test'
import { checkPackages } from '../scripts/check-deps.mjs'

const compiler = { version: '5.9.3', license: 'Apache-2.0', dev: true }
const xml = {version: '0.9.12', license: 'MIT', dev: true }
const packages = { 'node_modules/@xmldom/xmldom': xml, 'node_modules/typescript': compiler, '': {} }

test('package order is irrelevant but extra dependencies are rejected', () => {
  checkPackages(packages, compiler, xml)
  assert.throws(() => checkPackages({ ...packages, 'node_modules/extra': {} }, compiler, xml),
    assert.AssertionError)
})

test('compiler must remain development-only and match the license and version', () => {
  for (const patch of [{ dev: false }, { license: 'unknown' }, { version: '0.0.0' }]) {
    const changed = { ...packages, 'node_modules/typescript': { ...compiler, ...patch } }
    assert.throws(() => checkPackages(changed, compiler, xml), assert.AssertionError)
  }
  assert.throws(() => checkPackages(packages, { ...compiler, version: '0.0.0' }, xml), assert.AssertionError)
})

test('XML parser is pinned as a test-only dependency', () => {
  assert.throws(() => checkPackages(packages, compiler, { ...xml, license: 'unknown' }), assert.AssertionError)
  const changed = { ...packages, 'node_modules/@xmldom/xmldom': { ...xml, dev: false } }
  assert.throws(() => checkPackages(changed, compiler, xml), assert.AssertionError)
})
