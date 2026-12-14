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
resources.outputResource(exe)
const file = exe.generate()
const groups = Resource.IconGroupEntry.fromEntries(NtExecutableResource.from(NtExecutable.from(file)).entries)
if (groups[0]?.icons.length !== icons.length) throw Error('Windows icon group missing')
await writeFile('release/ApexRush.exe', new Uint8Array(file))
