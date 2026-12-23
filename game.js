'use strict';
const $=id=>document.getElementById(id);
const {roles,relics,encounters,R,risky}=Battle,storeKey='moon-knight-challenge-v2';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const freshRun=(night=false)=>Battle.fresh(crypto.getRandomValues(new Uint32Array(1))[0],night);
let s=get(storeKey,null)||freshRun(),muted=get('quietMoon',false),audio=null,mode='',busy=false;
if(!s.moves&&s.phase==="play"&&!s.stage&&!s.actions&&s.total===1&&s.swap)s.moves=[];
// Preserve the exact pre-update turn history when the server verifies an existing save.
if(s.oldShieldMoves==null)s.oldShieldMoves=s.items.includes(R.buckler)&&s.moves?s.moves.length:0;
const save=()=>put(storeKey,s);
const difficulty=()=>s.nightmare?'噩梦':'险境';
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
// Keep combat responsive while a slow connection loads or retries the artwork.
const forestSheet=new Image();
function loadSceneArt(image,path,ready){
 let retries=0,waiting=false,complete=false;
 const request=()=>{waiting=false;image.src=path+(retries?'?retry='+retries:'')};
 image.onload=()=>{complete=true;ready()};
 image.onerror=()=>{
  if(complete||waiting||retries>=2)return;
  waiting=true;
  const delay=[800,2800][retries++];
  setTimeout(request,delay)
 };
 globalThis.addEventListener?.('online',()=>{
  if(!complete&&!waiting&&image.complete&&!image.naturalWidth){
   retries=0;request()
  }
 });
 request()
}
loadSceneArt(sheet,'heroes.webp',sprites);
loadSceneArt(forestSheet,'forest.webp',()=>{
 document.documentElement.style.setProperty('--forest-image','url("'+forestSheet.src+'")')
});
const modal=$('modal');
const has=i=>s.items.includes(i);
const sign=n=>n>0?'+'+n:'−'+Math.abs(n);
// Each turn gets one animation, even if the new roll matches the last one.
// Restoring a saved turn never rolls the die or replays its animation.
let shownTurn=s.total;
function renderDie(){
 const el=$('roll'),fresh=shownTurn!==s.total;
 shownTurn=s.total;
 el.hidden=!s.roll;
 if(!s.roll){el.innerHTML='';return}
 if(!fresh&&el.innerHTML)return;
 const label='恶魔骰子 · 第 '+s.turn+' 回合'+(s.dieFace?'掷出 '+s.dieFace+' 点':'')+' · 攻击伤害 '+sign(s.roll);
 el.title=label;
 el.setAttribute('aria-label',label);
 el.className=(s.roll>0?'lucky ':'')+(fresh?'toss':'');
 el.innerHTML=ic(s.dieFace?'die'+s.dieFace:'die')+'<b>'+sign(s.roll)+'</b>'
}
function describe(c){
 if(c.sealed)return '混沌之眼已封印';
 if(!c.remaining)return '本回合已使用';
 if(c.price>=s.hp)return '生命不足，需留 1 血';
 const dmg=c.count>1&&c.total%c.count===0?c.total/c.count+'×'+c.count:c.total;
 return [c.attack?dmg+' 伤害':'',c.strip?'破盾 '+c.strip:'',c.guard?c.guard+' 盾':'',c.heal?'回 '+c.heal+' 血':'',c.price?'耗 '+c.price+' 血':''].filter(Boolean).join(' · ')||'0 盾'
}
function advice(it){
 if(it.type==='charge')return it.broken?'已打断 · 这回合对方无法出手':'蓄力 · 再打 '+(it.need-s.power)+' 点可打断'+(it.hammer?'，失败增伤 8 已计入':'，破盾也算');
 if(it.type==='counter')return it.angry?'反制已触发 · 敌方伤害 +'+it.retaliate:
 (s.strikes?'反制 · 再用攻击技':'反制 · 本回合用两招攻击')+'，敌方伤害 +'+it.retaliate;
 if(it.type==='ward')return '架盾 · 对方出手后获得 '+it.armor+' 点护盾';
 if(it.rage)return '狂暴 · 国王每招伤害 +4，已计入预告';
 if(it.late)return '久战 · 敌方伤害 +'+it.late+'，已计入预告';
 if(has(R.buckler))return '直击 · 回合结束保留余盾，换敌人时清空';
 return has(R.crystal)?'直击 · 最多保留 6 点余盾到下回合':'直击 · 格挡可抵消伤害，回合结束清盾'
}
function render(){
 const it=Battle.intent(s),enemy=s.route[s.stage],cards=Battle.hand(s),lock=busy||s.phase!=='play';
 sprites();
 const art=document.querySelector('.art');
 if(art.dataset.stage!==String(s.stage)){
 art.dataset.stage=s.stage;art.style.filter=['none','hue-rotate(-18deg)','hue-rotate(25deg)','hue-rotate(42deg)','hue-rotate(72deg) saturate(1.22)'][s.stage];
 }
 $('foe').textContent=roles[enemy];$('rank').textContent=enemy===5?(it.rage?'狂暴':'首领'):'Lv. '+(s.stage+1);$('lv').textContent=difficulty();
 for(let id of ['hp','ehp']){let max=id==='hp'?s.max:s.eMax;$(id).style.width=100*s[id]/max+'%';$(id+'Text').textContent=s[id]+' / '+max}
 const loss=it.loss;
 renderDie();
 $('def').innerHTML=ic('shield')+s.def+' · '+(loss>=s.hp?'致命 '+loss:loss?'将受 '+loss:'免伤');
 if(it.glass)$('def').innerHTML+='<span class="glass">含王冠 7</span>';
 $('def').classList.toggle('fatal',loss>=s.hp);
 $('intent').innerHTML=(s.armor?ic('shield')+s.armor+' ':'')+ic(it.type==='charge'?'flame':it.type==='counter'?'twin':'blade')+it.name+' '+it.damage;
 $('intent').classList.toggle('broken',it.broken);
 $('turn').textContent='第 '+s.turn+' 回合';$('count').textContent=s.items.length+s.gifts.length;
 $('ap').classList.toggle('dense',Battle.cap(s)>4);
 $('ap').innerHTML=Array.from({length:Battle.cap(s)},(_,i)=>'<i class="'+(i>=s.ap?'empty':'')+'">'+tile('gem')+'</i>').join('');
 $('ap').setAttribute('aria-label','剩余 '+s.ap+' 点行动力');
 $('route').innerHTML=s.route.map((r,j)=>(j?'<em></em>':'')+'<b class="'+(j<s.stage?'done':j===s.stage?'on':'')+'">'+(j<s.stage?'✓':r===5?ic('crown'):j+1)+'</b>').join('');
 $('rule').textContent=advice(it);$('rule').className=it.broken?'ok':it.type;
 $('log').textContent=enemy===5&&s.ehp<=70&&!it.rage&&s.ehp>0?'下回合狂暴 · 国王攻击永久 +4':s.log;
 if(s.dieFace&&s.phase==='play'&&!s.used.length&&!s.swapped){
  const rollText='掷出 '+s.dieFace+' 点 · 攻击 '+sign(s.roll);
  $('log').textContent=s.turn===1?'恶魔骰子'+rollText:rollText+' ｜ '+s.log
 }
 if(s.mirror&&!s.strikes&&!s.swapped)$('log').textContent+=' · 镜甲首击 +'+s.mirror;
 $('hand').innerHTML=cards.map((c,j)=>{
  const info=describe(c),available=c.remaining&&!c.sealed&&s.hp>c.price;
  const hint=available&&c.tip?'<span class="condition">'+c.tip+'</span>':'';
  const count=c.limit>1?' <em>'+c.remaining+'/'+c.limit+'</em>':'';
  const energy=c.sealed?'封印':ic('gem')+c.cost;
  const label=c.name+(c.sealed?'':' 消耗'+c.cost+' 行动力 ')+info+(available?' '+c.tip:'')+(c.limit>1?' 剩余'+c.remaining+'次':'');
  return '<button class="skill" '+(lock||!Battle.legal(s,j,cards)?'disabled':'')+' data-k="'+j+'" aria-label="'+label+'">'+ic(c.icon)+'<span><b>'+c.name+count+'</b><small>'+info+hint+'</small></span><span class="cost">'+energy+'</span></button>'
 }).join('');
 $('end').disabled=lock;$('ranks').disabled=$('bag').disabled=$('help').disabled=busy;
 const price=Battle.swapPrice(s);
 $('swap').disabled=lock||!Battle.canSwap(s);
 $('swap').textContent=!s.swap?'已换':price?'换招 −4血':'换招';
 $('swap').classList.toggle('blood',!!(s.swap&&price));
 $('swap').title=(has(R.bell)?'每回合一次，首击伤害 +6。':'每场一次。')+'出招前重抽后两招。'+(price?'消耗 4 点生命，至少保留 1 点。':'本次免费。')+(has(R.feather)&&!s.swaps?'行动力 +1。':'')
}
function openBox(key,title,body){
 mode=key;modal.innerHTML='<h2>'+title+'</h2>'+body;if(!modal.open)modal.showModal();modal.scrollTop=0
}
const button=(text,act,gold=false)=>'<button class="'+(gold?'gold':'')+'" data-act="'+act+'">'+text+'</button>';
const choice=(name,desc,icon,value,disabled=false)=>'<button class="row" data-act="'+value+'" '+(disabled?'disabled':'')+'>'+ic(icon)+'<span><b>'+name+'</b>'+desc+'</span></button>';
function description(i){
 const [,name,benefit,penalty,build]=relics[i];
 return '<span class="relicText"><b>'+name+
  (penalty?'<em class="risk">双刃剑</em>':'')+(build?'<em>'+build+'</em>':'')+
  '</b>'+benefit+(penalty?'<span class="penalty">'+penalty+'</span>':'')+'</span>'
}
function row(i,kind=''){
 const body=ic(relics[i][0])+description(i);
 if(!kind)return '<div class="row">'+body+'</div>';
 const market=kind==='market',on=market&&s.market.chosen.includes(i);
 const attr=market?' aria-pressed="'+on+'" '+(!on&&s.market.chosen.length===2?'disabled':''):'';
 return '<button class="row'+(market?' multi':'')+'" data-act="r'+i+'"'+attr+'>'+body+(market?'<span class="tick">'+(on?'✓':'')+'</span>':'')+'</button>'
}
function inventory(){
 return s.items.map(i=>row(i)).join('')+s.gifts.map(i=>'<div class="row">'+ic('crest')+'<span><b>'+encounters[i][4]+'</b>'+encounters[i][5]+'</span></div>').join('')
}
function bag(){
 openBox('bag','随身遗物',button('返回战斗','back',true)+
  (inventory()||'<p>打赢第一战后，可以从三件遗物中选择一件。</p>')+
  button('遗物图鉴 · '+relics.length+' 件','codex'))
}
function codex(risk=true){
 const entries=relics.map((v,i)=>i).filter(i=>risky(i)===risk);
 openBox('codex','遗物图鉴','<div class="tabs">'+button('返回','bag')+
  button('双刃剑 · 16','risk',risk)+button('普通 · 20','safe',!risk)+'</div>'+
  entries.map(i=>row(i)).join('')+button('返回随身遗物','bag'))
}
function eventBox(){
 const [name,safe,risk,detail]=encounters[s.event],deal=s.event===2?relics[s.offer]:null;
 const line=deal?'损失 8 点生命，获得「'+deal[1]+'」。'+deal[2]+(deal[3]?'<span class="penalty">双刃剑 · '+deal[3]+'</span>':''):detail;
 let disabled=s.event===2?s.hp<=8:s.event===1&&s.hp<=10;
 openBox('event','奇遇 · '+name,'<p>生命 '+s.hp+' / '+s.max+'　·　即将迎战'+roles[s.route[s.stage+1]]+'</p>'+
 choice(safe,'回复 '+Battle.healing(s,14)+' 点生命。','potion','rest')+choice(risk,line+(disabled?' 生命不足。':''),deal?deal[0]:'crest','trade',disabled)+'<p>选择后进入下一战。</p>')
}
function marketBox(){
 const n=s.market.chosen.length;
 openBox('market','黑市契约','<p>生命上限已降低 16 点，现为 '+s.max+' 点。<br>选取两件普通遗物，再点一次可取消。</p>'+
  s.market.options.map(i=>row(i,'market')).join('')+
  '<button class="gold" data-act="claim" '+(n!==2?'disabled':'')+'>收下遗物　'+n+' / 2</button>')
}
function showPhase(){
 // A saved post-fight choice must also be presented when resuming a run.
 if(s.phase==='event')return eventBox();
 if(s.phase==='market')return marketBox();
 if(s.phase==='loot')openBox('loot','胜利 · 挑选遗物','<p>生命 '+s.hp+' / '+s.max+(s.restored?'（+'+s.restored+'）':'')+' · 下一战 '+roles[s.route[s.stage+1]]+'</p>'+
 s.choices.map(i=>row(i,'loot')).join('')+'<p>三选一，效果持续到本次冒险结束。</p>'+
 (s.items.length?'<details><summary>查看随身遗物</summary>'+inventory()+'</details>':''));
 if(['won','lost'].includes(s.phase)){
 if(typeof rememberRun==='function')rememberRun();
 const won=s.phase==='won',a=s.cause;
 let desc=won?'国王收起了佩剑。天亮了，六只奶娃一起回家吃早饭。':
 roles[s.route[s.stage]]+'的「'+a.name+'」造成 '+a.damage+' 点伤害，护盾抵消 '+a.def+' 点，'+(a.glass?'玻璃王冠额外扣 7 点，':'')+'共失去 '+a.hurt+' 点生命。';
 const hint=won?'':a.angry?'反制时只用一个带伤害的技能。带荆棘甲的格挡也算攻击。':a.type==='charge'?'蓄力时优先打断。开招前可以点「换招」再试一次。':'试试在关键回合先算斩杀线，保留行动力用于格挡。';
 openBox('result',won?'月眠城的晨光':'骑士奶娃倒下了','<p>'+desc+'</p><p>'+hint+'</p><p><strong>'+difficulty()+' · 通过 '+(won?5:s.stage)+' / 5 关</strong>　'+s.total+' 回合　打断 '+s.breaks+' 次</p><p>'+s.items.map(i=>relics[i][1]).join(' · ')+'</p>'+'<div class="pair">'+button('分享海报','poster')+button('在线排行榜','rank')+'</div>'+button('再来一局 · '+difficulty(),'new',true)+button(s.nightmare?'切换到险境':'挑战噩梦','switch')+'<div class="signed">b站ramb1e-</div>')
 }
}
$('bag').onclick=bag;
$('help').onclick=()=>{
 const legacy=get('moon-knight4',null);
 openBox('help','冒险手册','<p>V2.2.1 · '+difficulty()+' · 第 '+(s.stage+1)+' 战</p>'+button('继续战斗','back',true)+
 '<section><p><strong>出招</strong>　蓝水晶是行动力。斩击与格挡固定，后两招每回合重抽。默认每招每回合限用一次，无招可用时自动结束回合。</p>'+
 '<p><strong>换招</strong>　每场有一次免费机会。在任意回合出招前，可重抽后两招。敌人的行动与骰子结果保持不变。</p>'+
 '<p><strong>蓄力</strong>　单回合打够指定伤害可跳过敌方攻击，打在护盾上也算。多段伤害相加。</p>'+
 '<p><strong>反制</strong>　使用第二个带伤害的技能会提高对方本回合的伤害。多段攻击只算一招。带荆棘甲的格挡也算攻击。</p>'+
 '<p><strong>攻防</strong>　默认在敌人行动后清盾。永冻冰晶最多保留 6 点到下回合。持有残破圆盾时，回合结束保留全部余盾，换敌人时清空。追击在敌方生命不超过一半时增加 8 点伤害，疾刺在本回合第一招使用时增加 8 点。卡面数值已算入全部加成。</p>'+
 '<p><strong>久战</strong>　每场从第 6 回合起，对方每回合再加 3 点伤害。国王降至 70 血或以下，从下回合起额外增加 4 点。预告包含这些加成。</p>'+
 '<p><strong>遗物</strong>　打开「遗物」可查看全部 36 件图鉴。双刃剑的代价以粉色标出。每招加成只算一次，每段加成按攻击段数计算。主动耗血需至少留下 1 点生命。</p>'+
 '<p><strong>旅途</strong>　过关回复 '+Battle.healing(s,Battle.BAL.recovery)+' 点生命。第 2、4 战后有随机奇遇。噩梦难度的每个敌人额外增加 4 点生命和 2 点攻击。</p>'+
 '<p>进度保存在当前浏览器。键盘 1–4 出招，空格结束回合，R 换招。</p></section>'+
 button('重新开始','confirm')+button(s.nightmare?'切换到险境':'挑战噩梦','difficulty')+(legacy&&['play','loot'].includes(legacy.phase)?button('继续旧版存档','old'):''))
};
function optionalPanel(action){
 if(action==='rank'&&typeof openRanks==='function')return openRanks(s.nightmare);
 if(action==='poster'&&typeof openPoster==='function')return openPoster();
 const result=s.phase==='lost'||s.phase==='won';
 openBox('unavailable','网络不稳定','<p>战报和排行榜还没加载好。可以继续游戏，联网后刷新页面再试。</p>'+button(result?'返回结算':'继续战斗','resume',true))
}
$('ranks').onclick=()=>{if(!busy&&!modal.open)optionalPanel('rank')};
modal.oncancel=e=>{
 if(mode==='unavailable'&&s.phase!=='play'){e.preventDefault();showPhase();return}
 if(mode==='poster'||mode==='ranking'){e.preventDefault();socialBack();return}
 if(['loot','result','event','market'].includes(mode))e.preventDefault()};
