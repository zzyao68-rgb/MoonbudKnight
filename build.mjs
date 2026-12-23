import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';

// Run node build.mjs after editing the template, the CSS or the game scripts.
// Keep the optional ranking and poster module isolated from the game bundle.
// The two images and the HTML suffice for combat.
process.chdir(dirname(fileURLToPath(import.meta.url)));
const read=name=>readFileSync(name,'utf8');
function include(tag,name){
 const src=read(name);
 if(src.toLowerCase().includes('</'+tag))throw Error('Unsafe inline closing tag in '+name);
 return '<'+tag+'>\n'+src+'\n</'+tag+'>';
}
const html=read('index.source.html')
 .replace(/<link rel="stylesheet" href="(style\.css)\?[^"]+">/,(_,css)=>include('style',css))
 .replace(/<script src="((?:icons|battle|game)\.js)\?[^"]+"><\/script>/g,(_,name)=>include('script',name));
if(html.split('script src=').length!==2||!html.includes('script src="social.js?')||html.includes('rel="stylesheet"')||html.split('<script>').length!==4)throw Error('Unexpected entry point');
writeFileSync('index.html',html);
