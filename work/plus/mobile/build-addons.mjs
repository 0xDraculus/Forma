import { build } from 'esbuild'
const opts = { bundle: true, minify: true, legalComments: 'inline', target: 'es2022' }
await build({
  ...opts,
  entryPoints: ['../bridge/start.ts'],
  outfile: '../bridge/start.cjs',
  platform: 'node',
  format: 'cjs',
})
await build({
  ...opts,
  entryPoints: ['../desktop/addon.ts'],
  outfile: '../desktop/addon.js',
  platform: 'browser',
  format: 'iife',
})
