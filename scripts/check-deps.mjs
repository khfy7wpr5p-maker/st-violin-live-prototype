import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
assert.deepEqual(Object.keys(packages).sort(), ['', 'node_modules/typescript'])
const compiler = packages['node_modules/typescript']
assert.equal(compiler.dev, true)
assert.equal(compiler.version, '5.9.3')
assert.equal(compiler.license, 'Apache-2.0')
const installed = JSON.parse(readFileSync('node_modules/typescript/package.json', 'utf8'))
assert.equal(installed.license, compiler.license)
assert.equal(installed.version, compiler.version)
console.log('TypeScript 5.9.3 (Apache-2.0), development only')
