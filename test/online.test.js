import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cloudOrigin, discover, readLink, appLink } from '../src/online.js'

const render = 'https://test-app.onrender.com'
const ngrok = 'https://test-game.ngrok-free.dev'
const directory = (server) => async () => ({ ok: true, json: async () => ({ server }) })

test('APK discovers the published address and rotates hosts without reinstall', async () => {
  assert.equal(await discover(null, directory(render)), render)
  assert.equal(await discover(render, directory(ngrok)), ngrok)
  assert.equal(await discover(ngrok, directory(render)), render)
})
test('discovery failure only falls back to a known HTTPS cloud hostname', async () => {
  const offline = async () => {
    throw Error('No connection')
  }
  assert.equal(await discover(render, offline), render)
  assert.equal(await discover('http://192.168.1.1:8787', offline), '')
  assert.equal(await discover('', directory(null)), '')
  assert.equal(await discover(render, directory(null)), render)
})
test('invitation carries both server and room and cannot load arbitrary URLs', () => {
  assert.deepEqual(readLink(appLink(render, 'JKP432')), { server: render, room: 'JKP432' })
  assert.deepEqual(readLink(appLink(ngrok)), { server: ngrok, room: '' })
  for (const bad of [
    'https://example.org',
    'http://local.onrender.com',
    'javascript:alert(0)',
    'https://a.onrender.com.foo',
    'https://x@a.onrender.com',
    'https://evil.ngrok.app/path',
    'https://a.onrender.com?key=1',
    null,
  ]) {
    assert.equal(cloudOrigin(bad), '')
    assert.equal(readLink('apexrush://online?server=' + encodeURIComponent(bad)), null)
  }
  assert.equal(readLink(appLink(render) + '&room=%3Csvg%3E'), null)
  assert.equal(readLink(appLink(render).replace('online', 'other')), null)
})
