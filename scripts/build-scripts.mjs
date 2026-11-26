import { build } from 'esbuild'

// Content scripts in Manifest V3 must be classic scripts. esbuild bundles the
// TypeScript module into a self-contained IIFE so it works on every Chrome
// version without requiring ESM support in content scripts.
await build({
  entryPoints: ['src/content/index.ts'],
  outfile: 'dist/content/index.js',
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'chrome120',
  minify: true,
  legalComments: 'none',
  logLevel: 'info',
})

console.log('content script bundled -> dist/content/index.js')
