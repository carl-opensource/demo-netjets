// Builds index.html from src/: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const d = (await import(pathToFileURL(path.join(here, 'src/meta.mjs')).href)).default;
const v = (f) => crypto.createHash('md5').update(fs.readFileSync(path.join(here, f))).digest('hex').slice(0, 8);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

fs.copyFileSync(path.join(here, 'src/app.js'), path.join(here, 'app.js'));
fs.copyFileSync(path.join(here, 'src/style.css'), path.join(here, 'style.css'));

const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(d.title)}</title>
<meta name="description" content="${esc(d.desc)}">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="${d.themeColor}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/instrument-serif.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{font-family:'Instrument Serif';src:url(assets/fonts/instrument-serif.woff2) format('woff2');font-weight:400;font-style:normal;font-display:swap}
@font-face{font-family:'Instrument Serif';src:url(assets/fonts/instrument-serif-italic.woff2) format('woff2');font-weight:400;font-style:italic;font-display:swap}
@font-face{font-family:'Archivo';src:url(assets/fonts/archivo.woff2) format('woff2');font-weight:100 900;font-style:normal;font-display:swap;font-stretch:62% 125%}
</style>
<link rel="stylesheet" href="assets/base.css?v=${v('assets/base.css')}">
<link rel="stylesheet" href="style.css?v=${v('style.css')}">
<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js?v=${v('assets/vendor/three.module.min.js')}","three/addons/":"./assets/vendor/addons/","kit":"./assets/three-kit.js?v=${v('assets/three-kit.js')}"}}</script>
</head>
<body data-hint-scroll="${esc(d.hintScroll)}">
<a class="skip" href="#contenuto">Vai al contenuto</a>
${d.body.trim()}
<script src="assets/base.js?v=${v('assets/base.js')}" defer></script>
<script type="module" src="app.js?v=${v('app.js')}"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(here, 'index.html'), html);
console.log(`index.html ${(html.length / 1024).toFixed(1)} KB`);