modal.onclick=e=>{
 let target=e.target.closest('button'),a=target?.dataset.act;if(!a||target.disabled)return;
 if(a==='rank'||a==='poster'){optionalPanel(a);return}
 if(mode==='ranking'||mode==='poster'){socialAction(a);return}
 if(a==='codex'||a==='safe'||a==='risk'){codex(a!=='safe');return}
 if(a==='bag'){bag();return}
 if(mode==='market'){
  if(a==='claim'){if(!Battle.claimMarket(s))return;ding()}
  else if(a[0]==='r'){
   if(Battle.chooseMarket(s,+a.slice(1))){save();marketBox();tone(610,.09)}
   return
  }else return
 }
 if(a==='confirm'||a==='difficulty'){
 let diff=a==='difficulty';
 openBox('confirm',diff?'切换难度？':'重新开始？','<p>放弃本局进度，重新抽取敌人、技能和奇遇。</p>'+button('继续战斗','back',true)+button(diff?'确认切换':'确认重开',diff?'switch':'new'));return}
 if(a==='old'){location.href='classic.html';return}
 if(a==='new'||a==='switch'){s=freshRun(a==='switch'?!s.nightmare:s.nightmare);ding()}
 if(mode==='loot'&&a[0]==='r'){if(!Battle.loot(s,+a.slice(1)))return;ding()}
 if(mode==='event'){if(!Battle.event(s,a==='trade'))return;ding()}
 save();render();
 // Keep the dialog open when chaining a reward, contract and encounter.
 if(s.phase==='play')modal.close();else showPhase()
};
const sleep=t=>new Promise(r=>setTimeout(r,t));
function attackAnim(who){
 let dir=who==='hero'?1:-1;
 $(who).animate([{transform:'translateX(0)'},{transform:'translateX('+(-dir*3)+'vw)',offset:.24},{transform:'translateX('+dir*16+'vw) translateY(-5%)',offset:.51},{transform:'translateX(0)'}],{duration:370,easing:'ease-out'})
}
function hit(who,txt,col,slash=false,offset=0){
 const el=$(who),rect=el.getBoundingClientRect(),field=$('fx').getBoundingClientRect();
 let x=parseFloat(getComputedStyle(el).left),y=rect.top-field.top+rect.height*.53+offset;
 effects.push({x,y,t:performance.now(),txt,col,slash,seeds:Array.from({length:20},()=>[Math.random()*6.28,Math.random()*80+15])});
 if(slash)el.animate([{filter:'brightness(2.5)',transform:'translateX(-4px)'},{transform:'translateX(6px)'},{transform:'translateX(-4px)'},{transform:'none',filter:'none'}],240)
}
// Resolve a tap immediately. Only lock controls once the turn is committed.
function use(k){
 if(busy||modal.open||!Battle.legal(s,k))return;
 const {c,hurt,restored,shieldHit,broke}=Battle.move(s,k);
 if(c.price)hit('hero','−'+c.price+' 血','#ff9aa9',false,36);
 if(c.guard){hit('hero','盾 +'+c.guard,'#86eaff');tone(320,.2,'triangle',.1,0,620)}
 if(restored){hit('hero','+'+restored,'#85ffba',false,c.guard?-34:0);tone(525,.25,'sine',.09,0,890)}
 if(c.total||shieldHit){
  attackAnim('hero');tone(540,.13,'triangle',.09,0,120);
  hit('enemy',broke?'打断 −'+hurt:hurt?'−'+hurt:'破盾 '+shieldHit,k===2?'#f2a3ff':'#ffe59a',true);
  tone(k===2?180:120,.18,'sawtooth',.04,.08,42)
 }
 save();
 if(s.phase==='enemy'){counter(true);return}
 if(s.phase!=='play'){busy=true;render();setTimeout(()=>{ding();busy=false;render();showPhase()},440);return}
 render()
}
async function counter(auto=false){
 if(busy||modal.open||!['play','enemy'].includes(s.phase))return;
 busy=true;s.phase='enemy';save();render();
 if(auto)await sleep(310);
 const it=Battle.intent(s);
 if(!it.broken){attackAnim('enemy');tone(260,.25,'triangle',.08,0,70);await sleep(170)}
 const {hurt}=Battle.retaliate(s);
 hit('hero',hurt?'−'+hurt:it.broken?'打断':'完全格挡',hurt?'#ff967e':'#95e6ff',!!hurt);
 tone(hurt?134:740,.25,'triangle',.13,0,hurt?34:450);
 save();render();await sleep(300);
 if(!s.hp)tone(230,.65,'sine',.11,0,72);
 busy=false;render();showPhase()
}
$('swap').onclick=()=>{if(!busy&&!modal.open&&Battle.swap(s)){tone(620,.19,'triangle',.08,0,960);save();render()}};
$('end').onclick=()=>counter();
$('hand').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)use(+b.dataset.k)};
document.onkeydown=e=>{if(e.repeat||modal.open||busy||e.ctrlKey||e.metaKey||e.altKey)return;if(/^[1-4]$/.test(e.key))use(+e.key-1);if(e.key.toLowerCase()==='r')$('swap').click();if(e.code==='Space'){e.preventDefault();$('end').click()}};
let effects=[];
const sparks=Array.from({length:34},()=>[Math.random(),Math.random(),Math.random()*10]);
let lastSky=-1000;
function draw(t){
 if(modal.open||document.hidden){requestAnimationFrame(draw);return}
 for(let id of ['sky','fx']){
 if(id==='sky'){if(t-lastSky<66)continue;lastSky=t}else if(!effects.length)continue;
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
if(s.phase==='enemy')Battle.retaliate(s);
save();soundUI();render();showPhase();requestAnimationFrame(draw);
