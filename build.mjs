// Build: node build.mjs  ->  dist/parklink.html (artifact) dan dist/index.html (hosting sendiri)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const out = await build({ entryPoints: ['src/App.tsx'], bundle: true, minify: true, write: false, format: 'iife',
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' } });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = readFileSync('src/styles.css', 'utf8');
const page = `<title>ParkLink</title>
<meta name="claude:search" content="ParkLink smart parking prototype in Indonesian. Simulate an NFC card tap, watch a a mock licence plate camera check the vehicle, and a CSS 3D parking barrier open or stay shut. Includes an admin dashboard, demo database tables, a flowchart and a concept phone card.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Manrope:wght@400;600;700&family=Sora:wght@600;700;800&display=swap">
<style>${css}</style>
<div id="root"></div>
<script>${js}</script>
`;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/parklink.html', page);
writeFileSync('dist/index.html', `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>\n${page}</body></html>`);
console.log('OK', (page.length / 1024).toFixed(0) + ' KB');
