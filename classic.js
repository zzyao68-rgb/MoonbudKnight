'use strict';
const $=id=>document.getElementById(id), pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const roles=['骑士奶娃','游侠奶娃','星术奶娃','盾卫奶娃','影刃奶娃','国王奶娃'];
const patterns=[[],[['穿叶箭',0],['连珠箭',4],['瞄准',-5,6]], [['星火',-2],['坠星',7],['月幕',-6,9]], [['盾击',-3,6],['重锤',5],['铁壁',-5,10]], [['突袭',4],['飞刃',-3],['影袭',2]], [['王之剑',0],['金冠',-6,12],['月蚀',8],['王之怒',3]]];
const relics=[
 ['blade','磨刀石','攻击技能每段伤害 +3。'],
 ['shield','霜纹盾','格挡多获得 7 点护盾。'],
 ['heart','琥珀心','生命上限 +22，立刻回复 30 点生命。'],
 ['flame','紫焰芯','月焰斩伤害 +14。'],
 ['potion','不竭泉','每个回合开始时，回复 4 点生命。'],
 ['crest','破晓星','每场战斗第一回合，攻击技能每段伤害 +8。'],
 ['chest','荆棘甲','使用格挡时，额外对敌人造成 9 点伤害。'],
 ['gem','月光石','每回合有 4 点行动力，四个技能仍各限一次。'],
 ['crown','余晖冠','生命不超过一半时，每段攻击伤害 +7。'],
 ['book','回响书','普通斩击变为两连击。']
];
const storeKey='moon-knight4', get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let s=get(storeKey,null),busy=false,muted=get('quietMoon',false),audio=null,mode='';
const has=i=>s.items.includes(i),cap=()=>has(7)?4:3;
function intent(){
 const r=s.route[s.stage],a=patterns[r], [name,delta,armor=0]=a[(s.turn-1)%a.length];
 return {name,damage:Math.max(1,[10,14,17,20,23][s.stage]+delta+(r===5&&s.ehp<=70?3:0)+Math.max(0,s.turn-6)*2),armor}
}
function fresh(){
 s={route:[...shuffle([1,2]),...shuffle([3,4]),5],stage:0,hp:78,max:78,items:[],phase:'play',total:0};
 enter()
}
function enter(){
 s.turn=0;s.eMax=[44,62,84,106,158][s.stage];s.ehp=s.eMax;s.armor=0;s.phase='play';nextTurn();s.log=s.stage===0?'选一个技能，开始你的第一场决斗':s.stage===4?'国王奶娃挡住了月眠城的大门':'抵达'+['林间小径','萤火溪','旧石桥','月影关','月眠城'][s.stage]+' · '+roles[s.route[s.stage]]+'发起挑战';
}
function nextTurn(){
 s.turn++;s.total++;s.used=[];s.ap=cap();s.def=0;
 if(has(4))s.hp=Math.min(s.max,s.hp+4);
 s.special=pick([0,1,2,3,4].filter(i=>i!==s.special))
}
function hand(){
 const boost=(has(0)?3:0)+(has(5)&&s.turn===1?8:0)+(has(8)&&s.hp*2<=s.max?7:0);
 const attack=(name,n,count=1,cost=1,other={})=>({name,n:n+boost,count,cost,...other});
 return [attack('斩击',9,has(9)?2:1),{name:'格挡',n:has(6)?9:0,count:1,guard:10+(has(1)?7:0),cost:1},attack('月焰斩',21+(has(3)?14:0),1,2),
 [attack('汲取',6,1,1,{heal:5}),attack('盾刺',7,1,1,{guard:6}),attack('双刃',6,2),{name:'甘露',heal:10,cost:1},attack('追击',s.ehp<=s.eMax/2?18:10)][s.special]]
}
function desc(c){
 let a=[];if(c.n)a.push(c.n+(c.count>1?'×2':'')+' 伤害');if(c.guard)a.push(c.guard+' 护盾');if(c.heal)a.push('回 '+c.heal);
 return a.length===1?(c.heal?'回复 '+c.heal+' 生命':(c.n?'造成 ':'获得 ')+a[0]):(c.n+' 伤害 · '+(c.guard?c.guard+' 盾':'回 '+c.heal))
}
function save(){put(storeKey,s)}
function tone(freq,dur,type='sine',vol=.05,delay=0,end=freq){
 if(muted)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+dur+.02)}catch{}
}
function ding(){[392,523,659,784].forEach((v,i)=>tone(v,.35,'triangle',.1,i*.095))}
function soundUI(){$('sound').innerHTML=ic(muted?'mute':'sound');$('sound').title=muted?'开启音效':'关闭音效';$('sound').setAttribute('aria-label',$('sound').title)}
$('sound').onclick=()=>{muted=!muted;put('quietMoon',muted);soundUI();tone(660,.17)};
const sheet=new Image();
function sprites(){
 if(!sheet.naturalWidth)return;
 const crop=[[0,0,509,495],[520,0,500,495],[1040,0,488,495],[0,508,500,506],[523,524,453,493],[990,500,545,520]];
 for(let [key,n] of [['hero',0],['enemy',s.route[s.stage]]]){
 const c=$(key).querySelector('canvas'),ctx=c.getContext('2d');if(c.dataset.n===String(n))continue;
 c.dataset.n=n;ctx.clearRect(0,0,160,160);ctx.save();if(n){ctx.translate(160,0);ctx.scale(-1,1)}
 let [x,y,w,h]=crop[n],ratio=(n===5?160:150)/Math.max(w,h);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(sheet,x,y,w,h,(160-w*ratio)/2,160-h*ratio,w*ratio,h*ratio);ctx.restore()
 }
}
sheet.onload=sprites;sheet.src='heroes.webp';
function render(){
 sprites();let enemy=s.route[s.stage],it=intent();
 document.querySelector(".art").style.filter=["none","hue-rotate(-18deg)","hue-rotate(25deg)","hue-rotate(42deg)","hue-rotate(72deg) saturate(1.22)"][s.stage];
 $('foe').textContent=roles[enemy];$('rank').textContent=(enemy===5?'首领':'Lv. '+(s.stage+1));$('lv').textContent='Lv. '+(s.stage+1);
 for(let id of ['hp','ehp']){let max=id==='hp'?s.max:s.eMax;$(id).style.width=100*s[id]/max+'%';$(id+'Text').textContent=s[id]+' / '+max}
 $('def').innerHTML=ic('shield')+'护盾 '+s.def;
 $('intent').innerHTML=(s.armor?ic('shield')+s.armor+' · ':'')+ic('blade')+it.name+' '+it.damage;
 $('turn').textContent='第 '+s.turn+' 回合';$('count').textContent=s.items.length;
 $('ap').innerHTML=Array.from({length:cap()},(_,i)=>'<i class="'+(i>=s.ap?'empty':'')+'">'+tile('gem')+'</i>').join('');
 $('ap').setAttribute('aria-label','剩余 '+s.ap+' 点行动力');
 $('route').innerHTML=s.route.map((r,j)=>(j?'<em></em>':'')+'<b class="'+(j<s.stage?'done':j===s.stage?'on':'')+'">'+(j<s.stage?'✓':r===5?ic('crown'):j+1)+'</b>').join('');
 $('log').textContent=s.log;
 $('hand').innerHTML=hand().map((c,j)=>'<button class="skill" '+((busy||s.used.includes(j)||s.ap<c.cost||s.phase!=='play')?'disabled':'')+' data-k="'+j+'" aria-label="'+c.name+' 消耗'+c.cost+' 行动力 '+desc(c)+'">'+ic(['blade','shield','flame',['potion','shield','blade','potion','blade'][s.special]][j])+'<span><b>'+c.name+'</b><small>'+(s.used.includes(j)?'本回合已使用':desc(c))+'</small></span><span class="cost">'+ic('gem')+c.cost+'</span></button>').join('');
 $('end').disabled=busy||s.phase!=='play';$('bag').disabled=$('help').disabled=busy;
}
const modal=$('modal');
function openBox(key,title,body){
 mode=key;modal.innerHTML='<h2>'+title+'</h2>'+body;if(!modal.open)modal.showModal();modal.scrollTop=0
}
const button=(text,act,gold=false)=>'<button class="'+(gold?'gold':'')+'" data-act="'+act+'">'+text+'</button>';
const row=(i,select=false)=>{let r=relics[i],t=select?'button':'div';return '<'+t+' class="row" data-act="r'+i+'">'+ic(r[0])+'<span><b>'+r[1]+'</b>'+r[2]+'</span></'+t+'>'};
function showPhase(){
 if(s.phase==='loot')openBox('loot','胜利 · 挑选遗物','<p>休整后生命 '+s.hp+' / '+s.max+'　·　下一战 '+roles[s.route[s.stage+1]]+'</p>'+s.choices.map(i=>row(i,true)).join('')+'<p>三选一，效果持续到本次冒险结束。</p>');
 if(['won','lost'].includes(s.phase)){
 let won=s.phase==='won';
 openBox('result',won?'月眠城的晨光':'骑士奶娃睡着了', '<p>'+(won?'国王奶娃摘下王冠。天亮了，六只奶娃一起回家吃早饭。':'倒在了'+roles[s.route[s.stage]]+'面前。进入新版挑战，试试新的遗物组合。')+'</p><p>通过 '+(won?5:s.stage)+' / 5 关　 ·　 共 '+s.total+' 回合</p><p>'+s.items.map(i=>relics[i][1]).join(' · ')+'</p>'+button('进入新版挑战','new',true))
 }
}
$('bag').onclick=()=>openBox('bag','随身遗物',s.items.map(i=>row(i)).join('')+(!s.items.length?'<p>打赢第一场决斗后，可以从三件随机遗物中选择一件。</p>':'')+button('返回战斗','back'));
$('help').onclick=()=>openBox('help','冒险手册','<section><p>在天亮前，和五只守夜奶娃决斗，唤醒月眠城。</p><p><strong>行动力</strong>　蓝水晶表示行动力。技能右上角为消耗，每招每回合限用一次。前三招固定，第四招每回合随机变化。</p><p><strong>敌方预告</strong>　对方血条下的剑标明下一击伤害。格挡能抵消本回合伤害，护盾下回合清零。敌人残余护盾会在它出手时刷新。</p><p><strong>回合</strong>　没有可用招式时自动结束回合，也能提前结束。第七回合起对手逐渐变强，国王在生命不超过 70 时额外增加 3 点伤害。</p><p><strong>冒险</strong>　过关回复 12 点生命，选一件遗物。失败后重新随机开局。进度保存在当前浏览器。</p><p>键盘 1–4 使用技能，空格结束回合。</p></section>'+button('继续战斗','back',true)+button('重新开始','confirm'));
modal.oncancel=e=>{if(['loot','result'].includes(mode))e.preventDefault()};
modal.onclick=e=>{
 let a=e.target.closest('button')?.dataset.act;if(!a)return;
 if(a==='confirm'){openBox('confirm','放弃这次冒险？','<p>保留旧进度，返回新版挑战。</p>'+button('继续战斗','back',true)+button('进入新版挑战','new'));return}
 if(a==='new'){location.href='./';return}
 if(mode==='loot'&&a[0]==='r'){let n=+a.slice(1);if(!s.choices.includes(n))return;
 s.items.push(n);if(n===2){s.max+=22;s.hp=Math.min(s.hp+30,s.max)}s.stage++;enter();save();ding()}
 modal.close();render()
};
const sleep=t=>new Promise(r=>setTimeout(r,t));
function attackAnim(who){
 let dir=who==='hero'?1:-1;
 $(who).animate([{transform:'translateX(0)'},{transform:'translateX('+(-dir*3)+'vw)',offset:.24},{transform:'translateX('+dir*16+'vw) translateY(-5%)',offset:.51},{transform:'translateX(0)'}],{duration:370,easing:'ease-out'})
}
function hit(who,txt,col,slash=false){
 const el=$(who),rect=el.getBoundingClientRect(),field=$('fx').getBoundingClientRect();
 let x=parseFloat(getComputedStyle(el).left),y=rect.top-field.top+rect.height*.53;
 effects.push({x,y,t:performance.now(),txt,col,slash,seeds:Array.from({length:20},()=>[Math.random()*6.28,Math.random()*80+15])});
 if(slash)el.animate([{filter:'brightness(2.5)',transform:'translateX(-4px)'},{transform:'translateX(6px)'},{transform:'translateX(-4px)'},{transform:'none',filter:'none'}],240)
}
async function use(k){
 if(busy||modal.open||s.phase!=='play'||s.used.includes(k))return;
 let c=hand()[k];if(!c||s.ap<c.cost)return;
 busy=true;s.used.push(k);s.ap-=c.cost;
 let amount=0,healed=0;
 if(c.guard){s.def+=c.guard;hit('hero','盾 +'+c.guard,'#86eaff');tone(320,.2,'triangle',.1,0,620)}
 if(c.heal){healed=Math.min(s.max-s.hp,c.heal);s.hp+=healed;hit('hero','+'+healed,'#85ffba');tone(525,.25,'sine',.09,0,890)}
 if(c.n){
 attackAnim('hero');tone(540,.13,'triangle',.09,0,120);
 for(let n=0;n<c.count;n++){
 let block=Math.min(s.armor,c.n);s.armor-=block;let d=c.n-block;amount+=d;s.ehp=Math.max(s.ehp-d,0);
 await sleep(145);hit('enemy',d?'−'+d:'格挡',k===2?'#f2a3ff':'#ffe59a',true);tone(k===2?180:120,.18,'sawtooth',.04,0,42)
 }}
 s.log=c.name+'　'+[c.n?'造成 '+amount+' 伤害':'',c.guard?'护盾 +'+c.guard:'',c.heal?'生命 +'+healed:''].filter(Boolean).join(' · ');
 render();
 if(!s.ehp){
 if(s.stage===4)s.phase='won';else{s.hp=Math.min(s.max,s.hp+12);s.phase='loot';s.choices=shuffle(relics.map((_,i)=>i).filter(i=>!has(i))).slice(0,3)}
 save();await sleep(410);ding();busy=false;render();showPhase();return
 }
 if(!hand().some((v,j)=>!s.used.includes(j)&&v.cost<=s.ap)){await sleep(460);return counter()}
 busy=false;render();save()
}
async function counter(){
 busy=true;let a=intent();s.log=roles[s.route[s.stage]]+'使用了'+a.name;render();
 attackAnim('enemy');tone(260,.25,'triangle',.08,0,70);await sleep(185);
 let d=Math.max(a.damage-s.def,0);s.hp=Math.max(0,s.hp-d);s.armor=a.armor;s.def=Math.max(0,s.def-a.damage);
 hit('hero',d?'−'+d:'完全格挡',d?'#ff967e':'#95e6ff',!!d);tone(d?134:740,.25,'triangle',.13,0,d?34:450);render();await sleep(450);
 if(!s.hp){s.phase='lost';tone(230,.65,'sine',.11,0,72)}
 else {nextTurn();s.log=a.name+' · '+(d?'你受到了 '+d+' 点伤害':'伤害已全部格挡')+(a.armor?' · 对手护盾 +'+a.armor:'')}
 busy=false;render();save();showPhase()
}
$('end').onclick=()=>{if(!busy&&s.phase==='play'&&!modal.open)counter()};
$('hand').onclick=e=>{let b=e.target.closest('button');if(b)use(+b.dataset.k)};
document.onkeydown=e=>{if(e.repeat||modal.open||busy||e.ctrlKey||e.metaKey||e.altKey)return;if('1234'.includes(e.key))use(+e.key-1);if(e.code==='Space'){e.preventDefault();$('end').click()}};
let effects=[];
const sparks=Array.from({length:54},()=>[Math.random(),Math.random(),Math.random()*10]);
function draw(t){
 for(let id of ['sky','fx']){
 let canvas=$(id),g=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 g.clearRect(0,0,w,h);
 if(id==='sky'){
 for(let [a,b,c] of sparks){let x=a*w+Math.sin(t/1510+c)*12,y=b*h*.72+Math.cos(t/1800+c)*13;
 g.globalAlpha=.55+.45*Math.sin(t/640+c);g.fillStyle=c<6?'#ffec8f':'#9beaff';g.fillRect(Math.round(x),Math.round(y),c<3?3:2,c<3?3:2)}
 }else{
 effects=effects.filter(e=>t-e.t<820);
 for(let {x,y,t:start,txt,col,slash,seeds} of effects){
 let p=Math.max(0,(t-start)/820);g.globalAlpha=Math.min(1,(1-p)*3);g.fillStyle=col;
 for(let [ang,v] of seeds){let r=v*Math.sqrt(p);g.fillRect(x+Math.cos(ang)*r,y+Math.sin(ang)*r+p*p*38,4*(1-p),4*(1-p))}
 if(slash&&p<.27){g.strokeStyle='#fff8c9';g.lineWidth=7*(1-p*3);g.beginPath();g.moveTo(x-43,y+36);g.lineTo(x+43,y-36);g.stroke()}
 g.font='900 '+(w<600?24:35)+'px monospace';g.textAlign='center';g.lineWidth=6;g.strokeStyle='#12102c';g.strokeText(txt,x,y-20-70*p);g.fillText(txt,x,y-20-70*p)
 }}
 }requestAnimationFrame(draw)
}
if(!s)fresh();save();soundUI();render();showPhase();requestAnimationFrame(draw);
