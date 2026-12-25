import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

export function checkPackages(packages, installed) {
  assert.deepEqual(new Set(Object.keys(packages)), new Set(['', 'node_modules/typescript']))
  const compiler = packages['node_modules/typescript']
  assert.equal(compiler.dev, true)
  assert.equal(compiler.version, '5.9.3')
  assert.equal(compiler.license, 'Apache-2.0')
  assert.equal(installed.license, compiler.license)
  assert.equal(installed.version, compiler.version)
}

if (import.meta.main) {
  const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
  const installed = JSON.parse(readFileSync('node_modules/typescript/package.json', 'utf8'))
  checkPackages(packages, installed)
  console.log('TypeScript 5.9.3 (Apache-2.0), development only')
}
