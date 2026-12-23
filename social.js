'use strict';
const gameLink="https://zzyao68-rgb.github.io/MoonbudKnight/";
const rankEndpoint="https://moonbud-knight-yezz1.roanchart8.chatgpt.site/api/ranks";
const statKey='moonbud-best-221';
const savedRecords=get(statKey,null);
const records=Array.isArray(savedRecords)&&savedRecords.length===2&&savedRecords.every(Array.isArray)?savedRecords:[[],[]];
let storeOK=false;
try{localStorage.setItem('mb-test','1');storeOK=localStorage.getItem('mb-test')==='1';localStorage.removeItem('mb-test')}catch{}
function rememberRun(){
 if(!['won','lost'].includes(s.phase))return;
 const id=Number(!!s.nightmare),list=records[id];
 if(list.some(r=>r.seed===s.seed))return;
 list.push({seed:s.seed,progress:Battle.progress(s),turns:s.total,breaks:s.breaks,stage:s.stage});
 list.sort((a,b)=>b.progress-a.progress||a.turns-b.turns||b.breaks-a.breaks);
 list.splice(30);put(statKey,records)
}
const finished=()=>s.phase==='lost'||s.phase==='won';
const percentage=n=>n===500?'通关':+(n/5).toFixed(1)+'%';
const goodName=name=>typeof name==='string'&&/^[\u3400-\u9fffA-Za-z0-9_-]{1,12}$/.test(name);
let rankNight=false,uploading=false,rankFetch=0,posterData=null;
let handle=get('moon-rank-name','');
let playerID=get('moon-rank-id',null);
function player(){
 if(typeof playerID!=='string'||!/^[0-9a-f]{32}$/.test(playerID)){
  playerID=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  put('moon-rank-id',playerID)
 }
 return playerID
}
function socialBack(){
 rankFetch++;
 posterData=null;
 if(finished())showPhase();else modal.close()
}
function socialAction(action){
 if(action==='return')socialBack();
 if(action==='r0'||action==='r1'){
  if($('alias'))handle=$('alias').value;
  openRanks(action==='r1')
 }
 if(action==='refresh')loadBoard();
 if(action==='share')sharePoster()
}
async function sendRank(path,body){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),5500);
 try{
  const req=await fetch(rankEndpoint+path,{signal:abort.signal,credentials:'omit',cache:'no-store',
    ...(body?{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body)}:{})});
  const data=await req.json();
  if(!req.ok)return {error:data.error||'请求失败，请稍后重试。'};
  return data
 }catch{return {error:'暂时连不上排行榜，请检查网络后重试。'}}
 finally{clearTimeout(timer)}
}
function openRanks(night){
 rankNight=!!night;
 const mine=finished()&&!!s.nightmare===rankNight;
 const submit=mine?(s.moves?'<form id="submitRun" class="entry"><input id="alias" maxlength="12" autocomplete="nickname" placeholder="昵称（1–12 字）" aria-label="上榜昵称" required><button type="submit" class="gold">提交成绩</button></form>'+
  '<p class="note">本局 '+percentage(Battle.progress(s))+' · '+s.total+' 回合 · 打断 '+s.breaks+' 次<br>提交后公开昵称和成绩，每个浏览器按难度保留最佳战绩。</p>':
  '<p class="note">这局从旧版继续，缺少出招记录。新开一局即可上榜。</p>'):'';
 openBox('ranking','在线排行榜','<div class="pair">'+button('险境','r0',!rankNight)+button('噩梦','r1',rankNight)+'</div>'+
  submit+'<div id="feedback" role="status"></div><div id="board" tabindex="0" aria-label="前 30 名"></div>'+
  '<p class="note">前 30 名 · 按五关总进度排名，每关占 20%。<br>同进度时回合少的优先，再比打断次数。</p>'+
  '<div class="pair">'+button('刷新','refresh')+button(finished()?'返回结算':'继续战斗','return',true)+'</div>');
 if($('submitRun')){
  $('alias').value=handle;
  $('submitRun').onsubmit=submitScore;
  $('submitRun').querySelector('button').disabled=uploading
 }
 loadBoard()
}
async function loadBoard(){
 const board=$('board'),id=++rankFetch;
 board.innerHTML='<p>读取战绩中…</p>';
 const {rows}=await sendRank('?nightmare='+Number(rankNight));
 if(id!==rankFetch||!board.isConnected)return;
 if(!Array.isArray(rows)){board.innerHTML='<p>暂时连不上在线榜，可稍后刷新。</p>'+personalBest(rankNight)+'<p></p>';return}
 if(!rows.length){board.innerHTML='<p>还没有战绩，等你来拿第一名！</p>';return}
 board.innerHTML='<table><thead><tr><th>名次</th><th>骑士</th><th>进度</th><th>回合</th><th>打断</th></tr></thead><tbody></tbody></table>';
 const body=board.querySelector('tbody');
 rows.forEach((r,i)=>{
  const row=body.insertRow();
  for(const value of [i+1,r.nickname,percentage(r.progress),r.turns,r.breaks])row.insertCell().textContent=value
 })
}
async function submitScore(e){
 e.preventDefault();
 if(uploading||!finished()||!!s.nightmare!==rankNight)return;
 const msg=$('feedback'),nick=$('alias').value.trim(),run=s;
 if(!goodName(nick)){msg.textContent='昵称可用 1 至 12 个汉字、字母、数字、下划线或短横线。';return}
 uploading=true;handle=nick;msg.textContent='正在核对战报…';
 $('submitRun').querySelector('button').disabled=true;
 const res=await sendRank('',{player:player(),nickname:nick,seed:s.seed,nightmare:!!s.nightmare,moves:s.moves,oldShieldMoves:s.oldShieldMoves});
 uploading=false;
 if(res.current)put('moon-rank-name',nick);
 if(mode!=='ranking'||!$('submitRun'))return;
 $('submitRun').querySelector('button').disabled=false;
 if(s!==run||rankNight!==!!run.nightmare)return;
 const record=res.current;
 $('feedback').textContent=record?(res.improved?'提交成功 · ':'已保留最佳战绩 · ')+record.nickname+'　'+percentage(record.progress)+' / '+record.turns+' 回合':res.error||'提交失败，请重试。';
 if(record)loadBoard()
}


