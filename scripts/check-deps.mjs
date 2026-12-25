import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

function checkTool(entry, installed, version, license) {
  assert.equal(entry.dev, true)
  assert.equal(entry.version, version)
  assert.equal(entry.license, license)
  assert.equal(installed.license, entry.license)
  assert.equal(installed.version, entry.version)
}

export function checkPackages(packages, compiler, xml) {
  const tsPath = 'node_modules/typescript'
  const xmlPath = 'node_modules/@xmldom/xmldom'
  assert.deepEqual(new Set(Object.keys(packages)), new Set(['', tsPath, xmlPath]))
  checkTool(packages[tsPath], compiler, '5.9.3', 'Apache-2.0')
  checkTool(packages[xmlPath], xml, '0.9.12', 'MIT')
}

if (import.meta.main) {
  const read = path => JSON.parse(readFileSync(path, 'utf8'))
  checkPackages(read('package-lock.json').packages, read('node_modules/typescript/package.json'),
    read('node_modules/@xmldom/xmldom/package.json'))
  console.log('TypeScript 5.9.3 and @xmldom/xmldom 0.9.12, development only')
}
