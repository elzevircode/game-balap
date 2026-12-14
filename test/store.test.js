import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, copyFile, writeFile, rm, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import sharp from 'sharp'
import { manifest, stage } from '../desktop/store.mjs'

// Test fixtures only. Production builds require real Partner Center values.
const identity = {
  STORE_IDENTITY_NAME: 'Test.ApexRush',
  STORE_IDENTITY_PUBLISHER: 'CN=00000000-0000-0000-0000-000000000000',
  STORE_PUBLISHER_DISPLAY_NAME: 'Test & Demo',
}
test('Store builds require complete identity and a supported three-part version', () => {
  for (const key of Object.keys(identity))
    assert.throws(() => manifest({ ...identity, [key]: '' }, '3.0.0'), /Partner Center/)
  for (const version of ['0.1.0', '3.0', '3.1.70000', '3.1.0.1', '3.2.0-beta'])
    assert.throws(() => manifest(identity, version), /version/)
  assert.throws(() => manifest({ ...identity, STORE_IDENTITY_NAME: 'bad name' }, '3.0.0'), /Name/)
  assert.throws(() => manifest({ ...identity, STORE_IDENTITY_PUBLISHER: 'Unknown' }, '3.0.0'), /Publisher/)
})
test('Store manifest preserves the publisher, escapes XML and reserves the revision for Microsoft', () => {
  const xml = manifest({ ...identity, STORE_DISPLAY_NAME: 'Game "A" <test>' }, '3.1.123')
  assert.ok(xml.includes('Publisher="' + identity.STORE_IDENTITY_PUBLISHER + '"'))
  assert.ok(xml.includes('Version="3.1.123.0" ProcessorArchitecture="x64"'))
  assert.ok(xml.includes('Test &amp; Demo'))
  assert.ok(xml.includes('Game &quot;A&quot; &lt;test&gt;'))
  assert.ok(xml.includes('Executable="ApexRush.exe" EntryPoint="Windows.FullTrustApplication"'))
})
test('MSIX staging packages only an x64 executable, Store assets and manifest', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'apex-store-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(join(root, 'release'))
  await mkdir(join(root, 'public'))
  await writeFile(join(root, 'package.json'), '{"version":"3.0.0"}')
  await copyFile(new URL('../public/icon.png', import.meta.url), join(root, 'public/icon.png'))
  await writeFile(join(root, 'release/other.txt'), 'excluded')
  const exe = join(root, 'release/ApexRush.exe')
  await writeFile(exe, 'bad')
  await assert.rejects(stage(root, identity), /x64/)
  const fixture = Buffer.alloc(4096)
  fixture.write('MZ')
  fixture.writeUInt32LE(128, 60)
  fixture.write('PE', 128)
  fixture.writeUInt16LE(0x8664, 132)
  fixture.writeUInt16LE(0x20b, 152)
  await writeFile(exe, fixture)
  const { input } = await stage(root, identity)
  assert.deepEqual((await readdir(input)).sort(), ['ApexRush.exe', 'AppxManifest.xml', 'Assets'])
  assert.deepEqual(await readFile(join(input, 'ApexRush.exe')), fixture)
  for (const [name, size] of [
    ['StoreLogo', 50],
    ['SmallTile', 44],
    ['MediumTile', 150],
  ]) {
    const info = await sharp(join(input, 'Assets', name + '.png')).metadata()
    assert.deepEqual([info.width, info.height], [size, size])
  }
})
