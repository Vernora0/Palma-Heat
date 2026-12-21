import http from 'node:http'
import fs from 'node:fs'
const host = '127.0.0.1'
const port = 3000
http
  .createServer((req, res) => {
    const path = req.url.split('?')[0]
    if (path === '/favicon.ico') return res.writeHead(204).end()
    if (!['/', '/index.html', '/download'].includes(path)) return res.writeHead(404).end()
    res.setHeader('content-type', 'text/html; charset=utf-8')
    res.setHeader('cache-control', 'no-cache')
    if (path === '/download')
      res.setHeader('content-disposition', 'attachment; filename="Palma-Heat.html"')
    fs.createReadStream('index.html')
      .on('error', () => res.writeHead(503).end('Run npm run build to generate the game.'))
      .pipe(res)
  })
  .listen(port, host, () => console.log(`Play Palma Heat at http://${host}:${port}/`))
