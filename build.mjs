import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import {execFileSync} from 'node:child_process';

// Build both pages with Node and ImageMagick 7. The browser no longer needs
// the large WebP atlas to draw either combatant. Keep it for share posters.
process.chdir(dirname(fileURLToPath(import.meta.url)));
const read=name=>readFileSync(name,'utf8');
function include(tag,name){
 const src=read(name);
 if(src.toLowerCase().includes('</'+tag))throw Error('Invalid inline closing tag in '+name);
 return '<'+tag+'>\n'+src+'\n</'+tag+'>';
}
const frames=[[0,0,509,495],[520,0,500,495],[1040,0,488,495],[0,508,500,506],[523,524,453,493],[990,500,545,520]];
const actors=frames.map(([x,y,w,h],id)=>{
 const size=id===5?160:150;
 const png=execFileSync('magick',['heroes.webp','-crop',w+'x'+h+'+'+x+'+'+y,'+repage',
  '-filter','Lanczos','-resize',size+'x'+size,...(id?['-flop']:[]),
  '-background','none','-gravity','South','-extent','160x160',
  '-depth','8','+dither','-colors','256','-strip','-define','png:compression-level=9','png:-']);
 if(png.readUInt32BE(16)!==160||png.readUInt32BE(20)!==160)throw Error('Sprite dimensions');
 return '<img class="actor" id="actor'+id+'" width="160" height="160" draggable="false" alt=""'+(id?' hidden':'')+' src="data:image/png;base64,'+png.toString('base64')+'">';
});
for(const page of ['index','classic']){
 const html=read(page+'.source.html')
  .replace('<!-- player sprite -->',()=>actors[0])
  .replace('<!-- opponent sprites -->',()=>actors.slice(1).join('\n'))
  .replace(/<link rel="stylesheet" href="(style\.css)\?[^"]+">/,(_,css)=>include('style',css))
  .replace(/<script src="((?:icons|battle|game|classic)\.js)(?:\?[^"]+)?"><\/script>/g,(_,name)=>include('script',name));
 if(html.includes('heroes.webp')||html.includes('rel="stylesheet"')||html.split('data:image/png;base64,').length!==7)throw Error('Missing embedded art');
 if(page==='index'&&(!html.includes('script src="social.js?')||html.split('<script>').length!==4))throw Error('Check game scripts');
 writeFileSync(page+'.html',html);
}