function personalBest(night){
 const best=records[Number(!!night)][0];
 if(!best)return '<p>本机暂无战绩。</p>';
 return '<p>本机最佳 · '+percentage(Number(best.progress))+' · '+Number(best.turns)+' 回合 · 打断 '+Number(best.breaks)+' 次</p>';
}
rememberRun();
// Scan target is the permanent public game address. Four white modules surround the code.
const qrRows=["1111111010110000101010100001001111111","1000001001111101100011100011001000001","1011101011101000000010000000101011101","1011101011001000100000100110001011101","1011101000110000100001010011001011101","1000001011000111110010101001101000001","1111111010101010101010101010101111111","0000000011011100001101101100000000000","0101011110001010010001011011011101101","1011000011100011111100000001010011010","0000111001001110001010001000101101011","1101010010001000000011010101000001011","0101001000111010010011001100111001110","1010110100110110000001001010001101011","0100011001001111110100110010011110111","0110010111100010111101110101111010010","0100011000001110101000010000001101100","1101010101100110110100100010101010101","0001001101000110000101000110010101111","0111000111000101010111010010011100110","1111101101010011100101111110101111000","0010110010100001110110101100011000110","1101001011000110101000000110001111010","0011000110111110010001100100010010001","1011011000010110101101011011101110010","0000000111100101000011101111000000011","1010101100101100000110010101111100011","0101000011100011010001011100101100101","1111111100111001000001000001111110010","0000000011010100011100011000100010011","1111111011000111100111001011101010101","1000001011101011101010100000100010111","1011101001000100100010001110111111001","1011101010100111100100011011110111011","1011101000101010100101111000010010101","1000001011011010001111111111111000000","1111111000111001010010111101100100011"];
function drawBattleCard(canvas,forest,heroes,run){
 canvas.width=960;canvas.height=1280;
 const c=canvas.getContext('2d'),gold='#ffe197',white='#fff4d7',pale='#bacfea',mint='#99eee5',dark='#0b1228';
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const label=(text,x,y,size,color,align='center',max=822)=>{
  c.font='bold '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  c.textAlign=align;c.fillStyle=color;c.fillText(text,x,y,max)
 };
 const star=(x,y,r,col)=>{rect(x-r*2,y-r/2,r*4,r,col);rect(x-r/2,y-r*2,r,r*4,col);rect(x-r,y-r,2*r,2*r,col)};
 const win=run.phase==='won',stage=win?5:run.stage,enemy=run.route[run.stage];
 rect(0,0,960,1280,dark);
 c.imageSmoothingQuality='high';c.drawImage(forest,-195,0,1350,760);
 const fade=c.createLinearGradient(0,555,0,712);fade.addColorStop(0,'#0b122800');fade.addColorStop(1,dark);rect(0,555,960,160,fade);
 const sprite=(idx,x,w,flip)=>{
  const [sx,sy,sw,sh]=[[0,0,509,495],[520,0,500,495],[1040,0,488,495],[0,508,500,506],[523,524,453,493],[990,500,545,520]][idx];
  c.save();c.translate(x,578);c.fillStyle='#090e28a8';c.beginPath();c.ellipse(0,-18,w*.43,19,0,0,Math.PI*2);c.fill();
  if(flip)c.scale(-1,1);
  c.drawImage(heroes,sx,sy,sw,sh,-w/2,-w*sh/sw,w,w*sh/sw);c.restore()
 };
 sprite(0,254,368,false);sprite(enemy,708,enemy===5?386:350,true);
 for(let [d,col,n] of [[17,'#e0bc77',4],[29,'#896849',2]]){
  c.strokeStyle=col;c.lineWidth=n;c.strokeRect(d,d,960-2*d,1280-2*d)
 }
 for(const x of [28,932])for(const y of [28,1252]){rect(x-16,y-16,32,32,dark);star(x,y,8,gold)}
 const line=(y)=>{rect(75,y,810,2,'#5e574c');rect(451,y-3,58,8,dark);star(480,y,6,gold)};
 c.shadowColor='#060824';c.shadowBlur=8;c.shadowOffsetY=4;
 label('奶娃骑士 · 月眠之森',480,647,55,gold);c.shadowBlur=0;c.shadowOffsetY=0;
 label((run.nightmare?'噩梦':'险境')+'　/　'+(win?'击败国王，五关全通':'止步第 '+(stage+1)+' 关  ·  '+roles[enemy]),480,711,36,white);
 line(754);
 for(const [i,title,n] of [[0,'总进度',percentage(Battle.progress(run))],[1,'战斗回合',run.total],[2,'成功打断',run.breaks]]){
  const x=210+i*270;label(String(n),x,845,62,i===0?gold:mint,'center',248);label(title,x,895,30,pale)
 }
 line(938);
 label('随身遗物  × '+run.items.length,83,1011,32,gold,'left');
 const items=run.items.map(i=>relics[i][1]);
 if(!items.length)label('只带了一把剑就出发了',83,1072,32,white,'left');
 for(let i=0;i<items.length;i+=4)label(items.slice(i,i+4).join(' · '),83,1072+Math.floor(i/4)*47,32,white,'left',555);
 label('b站ramb1e-',83,1201,38,mint,'left');
 const u=5,side=(8+qrRows.length)*u,qx=661,qy=969;
 rect(qx,qy,side,side,'white');
 qrRows.forEach((row,i)=>[...row].forEach((bit,j)=>{if(bit==='1')rect(qx+(j+4)*u,qy+(i+4)*u,u,u,'#070e22')}));
 label('扫码挑战',qx+side/2,1231,26,white);
 return canvas
}
function loadArt(src){
 return new Promise((resolve,reject)=>{
  const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src
 })
}
async function openPoster(){
 const run=s;
 openBox('poster','冒险战报','<div id="posterView" role="status"><p>正在绘制战报…</p></div><div id="posterOptions"></div>'+button('返回结算','return'));
 const view=$('posterView');
 try{
  const [forest,heroes]=await Promise.all([loadArt('forest.webp'),loadArt('heroes.webp')]);
  if(!view.isConnected)return;
  const card=drawBattleCard(document.createElement('canvas'),forest,heroes,run);
  const url=card.toDataURL('image/png'),img=new Image();
  img.src=url;img.alt='奶娃骑士 · '+difficulty()+' · '+percentage(Battle.progress(run))+' · '+run.total+' 回合';
  view.replaceChildren(img);
  const blob=await new Promise(resolve=>card.toBlob(resolve,'image/png'));
  if(!view.isConnected)return;
  const filename='奶娃骑士-'+difficulty()+'-'+run.total+'回合.png';
  posterData={text:img.alt+'\n'+gameLink};
  if(blob&&typeof File==='function'){
   const file=new File([blob],filename,{type:'image/png'});
   if(navigator.canShare?.({files:[file]}))posterData={files:[file]}
  }
  $('posterOptions').innerHTML='<p class="note" id="shareTip">手机可长按图片保存，扫码即可开始挑战。</p><div class="pair"><a id="saveImage">保存图片</a>'+
   button(navigator.share?(posterData.files?'分享海报':'分享链接'):'复制链接','share',true)+'</div>';
  $('saveImage').download=filename;$('saveImage').href=url
 }catch{if(view.isConnected)view.innerHTML='<p>图片加载失败，请检查网络后重试。</p>'+button('重新绘制','poster')}
}
async function sharePoster(){
 const tip=$('shareTip');
 try{
  if(navigator.share){await navigator.share(posterData);return}
  await navigator.clipboard.writeText(gameLink);tip.textContent='已复制游戏链接。'
 }catch(e){
  if(e.name==='AbortError')return;
  tip.textContent='可长按图片保存，或复制游戏链接 '+gameLink;tip.style.userSelect='text';tip.style.webkitUserSelect='text'
 }
}
