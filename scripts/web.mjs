// Portable browser edition. Blob URLs keep the WebGL asset loader independent
// of file:// fetch restrictions and the game playable without a local server.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { extname } from 'node:path'
const types = {
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
  '.woff2': 'font/woff2',
}
const files = {}
for (const name of await readdir('build/www', { recursive: true })) {
  const type = types[extname(name)]
  if (!type || /^art\/(sky|track)\d/.test(name)) continue
  files[name] = [type, (await readFile('build/www/' + name)).toString('base64')]
}
const source = await readFile('build/www/app.js', 'utf8')
const shell = await readFile('build/offline.html', 'utf8')
const css = await readFile('public/style.css', 'utf8')
const load = `window.apexFiles={}
for(const [name,[type,bytes]] of Object.entries(${JSON.stringify(files)})){
 const str=atob(bytes)
 const data=new Uint8Array(str.length)
 for(let i=0;i<str.length;i++)data[i]=str.charCodeAt(i)
 window.apexFiles[name]=URL.createObjectURL(new Blob([data],{type}))
}
const icon=document.createElement('link')
icon.rel='icon'
icon.href=window.apexFiles['icon.png']
document.head.append(icon)
const style=document.createElement('style')
style.textContent=${JSON.stringify(css)}.replace(/url\\(([^)]+)\\)/g,(all,k)=>window.apexFiles[k]?'url('+window.apexFiles[k]+')':all)
document.head.append(style);
`
let credits = await readFile('LICENSE', 'utf8')
for (const name of [
  'credits.txt',
  'ZXing-LICENSE.txt',
  'models/Car-LICENSE.md',
  'barlow-LICENSE.txt',
  'barlow-condensed-LICENSE.txt',
  'orbitron-LICENSE.txt',
])
  credits += await readFile('public/' + name, 'utf8')
const out = shell
  .replace(/<link [^>]*>/g, '')
  .replace(
    '<script src="./app.js"></script>',
    () =>
      '<script type="text/plain" id="licenses">' +
      credits +
      '</script><script>' +
      (load + source).replace(/<\/script/gi, '<\\/script') +
      '\n</script>',
  )
await mkdir('release', { recursive: true })
await writeFile('release/ApexRush-Web.html', out)
