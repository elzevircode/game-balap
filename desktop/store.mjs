// Stage an x64 full-trust desktop application for Microsoft Store certification.
// Never generate a certificate or invent a Partner Center identity.
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, open, readFile, readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'

const logos = { StoreLogo: 50, SmallTile: 44, MediumTile: 150 }
function text(value, field) {
  if (typeof value !== 'string' || !value.trim() || /[\x00-\x1f]/.test(value))
    throw Error('Missing or invalid Partner Center value for ' + field)
  return value
    .trim()
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function manifest(env, version) {
  const name = text(env.STORE_IDENTITY_NAME, 'STORE_IDENTITY_NAME')
  const publisher = text(env.STORE_IDENTITY_PUBLISHER, 'STORE_IDENTITY_PUBLISHER')
  const author = text(env.STORE_PUBLISHER_DISPLAY_NAME, 'STORE_PUBLISHER_DISPLAY_NAME')
  const title = text(env.STORE_DISPLAY_NAME ?? 'Apex Rush', 'STORE_DISPLAY_NAME')
  if (!/^[a-zA-Z0-9.-]{3,50}$/.test(name)) throw Error('Invalid Package/Identity/Name')
  if (!/^CN=.+/.test(publisher)) throw Error('Invalid Package/Identity/Publisher')
  if (
    !/^[1-9]\d{0,4}\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/.test(version) ||
    version.split('.').some((n) => Number(n) > 65535)
  )
    throw Error('Invalid Store version')
  return `<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
 xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
 xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
 IgnorableNamespaces="uap rescap">
  <Identity Name="${name}" Publisher="${publisher}" Version="${version}.0" ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>${title}</DisplayName>
    <PublisherDisplayName>${author}</PublisherDisplayName>
    <Logo>Assets\\StoreLogo.png</Logo>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources><Resource Language="id-ID" /></Resources>
  <Applications>
    <Application Id="ApexRush" Executable="ApexRush.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="${title}" Description="Balap solo dan multiplayer"
        BackgroundColor="#090C11" Square44x44Logo="Assets\\SmallTile.png" Square150x150Logo="Assets\\MediumTile.png" />
    </Application>
  </Applications>
  <Capabilities><rescap:Capability Name="runFullTrust" /></Capabilities>
</Package>
`
}

export async function stage(root, env) {
  const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  const xml = manifest(env, version)
  const exe = join(root, 'release', 'ApexRush.exe')
  const handle = await open(exe, 'r')
  try {
    const header = Buffer.alloc(4096)
    await handle.read(header, 0, header.length, 0)
    const pe = header.readUInt32LE(60)
    if (
      header.readUInt16LE() !== 0x5a4d ||
      pe > header.length - 26 ||
      header.readUInt32LE(pe) !== 0x4550 ||
      header.readUInt16LE(pe + 4) !== 0x8664 ||
      header.readUInt16LE(pe + 24) !== 0x20b
    )
      throw Error('Expected a Windows x64 PE executable')
  } finally {
    await handle.close()
  }
  const dir = join(root, 'build', 'store')
  await mkdir(dir, { recursive: true })
  // A fresh, allow-listed directory prevents accidental inclusion of keys or previous builds.
  const workspace = await mkdtemp(join(dir, 'submission-'))
  const input = join(workspace, 'app')
  await mkdir(join(input, 'Assets'), { recursive: true })
  await writeFile(join(input, 'AppxManifest.xml'), xml)
  await copyFile(exe, join(input, 'ApexRush.exe'))
  for (const [key, size] of Object.entries(logos)) {
    await sharp(join(root, 'public', 'icon.png'))
      .resize(size, size)
      .png()
      .toFile(join(input, 'Assets', key + '.png'))
  }
  return { input, output: join(workspace, 'ApexRush-' + version + '-x64.msix') }
}

async function sdkPacker() {
  if (process.platform !== 'win32') return 'makemsix'
  const base = join(
    process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
    'Windows Kits',
    '10',
    'bin',
  )
  const versions = (await readdir(base))
    .filter((x) => /^10\.0\.\d+\.\d+$/.test(x))
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
  for (const version of versions) {
    const path = join(base, version, 'x64', 'makeappx.exe')
    if (existsSync(path)) return path
  }
  throw Error('Install the Windows 10 or 11 SDK with MakeAppx.exe')
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { input, output } = await stage(process.cwd(), process.env)
  const flags =
    process.platform === 'win32' ? ['pack', '/d', input, '/p', output] : ['pack', '-d', input, '-p', output]
  execFileSync(await sdkPacker(), flags, { stdio: 'inherit' })
  console.log('Unsigned submission for Partner Center only:', output)
}
