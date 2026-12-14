import stereo from './src/stereo.json' with { type: 'json' }
import { build } from 'esbuild'
import { mkdir, cp, writeFile, readdir, readFile, rm } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const root = 'build/www'
await rm(root, { recursive: true, force: true })
await mkdir(root, { recursive: true })
await cp('out/_next', root + '/_next', { recursive: true })
await cp('out/index.html', root + '/index.html')
await cp('LICENSE', root + '/LICENSE.txt')
await cp('public', root, {
  recursive: true,
  // Legacy sky strips and tiles have been superseded by env/thumbnail pairs.
  filter: (file) => !/^public[\\/]art[\\/](sky|track)\d+\.webp$/.test(file),
})
// Mobile bundles restore the full lossless masters in android/build.sh.
for (const name of stereo) {
  await rm(root + '/audio/' + name + '.flac')
  await cp('web-audio/' + name + '.ogg', root + '/audio/' + name + '.ogg')
}
const shell = (await readFile('out/index.html', 'utf8'))
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
  .replace(/<link [^>]*_next[^>]*>/g, '')
await writeFile('build/offline.html', shell.replace('</body>', '<script src="./app.js"></script></body>'))
await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  minify: true,
  outfile: root + '/app.js',
  target: 'es2020',
  legalComments: 'eof',
})
const paths = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter((x) => x.isFile() && x.name !== 'sw.js')
  .map((x) => '.' + x.parentPath.slice(root.length) + '/' + x.name)
  .sort()
const hash = createHash('sha256')
for (const p of paths) hash.update(await readFile(root + p.slice(1)))
await writeFile(
  root + '/sw.js',
  `const cache='apex-${hash.digest('hex').slice(0, 12)}';
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(${JSON.stringify(paths)})).then(()=>self.skipWaiting()));
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('apex-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>clients.claim()));
self.onfetch=e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(cache).then(c=>c.match(e.request.mode==='navigate' && new URL(e.request.url).pathname.endsWith('/')?'./index.html':e.request,{ignoreSearch:true})).then(v=>v||fetch(e.request)))}`,
)
