// Build one portable HTML file for both Pages and local Chrome.
import { build } from 'esbuild';
import {readFileSync, writeFileSync} from 'node:fs';
const text = name=>readFileSync(name,'utf8');
const data = (name,type)=>'data:'+type+';base64,'+readFileSync(name).toString('base64');
const code=(await build({
  entryPoints:['app.js'],bundle:true,loader:{'.glb':'binary'},minify:true,
  target:'chrome100',write:false
})).outputFiles[0].text;
let css=text('style.css');
for(const font of ['anton','barlow']){
  css=css.replace('url('+font+'.woff2)','url('+data(font+'.woff2','font/woff2')+')');
}
// Both desktop and portrait use one cover image.
css=':root{--cover:url('+data('cover.webp','image/webp')+')}\n'+css.replaceAll('url(cover.webp)','var(--cover)');
const html=text('shell.html')
  .replace(/<link rel="preload"[^>]+>\s*/g,'')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<script defer src="play.js"></script>',()=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('</body>',()=>'<template id="licenses"><pre>'+text('LICENSES.txt').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre></template>\n</body>');
writeFileSync('index.html',html);
