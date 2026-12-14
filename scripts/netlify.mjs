// Applies to custom domains too. Keep the Node/WebSocket service separate.
import { readFile, writeFile } from 'node:fs/promises'
const root = 'build/www/'
const index = await readFile(root + 'index.html', 'utf8')
await writeFile(
  root + 'index.html',
  index.replace('</head>', '<meta name="apex-host" content="static"></head>'),
)
const sw = await readFile(root + 'sw.js', 'utf8')
await writeFile(root + 'sw.js', sw.replace("cache='apex-", "cache='apex-netlify-"))
