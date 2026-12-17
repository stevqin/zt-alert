import { build } from 'esbuild'
import { copyFile, cp, rm } from 'node:fs/promises'

const outdir = '_site'
await rm(outdir, { recursive: true, force: true })
await build({
  entryPoints: ['demo/demo.js', 'demo/demo.css'],
  outdir,
  bundle: true,
  format: 'esm',
  minify: true,
  target: ['chrome80', 'safari13'],
  supported: { destructuring: true }
})
await copyFile('demo/index.html', outdir + '/index.html')
await cp('demo/assets', outdir + '/assets', { recursive: true })
