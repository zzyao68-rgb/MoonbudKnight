'use strict';
// One saved random stream per run. Rendering never consumes a combat draw.
const Battle=(()=>{
const roles=['骑士奶娃','游侠奶娃','星术奶娃','盾卫奶娃','影刃奶娃','国王奶娃'];
const skills=[
 ['月焰斩','flame'],['破甲锤','hammer'],['星陨','crest'],['冰壁','ice'],['虹吸','heart'],
 ['追击','hunt'],['汲取','potion'],['盾刺','shield'],['双刃','twin'],['甘露','heart'],['疾刺','bolt']
];
const FANGS_SECOND_BONUS=9;
const relics=[
 ['blade','磨刀石','每段攻击伤害 +2。'],
 ['shield','霜纹盾','格挡额外获得 5 点护盾。'],
 ['heart','琥珀心','生命上限 +16，立即回复 24 点。'],
 ['flame','紫焰芯','原本 2 费的技能的总伤害 +7。'],
 ['potion','不竭泉','每场第 2 回合起，回合开始回复 2 点。'],
 ['crest','破晓星','每场首回合，每段攻击伤害 +6。'],
 ['chest','荆棘甲','格挡同时攻击 6 点。计入蓄力与反制。'],
 ['gem','月光石','每场第 2、4、6 等偶数回合行动力 +1。'],
 ['crown','余晖冠','生命不超过一半时，每段攻击伤害 +5。'],
 ['book','回响书','普通斩击变为两段攻击，每段独立享受加成。'],
 ['hunt','碎星坠','打断蓄力时，立即回复 6 点生命。'],
 ['ice','守夜灯','每回合首次使用攻击技能时，获得 3 点护盾。'],
 ['bolt','流光靴','第四格的随机技能额外附带 6 点伤害，甘露也能攻击。'],
 ['hammer','裂岩印','本回合仅剩 1 点行动力时，攻击的总伤害 +6。']
];
// Indices are permanent save IDs. Double-edged relics carry a separate cost.
const additions=[
 ['dagger','血契匕首','每个攻击技能总伤害 +6。','每次攻击消耗 2 点生命。','吸血 · 连击'],
 ['glass','玻璃王冠','每个攻击技能总伤害 +7。','未完全格挡时，额外损失 7 点生命。','爆发'],
 ['wolf','狼血吊坠','生命不超过一半时，格挡值 +9。','生命高于一半时，格挡值 −3。','残血'],
 ['chalice','禁泉圣杯','每回合开始获得 5 点护盾。','所有治疗减半，向下取整。','护盾'],
 ['hourglass','逆时沙漏','奇数回合行动力 +1。','偶数回合行动力 −1。','爆发'],
 ['mask','独行面具','每回合首个攻击技能伤害 +10。','同回合后续攻击各 −6。','重击'],
 ['fangs','双头蛇牙','每回合第二个攻击技能伤害 +'+FANGS_SECOND_BONUS+'。','每回合第一个攻击技能伤害 −4。','连击'],
 ['rune','折刃符文','原本 2 费的技能只用 1 点行动力。','这些技能的总伤害 −8。','低费'],
 ['maul','裂星战锤','打断蓄力所需伤害降低 8 点。','未打断时，敌人本次蓄力伤害 +8。','打断'],
 ['buckler','残破圆盾','格挡消耗 0 点行动力，每回合限一次。本场战斗中，余盾保留到被打光，换敌人时清空。','基础格挡值从 12 降至 5。','反击'],
 ['mirror','复仇镜甲','上回合被敌人打掉多少生命，本回合首击就加多少伤害，最多 +12。','格挡值 −3。主动耗血不计入。','反击'],
 ['mark','猎首契约','敌人生命不超过一半时，每招攻击伤害 +9。','敌人生命高于一半时，每招攻击伤害 −3。','斩杀'],
 ['die','恶魔骰子','每回合开始独立掷一次六面骰。4～6 点，本回合每招攻击伤害 +8。','1～3 点，本回合每招攻击伤害 −6。','赌博'],
 ['bell','鲜血铃铛','每回合可换招一次，换招后本回合首击伤害 +6。','每场首次换招免费，之后每次消耗 4 点生命。','换招'],
 ['contract','黑市契约','立即从 3 件随机普通遗物中选 2 件。','生命上限 −16。','多遗物'],
 ['eye','混沌之眼','第四格技能每回合可用两次，每次照常消耗行动力。','本次冒险永久封印普通斩击。','混沌'],
 ['feather','追风羽','每场战斗首次换招时，获得 1 点行动力。','','换招'],
 ['glove','银丝手套','每回合首次使用多段攻击时，获得 4 点护盾。','','连击'],
 ['nail','破城钉','每回合首个攻击技能先削去敌人最多 8 点护盾，额外削盾不计入打断。','','破盾'],
 ['crystal','永冻冰晶','敌人行动结束后，最多保留 6 点剩余护盾到下回合。','','防御'],
 ['spring','温泉石','每回合首次用技能实际回复至少 1 点生命时，获得 5 点护盾。','','吸血'],
 ['drum','雷鸣战鼓','打断敌方蓄力后，下回合行动力 +1。','','打断']
];
const R=Object.fromEntries(additions.map(([key],i)=>[key,relics.length+i]));
relics.push(...additions);
const risky=i=>!!relics[i][3];
const encounters=[
 ['月井','饮下井水','献上记忆','最大生命 −9，以后每回合额外获得 3 点护盾。','井水护符','每回合开始获得 3 点护盾。'],
 ['断剑冢','就地休息','重铸断剑','损失 10 点生命，之后普通斩击每段伤害 +4。','断剑','普通斩击每段伤害 +4。'],
 ['黑市马车','领取补给','交换宝物','','',''],
 ['萤火神龛','借火取暖','带走萤火','最大生命 −8，之后每场首回合行动力 +1。','萤火','每场首回合行动力 +1。']
];
const enemies=[
 [],
 ['穿叶箭','穿林蓄射','倒刺','藤甲',['charge','counter','ward','hit','hit']],
 ['星火','陨星','星反','月幕',['charge','charge','ward','hit','counter']],
 ['重锤','裂地','盾反','铁壁',['charge','ward','counter','ward','hit']],
 ['突袭','绝影斩','反刃','影衣',['counter','charge','hit','counter','hit']],
 ['王之剑','月蚀','帝王反击','金冠',['charge','counter','ward','hit']]
];
const BAL={hp:[58,76,98,116,165],attack:[18,23,27,29,33],life:72,recovery:5};
function rand(s){
 let a=s.rng=(s.rng+0x6D2B79F5)>>>0;
 let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);
 return ((t^t>>>14)>>>0)/4294967296
}
function shuffle(s,a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const owns=(s,i)=>s.items.includes(i),gift=(s,i)=>s.gifts.includes(i);
const cap=s=>3+Number(owns(s,7)&&s.turn%2===0)+Number(gift(s,3)&&s.turn===1)
 +(owns(s,R.hourglass)?(s.turn%2?1:-1):0)+(s.drumAP||0)+(s.windAP||0);
const healing=(s,n)=>owns(s,R.chalice)?Math.floor(n/2):n;
function heal(s,n){
 const actual=Math.min(healing(s,n),s.max-s.hp);
 s.hp+=actual;
 return actual
}
const pool=(s,normalOnly=false)=>shuffle(s,relics.map((_,i)=>i).filter(i=>!owns(s,i)&&(!normalOnly||!risky(i))));
function rewards(s){
 // Keep one safe option and one gamble in the three random drops.
 const available=pool(s),choices=available.slice(0,3);
 if(choices.every(i=>risky(i)===risky(choices[0]))){
  const alternative=available.find(i=>risky(i)!==risky(choices[0]));
  if(alternative!==undefined)choices[2]=alternative
 }
 return choices
}
function fresh(seed,nightmare=false){
 const s={rng:seed,seed,nightmare,stage:0,hp:BAL.life,max:BAL.life,items:[],gifts:[],moves:[],oldShieldMoves:0,total:0,turn:0,actions:0,breaks:0};
 s.route=[...shuffle(s,[1,2,3,4]),5];s.events=shuffle(s,[0,1,2,3]).slice(0,2);
 enter(s);return s
}
// A resumed run can contain decisions made before the 2.2.1 buckler change.
// Decisions are appended before resolving enemy damage.
const keepsShield=s=>owns(s,R.buckler)&&(!s.oldShieldMoves||s.moves.length>s.oldShieldMoves);
function enter(s){
 s.turn=0;s.swaps=0;s.swap=true;s.eMax=BAL.hp[s.stage]+(s.nightmare?4:0);s.ehp=s.eMax;s.armor=0;s.phase='play';s.pattern=[];s.enemyMove=null;
 nextTurn(s);s.log=['迷雾初起 · 留意对方的下一招','萤火溪 · 林间传来脚步声','旧石桥 · 迎战守桥人','月影关 · 城门就在前方','月眠城 · 国王拔出了佩剑'][s.stage];
}
function drawMove(s){
 let id=s.route[s.stage],e=enemies[id],a=s.pattern;
 if(!a.length)a=s.pattern=shuffle(s,e[4]);
 const prev=s.enemyMove?.type;
 if(a[0]===prev){const at=a.findIndex(x=>x!==prev);if(at>0)[a[0],a[at]]=[a[at],a[0]]}
 const type=a.shift(),rage=id===5&&s.ehp<=70,late=Math.max(0,s.turn-5)*3;
 const base=BAL.attack[s.stage]+(s.nightmare?2:0)+(rage?4:0)+late+Math.floor(rand(s)*3)-1;
 const dmg={hit:base,charge:base+11+s.stage,counter:base-3,ward:base-5}[type];
 const need=[24,26,27,28,30][s.stage];
 return {type,name:e[{hit:0,charge:1,counter:2,ward:3}[type]],base:dmg,rage,late,need,
 armor:type==='ward'?7+s.stage*2+(id===3?3:0):0,retaliate:10+s.stage};
}
function nextTurn(s,carry=0,mirror=0,drumAP=0){
 s.phase='play';s.turn++;s.total++;s.used=[];s.strikes=0;s.power=0;
 s.windAP=0;s.drumAP=drumAP;s.mirror=mirror;s.carry=carry;
 s.swapped=false;s.springUsed=false;s.gloveUsed=false;
 if(owns(s,R.bell))s.swap=true;
 s.ap=cap(s);
 s.def=carry+3*gift(s,0)+5*owns(s,R.chalice);
 if(owns(s,4)&&s.turn>1)heal(s,2);
 drawSkills(s);s.enemyMove=drawMove(s);
 // One draw per turn. Map the same upper/lower halves as existing seeded runs.
 s.dieFace=owns(s,R.die)?6-Math.floor(rand(s)*6):0;
 s.roll=s.dieFace===0?0:s.dieFace>=4?8:-6
}
function drawSkills(s){
 s.heavy=shuffle(s,[0,1,2,3,4].filter(v=>v!==s.heavy))[0];
 s.special=shuffle(s,[5,6,7,8,9,10].filter(v=>v!==s.special))[0];
}
const swapPrice=s=>owns(s,R.bell)&&s.swaps>0?4:0;
function canSwap(s){
 return s.phase==='play'&&s.swap&&!s.used.length&&s.hp>swapPrice(s)
}
function swap(s){
 if(!canSwap(s))return false;
 s.moves?.push(4);
 const price=swapPrice(s);
 s.windAP=Number(!s.swaps&&owns(s,R.feather));
 s.swaps=(s.swaps||0)+1;s.swapped=true;s.swap=false;
 s.hp-=price;s.ap+=s.windAP;drawSkills(s);
 s.log=['已换招',price?'生命 −4':'',s.windAP?'行动力 +1':'',owns(s,R.bell)?'首击 +6':'本场机会已用完'].filter(Boolean).join(' · ');
 return true
}
function intent(s){
 const a=s.enemyMove,charged=a.type==='charge',hammer=charged&&owns(s,R.maul);
 const need=a.need-8*hammer,broken=charged&&s.power>=need,angry=a.type==='counter'&&s.strikes>=2;
 const damage=broken?0:a.base+(angry?a.retaliate:0)+8*hammer;
 const unblocked=Math.max(0,damage-s.def),glass=unblocked&&owns(s,R.glass)?7:0;
 return {...a,need,broken,angry,damage,unblocked,glass,loss:unblocked+glass,hammer}
}
// Preview and resolution share one calculation. Per-skill bonuses follow all hits.
function hand(s){
 const has=i=>owns(s,i),low=s.hp*2<=s.max,first=!s.strikes;
 const perHit=2*has(0)+6*(has(5)&&s.turn===1)+5*(has(8)&&low);
 const perSkill=6*has(R.dagger)+7*has(R.glass)+(s.roll||0)
  +(has(R.mask)?(first?10:-6):0)+(has(R.fangs)?(first?-4:s.strikes===1?FANGS_SECOND_BONUS:0):0)
  +(has(R.mark)?(s.ehp*2<=s.eMax?9:-3):0)
  +(first?(s.mirror||0)+6*(has(R.bell)&&s.swapped===true):0)
  +6*(s.ap===1&&has(13));
 function card(slot,name,icon,dmg,count=1,cost=1,guard=0,restore=0,tip=''){
  const boots=slot===3&&has(12),attack=!!(dmg||boots),heavy=cost===2,discount=heavy&&has(R.rune);
  const total=attack?Math.max(0,(dmg+perHit)*count+6*boots+perSkill+7*(heavy&&has(3))-8*discount):0;
  const price=attack&&has(R.dagger)?2:0,strip=attack&&first&&has(R.nail)?Math.min(8,s.armor):0;
  const glove=count>1&&!s.gloveUsed&&has(R.glove);
  // A skill heals after its own life cost, before any secondary relic healing.
  const hpGain=Math.min(s.max-s.hp+price,healing(s,restore));
  const spring=hpGain>0&&!s.springUsed&&has(R.spring);
  guard+=3*(attack&&first&&has(11))+4*glove+5*spring;
  const limit=slot===3&&has(R.eye)?2:1;
  const remaining=limit-s.used.filter(k=>k===slot).length;
  return {name,icon,total,count,cost:cost-Number(discount),guard,heal:healing(s,restore),restore,tip,attack,
   price,strip,glove,spring,limit,remaining,sealed:slot===0&&has(R.eye)}
 }
 const basic=card(0,'斩击','blade',9+4*gift(s,1),has(9)?2:1);
 const block=Math.max(0,(has(R.buckler)?5:12)+5*has(1)+(has(R.wolf)?(low?9:-3):0)-3*has(R.mirror));
 const guard=card(1,'格挡','shield',6*has(6),1,has(R.buckler)?0:1,block);
 const [h,i]=skills[s.heavy], [n,m]=skills[s.special];
 const big=[
  ()=>card(2,h,i,24,1,2),
  ()=>card(2,h,i,s.armor?32:21,1,2,0,0,'有盾时 +11'),
  ()=>card(2,h,i,7,3,2),
  ()=>card(2,h,i,18,1,2,7),
  ()=>card(2,h,i,19,1,2,0,4)
 ][s.heavy]();
 const [d,c,g,r,t]=[
  [s.ehp*2<=s.eMax?18:10,1,0,0,'敌≤半血 +8'],[6,1,0,5,''],[7,1,6,0,''],[6,2,0,0,''],[0,1,0,9,''],[s.used.length?7:15,1,0,0,'先手 +8']
 ][s.special-5];
 const quick=card(3,n,m,d,c,1,g,r,t);
 return [basic,guard,big,quick]
}
function legal(s,k,cards){
 if(s.phase!=='play'||!Number.isInteger(k)||k<0||k>3)return false;
 const c=(cards||hand(s))[k];
 return !c.sealed&&c.remaining>0&&s.ap>=c.cost&&s.hp>c.price
}
function move(s,k){
 const cards=hand(s);
 if(!legal(s,k,cards))return null;
 s.moves?.push(k);
 const c=cards[k],prior=intent(s);
 s.used.push(k);s.actions++;s.ap-=c.cost;s.hp-=c.price;s.def+=c.guard;
 if(c.glove)s.gloveUsed=true;
 if(c.spring)s.springUsed=true;
 s.armor-=c.strip;
 const blocked=Math.min(s.armor,c.total),shieldHit=blocked+c.strip;s.armor-=blocked;
 const hurt=Math.min(s.ehp,c.total-blocked);s.ehp-=hurt;
 if(c.attack){s.power+=c.total;s.strikes++}
 const after=intent(s),broke=after.broken&&!prior.broken;
 if(broke)s.breaks++;
 const restored=heal(s,c.restore)+(broke&&owns(s,10)?heal(s,6):0);
 s.log=c.name+' · '+[c.price?'耗血 '+c.price:'',hurt?'伤害 '+hurt:'',shieldHit?'破盾 '+shieldHit:'',c.guard?'盾 +'+c.guard:'',restored?'回血 '+restored:''].filter(Boolean).join('  ');
 if(!c.attack&&!restored&&!c.guard)s.log=c.heal?'生命已满':'格挡值为 0';
 if(broke)s.log='打断「'+after.name+'」 · '+(owns(s,R.drum)?'战鼓响起，下回合行动力 +1':'本回合免伤');
 if(!s.ehp){
  if(s.stage===4)s.phase='won';
  else{s.restored=heal(s,BAL.recovery);s.phase='loot';s.choices=rewards(s)}
 }else{
  const next=hand(s);
  if(!next.some((_,j)=>legal(s,j,next)))s.phase='enemy'
 }
 return {c,hurt,restored,shieldHit,broke}
}
function retaliate(s){
 if(s.phase!=='play'&&s.phase!=='enemy')return;
 s.moves?.push(5);
 const a=intent(s),hurt=a.loss,remaining=Math.max(0,s.def-a.damage);
 const carry=keepsShield(s)?remaining:owns(s,R.crystal)?Math.min(6,remaining):0;
 const mirror=owns(s,R.mirror)?Math.min(12,a.unblocked):0;
 const drum=Number(a.broken&&owns(s,R.drum));
 s.hp=Math.max(0,s.hp-hurt);s.armor=a.armor;s.def=0;
 if(!s.hp){s.phase='lost';s.cause={name:a.name,damage:a.damage,def:a.damage-a.unblocked,hurt,glass:a.glass,type:a.type,angry:a.angry}}
 else{
  nextTurn(s,carry,mirror,drum);
  s.log=[a.name,a.broken?'已打断':hurt?'生命 −'+hurt:'完全格挡',a.glass?'含王冠 −7':'',a.armor?'敌盾 +'+a.armor:'',carry?'留盾 '+carry:'',drum?'战鼓 +1':''].filter(Boolean).join(' · ')
 }
 return {hurt,a}
}
function add(s,i){
 s.items.push(i);
 if(i===2){s.max+=16;heal(s,24)}
 if(i===R.contract){
  s.max-=16;s.hp=Math.min(s.hp,s.max);
  s.market={source:s.phase,options:pool(s,true).slice(0,3),chosen:[]};
  s.phase='market'
 }
}
function advance(s){s.stage++;enter(s)}
function afterLoot(s){
 if(s.stage===1||s.stage===3){
  s.phase='event';s.event=s.events[(s.stage-1)/2];s.offer=s.event===2?pool(s)[0]:null
 }else advance(s)
}
function loot(s,i){
 if(s.phase!=='loot'||!s.choices.includes(i))return false;
 s.moves?.push(10+i);
 add(s,i);s.choices=[];
 if(!s.market)afterLoot(s);
 return true
}
function chooseMarket(s,i){
 if(s.phase!=='market'||!s.market.options.includes(i))return false;
 const sel=s.market.chosen,at=sel.indexOf(i);
 if(at>=0)sel.splice(at,1);
 else if(sel.length<2)sel.push(i);
 else return false;
 return true
}
function claimMarket(s){
 if(s.phase!=='market')return false;
 const {chosen,source,options}=s.market;
 if(chosen.length!==2||new Set(chosen).size!==2||chosen.some(i=>!options.includes(i)||risky(i)||owns(s,i)))return false;
 s.moves?.push(8,chosen[0],chosen[1]);
 for(const i of chosen)add(s,i);
 delete s.market;
 if(source==='loot')afterLoot(s);else advance(s);
 return true
}
function event(s,take){
 if(s.phase!=='event')return false;
 if(!take)heal(s,14);
 else {
  if(s.event===1||s.event===2){let price=s.event===2?8:10;if(s.hp<=price)return false;s.hp-=price}
  else {s.max-=s.event===0?9:8;s.hp=Math.min(s.hp,s.max)}
  if(s.event===2)add(s,s.offer);else s.gifts.push(s.event)
 }
 s.moves?.push(take?7:6);
 if(!s.market)advance(s);return true
}
// The server replays the seed and decisions, never accepting scores from clients.
function replay(seed,nightmare,moves,oldShieldMoves=0){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||typeof nightmare!=='boolean'||!Array.isArray(moves)||moves.length>512||
    !moves.every(k=>Number.isInteger(k)&&k>=0&&k<46))return null;
 if(!Number.isInteger(oldShieldMoves)||oldShieldMoves<0||oldShieldMoves>moves.length)return null;
 const run=fresh(seed,nightmare);
 run.oldShieldMoves=oldShieldMoves;
 for(let i=0;i<moves.length;i++){
  const k=moves[i];
  const ok=k<4?move(run,k):k===4?swap(run):k===5?retaliate(run):
   k===6||k===7?event(run,k===7):
   k===8?chooseMarket(run,moves[++i])&&chooseMarket(run,moves[++i])&&claimMarket(run):
   k>=10&&loot(run,k-10);
  if(!ok)return null
 }
 return ['won','lost'].includes(run.phase)?run:null
}
const progress=s=>s.phase==='won'?500:100*s.stage+Math.floor(100*(s.eMax-s.ehp)/s.eMax);
return {fresh,replay,progress,swap,canSwap,swapPrice,healing,chooseMarket,claimMarket,R,risky,hand,move,retaliate,legal,intent,roles,relics,cap,loot,event,encounters,BAL};
})();
if(typeof module!=='undefined')module.exports=Battle;
