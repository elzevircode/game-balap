import { build } from 'esbuild'
import { mkdir, cp, writeFile, readdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const root = 'build/www'
await mkdir(root, { recursive: true })
await cp('public', root, { recursive: true })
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
self.onfetch=e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(cache).then(c=>c.match(e.request.mode==='navigate'?'./index.html':e.request,{ignoreSearch:true})).then(v=>v||fetch(e.request)))}`,
)
