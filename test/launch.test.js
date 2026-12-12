import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

test('the full One Byte enumeration matches the published report', () => {
  const script = fileURLToPath(new URL('../launch/one-byte.mjs', import.meta.url))
  const actual = execFileSync(process.execPath, [script], { encoding: 'utf8', windowsHide: true })
  const expected = readFileSync(new URL('../launch/results.json', import.meta.url), 'utf8')
  assert.deepEqual(JSON.parse(actual), JSON.parse(expected))
})
