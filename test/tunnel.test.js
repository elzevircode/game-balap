import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openTunnel, ngrokOrigin, tunnelError } from '../src/tunnel.js'

test('the APK directory pins the server across restarts and port changes', async () => {
  const options = []
  const url = 'https://evasive-nuzzle-hunter.ngrok-free.dev'
  const sdk = {
    forward: async (config) => {
      options.push(config)
      return { url: () => url }
    },
  }
  for (const port of [3000, 25622]) await openTunnel(port, { sdk, log: () => {} })
  for (const config of options) {
    assert.equal(config.domain, new URL(url).hostname)
    assert.equal(config.authtoken_from_env, true)
  }
  assert.equal(options[1].addr, '127.0.0.1:25622')
})

test('explicit ngrok domain is pinned, mismatches close the tunnel', async () => {
  let closed = false
  const sdk = {
    forward: async (config) => {
      assert.equal(config.domain, 'example.ngrok-free.app')
      return { url: () => 'https://other.ngrok-free.dev', close: async () => (closed = true) }
    },
  }
  await assert.rejects(openTunnel(3000, { domain: 'example.ngrok-free.app', sdk }), /Unexpected/)
  assert.ok(closed)
})
test('ngrok validates hostnames and does not print SDK secrets', () => {
  assert.equal(ngrokOrigin('https://example.ngrok-free.dev/'), 'https://example.ngrok-free.dev')
  for (const value of [
    'foo.onrender.com',
    'a.ngrok-free.dev.evil.example',
    'http://a.ngrok.app',
    'a.ngrok.app/path',
    'a@b.ngrok.app',
  ])
    assert.throws(() => ngrokOrigin(value))
  const message = tunnelError(Error('bad token PRIVATE ERR_NGROK_108'))
  assert.match(message, /ERR_NGROK_108/)
  assert.doesNotMatch(message, /PRIVATE/)
})
