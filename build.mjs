import { build } from 'esbuild'
import fs from 'node:fs'
const {
  outputFiles: [bundle],
} = await build({
  entryPoints: ['src/game.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: 'es2020',
  legalComments: 'inline',
})
const read = (file) => fs.readFileSync(file, 'utf8')
const fonts = [
  ['barlow-condensed', 'Cond', 700],
  ['barlow', 'Barlow', 600],
  ['barlow', 'Barlow', 800],
  ['yellowtail', 'Script', 400],
]
  .map(
    ([font, name, w]) =>
      `@font-face{font-family:${name};font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/@fontsource/' + font + '/files/' + font + '-latin-' + w + '-normal.woff2').toString('base64')}) format('woff2')}`,
  )
  .join('')
const notices = ['Palma Heat', read('LICENSE'), 'Third-party notices', read('THIRD_PARTY_NOTICES.txt')].join('\n\n')
const inline = (text) => text.replaceAll('</script', '<\\/script')
const html = read('src/page.html.in')
  .replace('/*css*/', () => fonts + read('src/style.css'))
  .replace('/*game*/', () => inline(bundle.text))
  .replace('/*licenses*/', () => inline(notices))
fs.mkdirSync('dist', { recursive: true })
for (const name of ['index.html', 'dist/Palma-Heat.html']) {
  fs.writeFileSync(name + '.tmp', html)
  fs.renameSync(name + '.tmp', name)
}
console.log('Built index.html and dist/Palma-Heat.html', Math.round(Buffer.byteLength(html) / 1024) + ' KiB')
