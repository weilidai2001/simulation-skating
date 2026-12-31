// Bundles everything into one self-contained index.html that opens with a double-click.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const font = (pkg, w) => readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`).toString('base64');
const faces = [['Barlow', 'barlow', 500], ['Barlow', 'barlow', 600], ['Barlow Semi Condensed', 'barlow-semi-condensed', 700]]
  .map(([n, p, w]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${font(p, w)}) format("woff2")}`).join('\n');
writeFileSync('index.html', readFileSync('src/page.html', 'utf8').replace('/*FONTS*/', () => faces).replace('/*APP*/', () => js));
console.log(`index.html ${(js.length / 1e6).toFixed(1)} MB`);
