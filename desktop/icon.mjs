import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit'
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const exe = NtExecutable.from(await readFile('build/launcher.exe'))
const resources = NtExecutableResource.from(exe)
const icons = await Promise.all(
  [16, 32, 48, 64, 128, 256].map(async (size) => {
    const bytes = await sharp('public/icon.png').resize(size, size).png().toBuffer()
    return Data.RawIconItem.from(bytes, size, size, 32)
  }),
)
Resource.IconGroupEntry.replaceIconsForResource(resources.entries, 1, 1033, icons)
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const info = Resource.VersionInfo.createEmpty()
info.lang = 1033
info.setStringValues(
  { lang: 1033, codepage: 1200 },
  {
    ProductName: 'Apex Rush',
    FileDescription: 'Apex Rush racing game',
    OriginalFilename: 'ApexRush.exe',
    InternalName: 'ApexRush',
    LegalCopyright: 'Copyright 2026 Apex Rush contributors',
  },
)
info.setProductVersion(version + '.0', 1033)
info.setFileVersion(version + '.0', 1033)
info.outputToResourceEntries(resources.entries)
resources.outputResource(exe)
const file = exe.generate()
const groups = Resource.IconGroupEntry.fromEntries(NtExecutableResource.from(NtExecutable.from(file)).entries)
if (groups[0]?.icons.length !== icons.length) throw Error('Windows icon group missing')
const [versionInfo] = Resource.VersionInfo.fromEntries(
  NtExecutableResource.from(NtExecutable.from(file)).entries,
)
const values = versionInfo.getStringValues({ lang: 1033, codepage: 1200 })
if (
  values.ProductName !== 'Apex Rush' ||
  values.ProductVersion !== version + '.0' ||
  values.FileVersion !== values.ProductVersion
)
  throw Error('Windows product metadata mismatch')
await writeFile('release/ApexRush.exe', new Uint8Array(file))
