const DN=['Sat','Sun','Mon','Tue','Wed','Thu','Fri'],DA=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
const KEY='mashwar.v1',PN=['Clinical','Admin'],TN={main:'Main',con:'Contracted'},TA={main:'رئيسي',con:'متعاقد'};
const VERB={pin:'must go to',ban:'never goes to',not:'never with',with:'always with',near:'is near',far:'is far from'};
const SOFT={pin:'should go to',ban:'rather skips',not:'rather not with',with:'rather with'};
const OPP={pin:'ban',ban:'pin',near:'far',far:'near',not:'with',with:'not'};
const GEN={def:'Default mix',std:'3+1 · 2+1',mix:'Mixed',any:'Any mix',m:'Men only',f:'Women only'};
const DIST=[['near','Near'],['mid','Mid'],['far','Far']],FAV=[['any','Any']].concat(DIST),SP=[[1,'Strict'],[0,'Prefer']],SL=[[1,'Strict'],[0,'Loose']];
const HA={Week:'الأسبوع',Places:'الأماكن',People:'الأشخاص',Rules:'القواعد',Settings:'الإعدادات'};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sv=d=>`<svg class="i" viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`;
const I={x:sv('<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>'),chev:sv('<path d="M4 6.5l4 4 4-4"/>'),ok:sv('<path d="M3.5 8.5l3 3 6-7"/>'),m:sv('<circle cx="6.5" cy="9.5" r="3.5"/><path d="M9 7l4-4M9.6 3H13v3.4"/>'),f:sv('<circle cx="8" cy="6" r="3.5"/><path d="M8 9.5V14M5.8 12h4.4"/>'),swap:sv('<path d="M3 5.5h9.5L10 3M13 10.5H3.5L6 13"/>'),pin:sv('<path d="M8 14V9.5M5 9.5h6L10 6V3H6v3z"/>'),plus:sv('<path d="M8 3.5v9M3.5 8h9"/>'),minus:sv('<path d="M3.5 8h9"/>'),down:sv('<path d="M8 2.5v8M4.8 7.5L8 10.7l3.2-3.2M3 13.5h10"/>'),up:sv('<path d="M8 10.7v-8M4.8 5.7L8 2.5l3.2 3.2M3 13.5h10"/>')};

function fresh(){
  let n=1;const id=()=>'x'+n++;
  const people=[['شوقي',0,'m'],['ميسرة',0,'m'],['اسماء',0,'f'],['مريم',0,'f'],['حمودين',0,'m'],['لبني',1,'f'],['اباظة',1,'m'],['شلتوت',1,'m'],['اماني',1,'f'],['غادة',1,'f']].map(([name,pool,g])=>({id:id(),name,pool,g,fav:'any',favS:null,target:null,max:null,on:true,off:[]}));
  const mk=(type,i)=>({id:id(),name:TA[type]+' '+i,type,dist:'mid',day:-1,gender:'def',c:null,a:null});
  const places=[mk('main',1),mk('main',2),mk('con',1),mk('con',2),mk('con',3)];
  return{v:1,nid:n,theme:'system',seed:7,live:true,days:DN.map((_,d)=>({on:d>0&&d<6,cap:null})),places,people,rules:[],set:{favor:'bal',cons:2,prox:2,proxDays:[5],favD:1,gender:'std',genS:1,cap:2,capS:1,strictT:0,stab:2,effort:2,fill:1,maxV:2,maxS:1,team:{main:[2,2],con:[2,1]}},res:null};
}
function load(){
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1&&s.people&&s.places){const f=fresh();s.set={...f.set,...s.set,team:{...f.set.team,...((s.set||{}).team||{})}};return s}}catch(e){}
  return fresh();
}
function norm(x){
  const s=x&&x.app==='mashwar'&&x.data?x.data:x;
  if(!s||s.v!==1||!Array.isArray(s.people)||!Array.isArray(s.places))return null;
  const f=fresh(),g=f.set,ids=new Set(),dl=['near','mid','far'];
  const str=v=>typeof v==='string'?v.slice(0,80).trim():'',int=(v,lo,hi,d)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:d,nn=v=>int(v,0,99,null),pk=(v,o,d)=>o.includes(v)?v:d,fin=v=>typeof v==='number'&&isFinite(v)?v:0;
  const ok=v=>!!v&&typeof v.id==='string'&&/^[\w-]{1,24}$/.test(v.id)&&!ids.has(v.id)&&!!ids.add(v.id);
  const dset=v=>[...new Set((Array.isArray(v)?v:[]).filter(d=>int(d,0,6,-1)>=0))];
  const places=s.places.filter(ok).slice(0,60).map(p=>({id:p.id,name:str(p.name)||'?',type:p.type==='con'?'con':'main',dist:pk(p.dist,dl,'mid'),day:int(p.day,-1,6,-1),gender:pk(p.gender,Object.keys(GEN),'def'),c:nn(p.c),a:nn(p.a)})).sort((a,b)=>(a.type==='con')-(b.type==='con'));
  const people=s.people.filter(ok).slice(0,120).map(p=>({id:p.id,name:str(p.name),pool:p.pool===1?1:0,g:p.g==='f'?'f':'m',fav:pk(p.fav,['any'].concat(dl),'any'),favS:p.favS===0||p.favS===1?p.favS:null,target:nn(p.target),max:nn(p.max),on:p.on!==false,off:dset(p.off)}));
  const pid=new Set(people.map(p=>p.id)),lid=new Set(places.map(p=>p.id)),d=Array.isArray(s.days)?s.days:[],z=s.set&&typeof s.set==='object'?s.set:{},t=z.team&&typeof z.team==='object'?z.team:{};
  const tm=k=>[0,1].map(i=>int(Array.isArray(t[k])?t[k][i]:null,0,99,g.team[k][i]));
  const rules=(Array.isArray(s.rules)?s.rules:[]).filter(r=>r&&Object.hasOwn(VERB,r.t)&&pid.has(r.a)&&r.a!==r.b&&(r.t==='not'||r.t==='with'?pid:lid).has(r.b)).map(r=>SOFT[r.t]?{a:r.a,t:r.t,b:r.b,s:r.s===0?0:1}:{a:r.a,t:r.t,b:r.b});
  const r=s.res,res=r&&Array.isArray(r.places)&&Array.isArray(r.issues)&&r.places.every(x=>x&&lid.has(x.id)&&int(x.day,0,6,-1)>=0&&Array.isArray(x.team)&&Array.isArray(x.pools)&&x.team.length===x.pools.length&&x.team.every(m=>m==null||pid.has(m)))?{places:r.places.map(x=>({id:x.id,day:x.day,team:x.team.map(m=>m==null?null:m),pools:x.pools.map(v=>v===1?1:0)})),issues:r.issues.filter(i=>i&&typeof i.m==='string').map(i=>({h:i.h?1:0,x:i.x?1:0,m:i.m.slice(0,300)})),hard:0,cost:fin(r.cost),changes:0,counts:Object.fromEntries(people.map(p=>[p.id,fin((r.counts||{})[p.id])])),targets:Object.fromEntries(people.map(p=>[p.id,fin((r.targets||{})[p.id])])),ms:fin(r.ms)}:null;
  if(res)res.hard=res.issues.filter(i=>i.h&&!i.x).length;
  return{v:1,nid:Math.max(int(s.nid,1,1e9,1),...[...ids].map(v=>/^x\d{1,8}$/.test(v)?+v.slice(1)+1:1)),theme:'system',seed:int(s.seed,1,1e9,7),live:s.live!==false,days:f.days.map((y,i)=>d[i]&&typeof d[i]==='object'?{on:!!d[i].on,cap:nn(d[i].cap)}:y),places,people,rules,set:{favor:pk(z.favor,['bal','main','con'],g.favor),cons:int(z.cons,0,2,g.cons),prox:int(z.prox,0,2,g.prox),proxDays:Array.isArray(z.proxDays)?dset(z.proxDays):g.proxDays,favD:int(z.favD,0,2,g.favD),gender:pk(z.gender,Object.keys(GEN).filter(k=>k!=='def'),g.gender),genS:z.genS===0?0:1,cap:int(z.cap,1,99,g.cap),capS:z.capS===0?0:1,strictT:z.strictT===1?1:0,stab:int(z.stab,0,2,g.stab),effort:int(z.effort,1,3,g.effort),fill:int(z.fill,0,2,g.fill),maxV:int(z.maxV,1,99,g.maxV),maxS:z.maxS===0?0:1,team:{main:tm('main'),con:tm('con')}},res};
}
let S=load(),rb={a:[],t:'pin',b:[],s:1},pk=null,pq='',dUp=false,VB={open:false,name:'',type:'main',day:1,who:[],fill:1,q:''},open=false,openSoft=false,busy=false,queued=false,stale=false,soft=false,held=false,pend=false,timer=0,worker=null,noW=false,flash=null,focusId='',anchor=null,DD={},saved=true,back='',note='',job=0,deep=false,eased=0;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));saved=true}catch(e){saved=false}};
const nid=()=>'x'+S.nid++;
const person=id=>S.people.find(p=>p.id===id),place=id=>S.places.find(p=>p.id===id);
const nameOf=id=>(person(id)||place(id)||{name:'?'}).name;
const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670]/g,'').replace(/\u0649/g,'\u064a').replace(/\u0629/g,'\u0647').replace(/\u0671/g,'\u0627').trim();
const hits=(l,q)=>{
  const f=fold(q);if(!f)return l.slice();
  const w=f.split(/\s+/);
  return l.map(x=>[x,fold(x.name)]).filter(([,n])=>w.every(k=>n.includes(k))).map(([x,n])=>[x,n.startsWith(f)?0:(' '+n).includes(' '+f)?1:2]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
};
const named=()=>S.people.filter(p=>p.name.trim()),duo=()=>rb.t==='not'||rb.t==='with';
const src=id=>id==='ra'||duo()?named():S.places;
const GP=[['p0','Clinical',p=>p.pool===0],['p1','Admin',p=>p.pool===1],['m','Men',p=>p.g==='m'],['f','Women',p=>p.g==='f']],GL=[['main','Main',p=>p.type==='main'],['con','Contracted',p=>p.type==='con']];
const groups=id=>id==='ra'||duo()?GP:GL;
const pairs=()=>{
  const seen=new Set(),out=[],sym=duo();
  for(const a of rb.a)for(const b of rb.b){
    if(a===b)continue;
    const k=(sym?[a,b].sort():[a,b]).join(':');
    if(!seen.has(k)){seen.add(k);out.push([a,b])}
  }
  return out;
};
const head=(n,t,h)=>`<h2><em>${n}</em>${t}<i lang="ar">${HA[t]}</i><small>${h}</small></h2>`;
const seg=(act,opts,cur,at='',cls='')=>`<span class="seg ${cls}" role="group">${opts.map(([v,l])=>`<button type="button" data-act="${act}" ${at} data-v="${v}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')}</span>`;
const sset=(k,opts,cur)=>seg('set',opts,cur,`data-k="${k}"`);
const num=(id,f,val,ph,at='',max=9)=>`<input id="${id}" class="num" type="number" inputmode="numeric" min="0" max="${max}" placeholder="${ph}" value="${val??''}" data-f="${f}" ${at}>`;
const sw=(act,on,at,lab)=>`<button type="button" class="sw" role="switch" data-act="${act}" ${at} aria-checked="${!!on}" aria-label="${lab}" title="${lab}"><i></i></button>`;
const dd=(id,f,opts,cur,at,lab)=>{DD[id]=opts;const o=opts.find(x=>String(x[0])===String(cur))||opts[0]||['','—'];return`<button type="button" class="dd" id="${id}" data-act="dd" data-f="${f}" data-v="${esc(o[0])}" ${at} aria-haspopup="listbox" aria-expanded="false" aria-label="${lab}"><bdi>${esc(o[1])}</bdi>${I.chev}</button>`};

function rWeek(){
  $('#week').innerHTML=head(1,'Week','tap a day to switch it on · set its max places')+`<div class="days">${S.days.map((d,i)=>`<div class="day${d.on?' on':''}${S.set.prox&&S.set.proxDays.includes(i)?' prox':''}"><button type="button" data-act="day" data-d="${i}" aria-pressed="${d.on}"><b>${DN[i]}</b><span>${DA[i]}</span></button>${d.on?`<label><span>max</span>${num('cap'+i,'cap',d.cap,S.set.cap,`data-d="${i}"`)}</label>`:''}</div>`).join('')}</div>`;
}
function rPlaces(){
  const n=t=>S.places.filter(p=>p.type===t).length;
  const st=t=>`<div class="step ${t}"><i class="mark"></i><span>${TN[t]}</span><button type="button" data-act="pdec" data-t="${t}" aria-label="Fewer ${TN[t]}">${I.minus}</button><b>${n(t)}</b><button type="button" data-act="pinc" data-t="${t}" aria-label="More ${TN[t]}">${I.plus}</button></div>`;
  const row=p=>{
    const def=S.set.team[p.type],at=`data-id="${p.id}"`,days=[[-1,'Auto day']].concat(DN.map((x,d)=>[d,x]).filter(([d])=>S.days[d].on||p.day===d));
    return`<li class="item ${p.type}"><div class="r1"><i class="mark" title="${TN[p.type]}"></i><input id="pn_${p.id}" class="grow name" dir="auto" value="${esc(p.name)}" data-f="pname" ${at} aria-label="Place name">${seg('dist',DIST,p.dist||'mid',at,'dist sm')}<button type="button" class="x" data-act="pdel" ${at} aria-label="Remove place">${I.x}</button></div><div class="r2">${dd('pd_'+p.id,'pday',days,p.day,at,'Day')}${dd('pg_'+p.id,'pgen',Object.entries(GEN),p.gender,at,'Gender mix')}<span class="seats"><label class="mini c" title="Clinical seats">C${num('pc_'+p.id,'pc',p.c,def[0],at)}</label><label class="mini a" title="Admin seats">A${num('pa_'+p.id,'pa',p.a,def[1],at)}</label></span></div></li>`};
  $('#places').innerHTML=head(2,'Places','near · mid · far · day · mix · seats')+`<div class="steps">${st('main')}${st('con')}</div><ul>${S.places.map(row).join('')}</ul>`;
}
function rPeople(){
  const act=S.days.map((d,i)=>d.on?i:-1).filter(i=>i>=0);
  const row=p=>{const at=`data-id="${p.id}"`,fs=p.favS==null?S.set.favD===2:p.favS===1;return`<li class="item${p.on?'':' out'}" ${at}><div class="r1"><button type="button" class="gen ${p.g}" data-act="gen" ${at} title="Switch gender" aria-label="${p.g==='m'?'Man':'Woman'}">${I[p.g]}</button><input id="nm_${p.id}" class="grow name" dir="auto" placeholder="name" value="${esc(p.name)}" data-f="name" ${at} aria-label="Name"><button type="button" class="ic" data-act="pool" ${at} title="Move to ${PN[1-p.pool]}" aria-label="Move to ${PN[1-p.pool]}">${I.swap}</button>${sw('pon',p.on,at,'In this week')}<button type="button" class="x" data-act="del" ${at} aria-label="Remove person">${I.x}</button></div><div class="r2"><span class="fv"><span class="lab">off</span><span class="offs">${act.map(d=>`<button type="button" data-act="off" ${at} data-d="${d}" aria-pressed="${p.off.includes(d)}" title="${DN[d]} ${p.off.includes(d)?'off':'available'}">${DN[d].slice(0,2)}</button>`).join('')}</span></span><span class="fv"><span class="lab">favors</span>${seg('fav',FAV,p.fav||'any',at,'dist sm')}${p.fav&&p.fav!=='any'&&S.set.favD?`<button type="button" class="tgl" data-act="favs" ${at} aria-pressed="${fs}" title="Switch strict / loose">${fs?'strict':'loose'}</button>`:''}</span><span class="fv"><label class="mini" title="Target visits for this plan">visits${num('tg_'+p.id,'target',p.target,'auto',at,14)}</label><label class="mini" title="Most visits this person can get · blank uses the shared max">max${num('mx_'+p.id,'pmax',p.max,p.target!=null?Math.max(p.target,S.set.maxV):S.set.maxV,at,14)}</label></span></div></li>`};
  $('#people').innerHTML=head(3,'People','days off · favor · visits and max')+`<div class="steps"><div class="step"><span>Max visits each</span><button type="button" data-act="mv" data-v="-1" aria-label="Lower max visits">${I.minus}</button><b>${S.set.maxV}</b><button type="button" data-act="mv" data-v="1" aria-label="Raise max visits">${I.plus}</button></div><input id="pq" class="find" dir="auto" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Find a person" title="Press / to jump here" value="${esc(pq)}" aria-label="Find a person"></div><p class="hint" id="pnone" hidden>Nobody matches that name.</p>`+[0,1].map(k=>{const l=S.people.filter(p=>p.pool===k);return`<div class="grp p${k}"><h3><i></i>${PN[k]}<span>${l.length}</span><button type="button" class="ic" data-act="padd" data-q="${k}">${I.plus}add</button></h3><ul>${l.map(row).join('')}</ul></div>`}).join('');
  fPeople();
}
function fPeople(){
  const ids=new Set(hits(S.people,pq).map(p=>p.id)),q=!!fold(pq);
  document.querySelectorAll('#people .grp').forEach(g=>{
    let n=0;
    g.querySelectorAll('li.item').forEach(l=>{l.hidden=!ids.has(l.dataset.id);if(!l.hidden)n++});
    g.hidden=q&&!n;
  });
  $('#pnone').hidden=!q||ids.size>0;
}
function rRules(){
  const lv=rb.t!=='near'&&rb.t!=='far';
  for(const k of ['a','b']){const ok=new Set(src('r'+k).map(x=>x.id));rb[k]=rb[k].filter(id=>ok.has(id))}
  const n=pairs().length,mp=(id,lab)=>{const l=rb[id[1]],t=l.map(nameOf).join(', ');return`<button type="button" class="dd${l.length?'':' nil'}" id="${id}" data-act="mp" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(lab+(t?': '+t:''))}" title="${esc(t)}"><bdi>${esc(l.length?nameOf(l[0]):lab)}</bdi>${l.length>1?`<b>+${l.length-1}</b>`:''}${I.chev}</button>`};
  const gr=new Map();
  S.rules.forEach((r,i)=>{const k=[r.t,r.s===0?0:1,r.b].join(':');if(gr.has(k))gr.get(k).push(i);else gr.set(k,[i])});
  const chip=ix=>{
    const r=S.rules[ix[0]],l=r.s===0&&SOFT[r.t],many=ix.length>1;
    const who=many?ix.map(i=>{const m=esc(nameOf(S.rules[i].a));return`<button type="button" class="rn" data-act="rdel" data-i="${i}" title="Remove only ${m}" aria-label="Remove only ${m}"><bdi>${m}</bdi>${I.x}</button>`}).join(''):`<bdi>${esc(nameOf(r.a))}</bdi>`;
    return`<li class="rule ${r.t}${l?' loose':''}${many?' many':''}">${who}<span>${l||VERB[r.t]}</span><bdi>${esc(nameOf(r.b))}</bdi>${SOFT[r.t]?`<button type="button" class="tgl" data-act="rs" data-i="${ix.join()}" aria-pressed="${!l}" title="Switch strict / loose">${l?'loose':'strict'}</button>`:''}<button type="button" class="x" data-act="rdel" data-i="${ix.join()}" aria-label="${many?'Remove all '+ix.length+' rules':'Remove rule'}" title="${many?'Remove all '+ix.length:'Remove'}">${I.x}</button></li>`;
  };
  $('#rules').innerHTML=head(4,'Rules','each one strict or loose · tap its tag to switch')+`<div class="rb">${mp('ra','People')}${dd('rt','rt',Object.entries(VERB),rb.t,'','Rule')}${mp('rb',duo()?'Whom':'Places')}${lv?seg('rbs',SL,rb.s):''}<button type="button" class="btn ghost" data-act="radd"${n?'':' disabled'}>Add${n>1?' '+n:''}</button></div>${lv?'':'<p class="hint">Overrides that place’s Near · Mid · Far for this person only.</p>'}${S.rules.length?`<ul class="rules">${[...gr.values()].map(chip).join('')}</ul>`:'<p class="hint">No rules yet. Pick any number of people at once, or tap any name in the plan to pin or block it.</p>'}`;
}
function rSet(){
  const s=S.set,row=(l,h,c)=>`<div class="srow"><div><b>${l}</b><small>${h}</small></div><div class="sctl">${c}</div></div>`;
  const tm=(t,i,cls)=>`<label class="mini ${cls}">${cls.toUpperCase()}${num('tm_'+t+i,'team',s.team[t][i],0,`data-t="${t}" data-i="${i}"`)}</label>`;
  $('#settings').innerHTML=`<details id="setd"${open?' open':''}><summary>${head(5,'Settings','how strict each rule is · tilt the solver')}</summary>
${row('Make the most of the days','Spread visits so every active day gets one · 5 visits over 5 days, or over 4 if only 4 are on',sset('fill',[[2,'Strict'],[1,'Prefer'],[0,'Off']],s.fill))}
${row('Max visits per person','Shared by everyone · a person’s own max, or a higher visits target, replaces it',num('setmax','setmax',s.maxV,2,'',14)+sset('maxS',SP,s.maxS))}
${row('Back-to-back days','Same person on two days in a row',sset('cons',[[2,'Never'],[1,'Avoid'],[0,'Allow']],s.cons))}
${row('Near-only days','Far places are out on these days · once any place is near, only near ones count',sset('prox',[[2,'Strict'],[1,'Prefer'],[0,'Off']],s.prox)+`<span class="pick">${DN.map((x,d)=>`<button type="button" data-act="proxd" data-d="${d}" aria-pressed="${s.proxDays.includes(d)}">${x.slice(0,2)}</button>`).join('')}</span>`)}
${row('Distance favors','Default for everyone · tap a person’s strict / loose tag to set their own',sset('favD',[[2,'Strict'],[1,'Prefer'],[0,'Off']],s.favD))}
${row('Gender mix','Default for every place · any place can override it',dd('setg','setg',Object.entries(GEN).filter(([k])=>k!=='def'),s.gender,'','Default gender mix')+sset('genS',SP,s.genS))}
${row('Max places per day','Used by days without their own max',num('setcap','setcap',s.cap,2)+sset('capS',SP,s.capS))}
${row('Visit targets','How firmly personal targets are held',sset('strictT',SP,s.strictT))}
${row('Favor class','Its seats are filled first when people run short',sset('favor',[['bal','Balanced'],['main','Main'],['con','Contracted']],s.favor))}
${row('Keep changes minimal','How hard a re-solve sticks to the current plan',sset('stab',[[0,'Off'],[1,'Light'],[2,'Strong']],s.stab))}
${row('Team size','Clinical + Admin seats per class',`<span class="mini">Main</span>${tm('main',0,'c')}${tm('main',1,'a')}<span class="mini">Contracted</span>${tm('con',0,'c')}${tm('con',1,'a')}`)}
${row('Effort','Auto digs deeper by itself when conflicts remain · Deep always does',sset('effort',[[1,'Quick'],[2,'Auto'],[3,'Deep']],s.effort))}
${row('Live solve','Re-solve automatically as you edit',sw('live',S.live,'','Live solve'))}
<div class="srow"><button type="button" class="btn ghost sm" data-act="reset">Reset everything</button></div></details>
<div class="data"><span class="sv${saved?'':' bad'}"><i></i>${esc(note||(saved?'Saved in this browser':'Not saved — this browser blocks storage, export to keep a copy'))}</span><span class="dbtn">${back?'<button type="button" class="btn ghost sm" data-act="undo">Undo</button>':''}<button type="button" class="btn ghost sm" data-act="exp">${I.down}Export</button><button type="button" class="btn ghost sm" data-act="imp">${I.up}Import</button></span></div>`;
}
function planText(np){
  const r=S.res;if(!r)return'';
  return r.places.filter(x=>place(x.id)).sort((a,b)=>a.day-b.day).map(x=>`${DA[x.day]}: ${np?'':place(x.id).name+' — '}${x.team.map(m=>m&&person(m)?person(m).name.trim():'؟').join(' - ')}`).join('\n');
}
function rVisit(){
  const el=$('#visit'),V=VB;el.hidden=!V.open;if(!V.open){el.innerHTML='';return}
  V.who=V.who.filter(id=>{const p=person(id);return p&&p.on&&!p.off.includes(V.day)});
  const n=[0,1].map(k=>V.who.filter(id=>person(id).pool===k).length),left=[0,1].map(k=>Math.max(0,S.set.team[V.type][k]-n[k]));
  const grp=k=>{const l=S.people.filter(p=>p.pool===k&&p.on&&p.name.trim());return l.length?`<div class="vgrp p${k}"><h4>${PN[k]}</h4><div class="chips">${l.map(p=>{const o=p.off.includes(V.day);return`<button type="button" class="chip p${k}" data-act="vwho" data-id="${p.id}" aria-pressed="${V.who.includes(p.id)}"${o?` disabled title="Off on ${DN[V.day]}"`:''}>${I[p.g]}<bdi>${esc(p.name)}</bdi></button>`}).join('')}</div></div>`:''};
  const fills=[0,1].filter(k=>left[k]).map(k=>left[k]+' '+PN[k]).join(' + ');
  const sum=V.fill?(fills?(V.who.length?V.who.length+' chosen, the':'The')+' solver adds '+fills+'.':'The team is complete.'):V.who.length?'Exactly '+V.who.length+(V.who.length>1?' people':' person')+', nobody added.':'Choose at least one person.';
  el.innerHTML=`<div class="vhead"><h2>Add a visit<i lang="ar">زيارة</i></h2><button type="button" class="x" data-act="vclose" aria-label="Close">${I.x}</button></div>
<div class="vrow"><input id="vname" class="grow" dir="auto" maxlength="80" placeholder="Place name" value="${esc(V.name)}" aria-label="Place name">${seg('vtype',Object.entries(TN),V.type)}</div>
<div class="vdays" role="group" aria-label="Day">${DN.map((x,d)=>`<button type="button" data-act="vday" data-d="${d}" class="${S.days[d].on?'':'idle'}" aria-pressed="${d===V.day}"${S.days[d].on?'':' title="Off this week · adding a visit switches it on"'}>${x}</button>`).join('')}</div>
<input id="vq" class="find" dir="auto" autocomplete="off" spellcheck="false" placeholder="Find a person, Enter to choose" value="${esc(VB.q)}" aria-label="Find a person">
${grp(0)}${grp(1)}
<div class="vrow">${seg('vfill',[[1,'Fill the rest'],[0,'Only these people']],V.fill)}</div>
<div class="vfoot"><p>${sum}${S.days[V.day].on?'':' '+DN[V.day]+' will be switched on.'}</p><button type="button" class="btn pri" data-act="vadd"${V.fill||V.who.length?'':' disabled'}>Add to ${DN[V.day]}</button></div>`;
  fVisit();
}
const vHits=()=>hits(named().filter(p=>p.on&&!p.off.includes(VB.day)),VB.q);
function fVisit(){
  const q=!!fold(VB.q),ids=new Set(hits(S.people,VB.q).map(p=>p.id)),top=q&&vHits()[0];
  document.querySelectorAll('#visit .vgrp').forEach(g=>{
    let n=0;
    g.querySelectorAll('.chip').forEach(c=>{c.hidden=!ids.has(c.dataset.id);c.classList.toggle('hit',!!top&&top.id===c.dataset.id);if(!c.hidden)n++});
    g.hidden=!n;
  });
}
const vre=b=>{rVisit();const n=$('#visit').querySelector(Object.entries(b.dataset).map(([k,v])=>`[data-${k}="${CSS.escape(v)}"]`).join(''));if(n)n.focus({preventScroll:true});return false};
function route(pl,act){
  const n=act.length,pt=act.map((d,i)=>[(i+.5)*100/n,i%2?26:58]);
  return`<div class="route"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${pt.map(([x,y],i)=>{if(!i)return`M${x} ${y}`;const [a,b]=pt[i-1],m=(a+x)/2;return`C${m} ${b} ${m} ${y} ${x} ${y}`}).join('')}"/></svg>${act.map((d,i)=>{const k=pl.filter(x=>x.day===d).length;return`<div class="stop${k?' on':''}" style="left:${pt[i][0]}%;top:${pt[i][1]}%" title="${k} visit${k===1?'':'s'} on ${DN[d]}"><b>${k}</b><span>${DN[d]}</span></div>`}).join('')}</div>`;
}
function rResult(){
  const el=$('#result'),r=S.res,fl=flash;flash=null;
  if(anchor&&el.contains(anchor))shut();
  $('#go').classList.toggle('busy',busy);
  const pl=r?r.places.filter(x=>place(x.id)):[],bar=s=>`<div class="rhead"><h2>Plan<i lang="ar">الخطة</i></h2><div class="ract">${s?'<button type="button" class="btn line" data-act="shuffle" title="Try a different valid plan">Reshuffle</button>':''}<button type="button" class="btn amb" id="addv" data-act="vopen">${I.plus}Add visit</button></div></div>`;
  if(!pl.length){el.innerHTML=`<div class="hero">${bar(false)}</div><p class="hint">${r&&r.issues.length?esc(r.issues[0].m):busy?'Solving…':'Press Solve to build this week.'}</p>`;return}
  const act=S.days.map((d,i)=>d.on?i:-1).filter(i=>i>=0),days=[...new Set(act.concat(pl.map(x=>x.day)))].sort((a,b)=>a-b);
  const pinned=(m,p)=>S.rules.some(k=>k.t==='pin'&&k.s!==0&&k.a===m&&k.b===p);
  const chip=(x,m,k)=>{const p=m&&person(m);if(!p)return`<span class="chip empty">${PN[x.pools[k]]} seat</span>`;return`<button type="button" class="chip p${p.pool}${pinned(m,x.id)?' pin':''}${fl&&!fl.has(x.id+':'+m)?' new':''}" data-act="chip" data-p="${x.id}" data-m="${m}" aria-haspopup="menu" aria-expanded="false">${I[p.g]}<bdi>${esc(p.name)}</bdi></button>`};
  const dayH=d=>`<section class="rday${S.set.prox&&S.set.proxDays.includes(d)?' prox':''}"><h3><b>${DN[d]}</b><span>${DA[d]}</span><button type="button" class="plus" data-act="vopen" data-d="${d}" title="Add a visit on ${DN[d]}" aria-label="Add a visit on ${DN[d]}">${I.plus}</button></h3><div class="rps">${pl.some(x=>x.day===d)?'':'<p class="idle">No visit</p>'}${pl.filter(x=>x.day===d).map(x=>{const p=place(x.id),fx=p.day===d,ds=p.dist||'mid';return`<article class="rplace ${p.type}"><header><i class="mark"></i><bdi>${esc(p.name)}</bdi><span class="tag">${TN[p.type]}</span>${ds==='mid'?'':`<span class="tag ${ds}">${ds}</span>`}<button type="button" class="ic" data-act="fixday" data-id="${p.id}" data-d="${d}" aria-pressed="${fx}" title="${fx?'Day is fixed — tap to free it':'Keep this place on this day'}">${fx?I.pin+'day fixed':'fix day'}</button></header><div class="chips">${x.team.map((m,k)=>chip(x,m,k)).join('')}</div></article>`}).join('')}</div></section>`;
  const seats=pl.reduce((a,x)=>a+x.team.length,0),li=i=>`<li class="${i.h?'h':'s'}" dir="ltr">${esc(i.m)}</li>`,hard=r.issues.filter(i=>i.h),loose=r.issues.filter(i=>!i.h);
  const loadH=S.people.filter(p=>p.name.trim()).map(p=>{const ds=new Set(pl.filter(x=>x.team.includes(p.id)).map(x=>x.day)),c=r.counts[p.id]||0,t=r.targets[p.id];return`<li class="p${p.pool}${p.on?'':' out'}"><bdi>${esc(p.name)}</bdi><span class="pips">${act.map(d=>`<i class="${ds.has(d)?'v':!p.on||p.off.includes(d)?'o':''}" title="${DN[d]}"></i>`).join('')}</span><b>${c}<small> / ${t??0}</small></b></li>`}).join('');
  el.innerHTML=`<div class="hero">${bar(true)}${route(pl,days)}
<div class="status${r.hard?' bad':''}"><b>${r.hard?r.hard+' conflict'+(r.hard>1?'s':'')+' · best effort':loose.length?'Strict rules satisfied':'All rules satisfied'}</b>${stale?'<em>inputs changed — press Solve</em>':deep?'<em>searching deeper…</em>':r.opt?'<em title="No plan can score better with these inputs">proven best</em>':''}<span>${pl.length} places · ${seats} seats · ${r.ms} ms${r.lvl?' · deep '+r.lvl:''}${r.changes?' · '+r.changes+' change'+(r.changes>1?'s':''):''}</span></div></div>
${r.need>S.set.maxV?`<div class="fix"><span>There are more seats than ${S.set.maxV} visit${S.set.maxV>1?'s':''} each can cover.</span><button type="button" class="btn pri" data-act="lift" data-v="${r.need}">Allow ${r.need} each</button></div>`:''}
${days.map(dayH).join('')}
${hard.length?`<ul class="issues">${hard.map(li).join('')}</ul>`:''}
${loose.length?`<details class="soft" id="softd"${openSoft?' open':''}><summary>${loose.length} loose preference${loose.length>1?'s':''} not met</summary><ul class="issues">${loose.map(li).join('')}</ul></details>`:''}
<div class="sub load"><h4>Load <span>visits / target</span></h4><ul>${loadH}</ul></div>
<div class="sub"><h4>Text plan <span class="cp"><button type="button" class="btn ghost sm" data-act="copy">Copy</button><button type="button" class="btn ghost sm" data-act="copy" data-np="1" title="Same lines without the place names">Copy without places</button></span></h4><pre id="out" dir="rtl">${esc(planText())}</pre></div>`;
}
function render(){
  const a=document.activeElement,id=focusId||(a&&a.id),q=!id&&a&&a.dataset&&a.dataset.act?Object.entries(a.dataset).map(([k,v])=>`[data-${k}="${CSS.escape(v)}"]`).join(''):'';focusId='';
  rWeek();rPlaces();rPeople();rRules();rSet();rVisit();rResult();
  document.querySelectorAll('#theme button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.theme));
  const n=id?document.getElementById(id):q?document.querySelector(q):null;
  if(n&&n!==document.activeElement)n.focus({preventScroll:true});
  if(anchor&&!anchor.isConnected){const b=anchor.id&&document.getElementById(anchor.id);if(b){anchor=b;b.setAttribute('aria-expanded','true')}else shut()}
}
function applyTheme(){const r=document.documentElement;if(S.theme==='system')delete r.dataset.theme;else r.dataset.theme=S.theme}
function addRule(a,t,b,s){
  if(!a||!b||a===b)return;
  const sym=t==='not'||t==='with',r={a,t,b};
  if(SOFT[t])r.s=s===0?0:1;
  S.rules=S.rules.filter(k=>!((k.t===t||k.t===OPP[t])&&((k.a===a&&k.b===b)||(sym&&k.a===b&&k.b===a))));
  S.rules.push(r);
}
const dropRules=id=>{S.rules=S.rules.filter(r=>r.a!==id&&r.b!==id)};
function run(c,part){
  return new Promise(res=>{
    const sync=()=>setTimeout(()=>res(solvePlan(Object.assign(c,{budget:900}))),20);
    if(noW)return sync();
    try{
      worker=worker||new Worker('js/solver.js');
      worker.onmessage=e=>{if(e.data.part)part(e.data);else res(e.data)};
      worker.onerror=e=>{if(e.preventDefault)e.preventDefault();noW=true;worker=null;sync()};
      worker.postMessage(c);
    }catch(e){noW=true;sync()}
  });
}
function solve(anew){
  clearTimeout(timer);
  const cut=busy;
  if(cut){if(!worker){queued=true;return}worker.terminate();worker=null}
  const id=++job;
  busy=true;deep=false;stale=false;$('#go').classList.add('busy');
  const old=S.res&&S.res.places.length?S.res:null,ease=soft||(cut&&eased)?1:0;soft=false;eased=ease;
  const base=!anew&&old?{day:Object.fromEntries(old.places.map(p=>[p.id,p.day])),team:Object.fromEntries(old.places.map(p=>[p.id,p.team.filter(Boolean)]))}:null;
  const show=(r,p)=>{
    if(id!==job)return;
    delete r.part;
    flash=base?new Set(old.places.flatMap(x=>x.team.map(m=>x.id+':'+m))):null;
    S.res=r;deep=p;busy=p;save();rResult();
    console.info('[mashwar] '+(p?'first pass · ':'')+(r.hard?r.hard+' conflicts':'all strict rules satisfied')+' · cost '+r.cost+' · '+r.ms+' ms · level '+r.lvl+(p?'':'\n'+planText()));
    if(p)return;
    eased=0;
    if(queued){queued=false;solve(false)}
  };
  run({days:S.days,places:S.places,people:S.people.filter(p=>p.name.trim()),rules:S.rules,set:S.set,seed:S.seed,base,ease},r=>show(r,true)).then(r=>show(r,false));
}
function queue(){clearTimeout(timer);if(S.live)timer=setTimeout(()=>solve(false),280);else stale=true}
function commit(){save();queue();if(held)pend=true;else setTimeout(render,0)}
function shut(back){
  const m=$('#menu'),a=anchor;anchor=null;pk=null;
  if(a)a.setAttribute('aria-expanded','false');
  if(m.hidden)return;
  m.hidden=true;
  if(back&&a&&a.isConnected)a.focus({preventScroll:true});
}
function dock(b,keep){
  const m=$('#menu'),r=b.getBoundingClientRect(),w=document.documentElement.clientWidth,h=m.offsetHeight;
  if(!keep)dUp=innerHeight-r.bottom<h+12&&r.top>h+12;
  m.style.top=(dUp?r.top-h-6:r.bottom+6)+scrollY+'px';
  m.style.left=Math.max(8,Math.min(r.left,w-m.offsetWidth-8))+scrollX+'px';
}
function pop(b,html,role,cls=''){
  const m=$('#menu');
  if(!cls)pk=null;
  m.className=cls;m.scrollTop=0;
  if(anchor)anchor.setAttribute('aria-expanded','false');
  anchor=b;b.setAttribute('aria-expanded','true');
  m.setAttribute('role',role);m.innerHTML=html;m.style.minWidth='';m.hidden=false;
  if(!cls)m.style.minWidth=Math.max(b.getBoundingClientRect().width,148)+'px';
  dock(b);
  const f=m.querySelector('[aria-selected=true]')||m.querySelector('button');
  if(f)f.focus({preventScroll:true});
}
function ddMenu(b){
  const o=DD[b.id]||[];if(!o.length)return;
  pop(b,o.map(([v,l])=>`<button type="button" role="option" data-act="pick" data-dd="${b.id}" data-v="${esc(v)}" aria-selected="${String(v)===b.dataset.v}"><bdi>${esc(l)}</bdi>${I.ok}</button>`).join(''),'listbox');
}
function mRows(){
  const sel=new Set(rb[pk.id[1]]),l=hits(src(pk.id),pk.q),q=!!fold(pk.q);
  return l.length?l.map((x,i)=>`<button type="button" role="option" data-act="mt" data-id="${x.id}" class="${q&&!i?'hit':''}" aria-selected="${sel.has(x.id)}"><span class="o"><i class="${x.type?'l '+x.type:'p'+x.pool}"></i><bdi>${esc(x.name)}</bdi></span>${I.ok}</button>`).join(''):'<p>No match</p>';
}
function mSync(){
  const sel=new Set(rb[pk.id[1]]),m=$('#menu'),l=src(pk.id);
  m.querySelectorAll('[role=option]').forEach(b=>b.setAttribute('aria-selected',sel.has(b.dataset.id)));
  groups(pk.id).forEach(([k,,f])=>{const g=l.filter(f),b=m.querySelector(`[data-act=mg][data-v="${k}"]`);if(b)b.setAttribute('aria-pressed',g.length>0&&g.every(x=>sel.has(x.id)))});
  rRules();
  anchor=document.getElementById(pk.id);
  anchor.setAttribute('aria-expanded','true');
  dock(anchor,true);
}
function mFind(q){pk.q=q;$('#ml').innerHTML=mRows();$('#menu').scrollTop=0;dock(anchor,true)}
function pickMenu(b){
  pk={id:b.id,q:''};
  const who=src(b.id)!==S.places;
  pop(b,`<div class="mtop"><input id="mq" dir="auto" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="${who?'Type a name, Enter to pick':'Type a place, Enter to pick'}" aria-label="${who?'Find people':'Find places'}"><div class="mg">${groups(b.id).map(([k,l])=>`<button type="button" data-act="mg" data-v="${k}" aria-pressed="false">${l}</button>`).join('')}<button type="button" data-act="mg" data-v="">Clear</button></div></div><div id="ml" role="listbox" aria-multiselectable="true" aria-label="${who?'People':'Places'}">${mRows()}</div>`,'dialog','pk');
  mSync();
  if(matchMedia('(pointer:fine)').matches)$('#mq').focus({preventScroll:true});
}
function chipMenu(b){
  const d=b.dataset,x=S.res.places.find(k=>k.id===d.p);if(!x)return;
  const pin=S.rules.some(r=>r.t==='pin'&&r.s!==0&&r.a===d.m&&r.b===d.p),at=`role="menuitem" data-act="mrule" data-p="${d.p}" data-m="${d.m}"`;
  pop(b,`<h5><bdi>${esc(nameOf(d.m))}</bdi> · <bdi>${esc(nameOf(d.p))}</bdi></h5><button type="button" ${at} data-t="${pin?'unpin':'pin'}">${pin?'Unpin from here':'Pin here'}</button><button type="button" ${at} data-t="ban">Never here</button><button type="button" ${at} data-t="off" data-d="${x.day}">Off on ${DN[x.day]}</button>`,'menu');
}
const A={
  day(d){const x=S.days[+d.d];x.on=!x.on},
  pinc(d){const t=d.t,n=S.places.filter(p=>p.type===t).length;S.places.splice(t==='main'?n:S.places.length,0,{id:nid(),name:TA[t]+' '+(n+1),type:t,dist:'mid',day:-1,gender:'def',c:null,a:null})},
  pdec(d){for(let i=S.places.length-1;i>=0;i--)if(S.places[i].type===d.t){dropRules(S.places[i].id);S.places.splice(i,1);break}},
  pdel(d){dropRules(d.id);S.places=S.places.filter(p=>p.id!==d.id)},
  dist(d){place(d.id).dist=d.v;soft=true},
  fav(d){person(d.id).fav=d.v;soft=true},
  favs(d){const p=person(d.id),g=S.set.favD===2?1:0,n=(p.favS==null?g:p.favS)?0:1;p.favS=n===g?null:n;soft=true},
  gen(d){const p=person(d.id);p.g=p.g==='m'?'f':'m'},
  pool(d){const p=person(d.id);p.pool=1-p.pool},
  pon(d){const p=person(d.id);p.on=!p.on},
  off(d){const p=person(d.id),x=+d.d,i=p.off.indexOf(x);if(i<0)p.off.push(x);else p.off.splice(i,1)},
  del(d){dropRules(d.id);S.people=S.people.filter(p=>p.id!==d.id)},
  padd(d){const id=nid();S.people.push({id,name:'',pool:+d.q,g:'m',fav:'any',favS:null,target:null,max:null,on:true,off:[]});pq='';focusId='nm_'+id},
  radd(){
    const l=pairs();if(!l.length)return false;
    l.forEach(([a,b])=>addRule(a,rb.t,b,rb.s));
    rb.a=[];rb.b=[];focusId='ra';soft=true;
  },
  rdel(d){const x=new Set(d.i.split(',').map(Number));S.rules=S.rules.filter((_,i)=>!x.has(i))},
  rs(d){const x=d.i.split(',').map(i=>S.rules[+i]),v=x[0].s===0?1:0;x.forEach(r=>{r.s=v});soft=true},
  mp(d,b){if(anchor===b)shut(true);else pickMenu(b);return false},
  mt(d){
    const l=rb[pk.id[1]],i=l.indexOf(d.id);
    if(i<0)l.push(d.id);else l.splice(i,1);
    if(pk.q){const q=$('#mq');q.value='';mFind('');q.focus({preventScroll:true})}
    mSync();return false;
  },
  mg(d){
    const k=pk.id[1],g=groups(pk.id).find(x=>x[0]===d.v);
    if(!g)rb[k]=[];
    else{const ids=src(pk.id).filter(g[2]).map(x=>x.id),all=ids.every(id=>rb[k].includes(id));rb[k]=all?rb[k].filter(id=>!ids.includes(id)):[...new Set(rb[k].concat(ids))]}
    mSync();return false;
  },
  rbs(d){rb.s=+d.v;rRules();return false},
  set(d){S.set[d.k]=/^\d+$/.test(d.v)?+d.v:d.v;if(d.k==='favD')soft=true},
  proxd(d){const x=+d.d,l=S.set.proxDays,i=l.indexOf(x);if(i<0)l.push(x);else l.splice(i,1)},
  live(){S.live=!S.live},
  mv(d){S.set.maxV=Math.max(1,Math.min(14,S.set.maxV+ +d.v));soft=true},
  lift(d){S.set.maxV=+d.v;soft=true},
  vopen(d){
    const act=DN.map((_,i)=>i).filter(i=>S.days[i].on),pl=S.res?S.res.places.filter(x=>place(x.id)):[],n=i=>pl.filter(x=>x.day===i).length;
    const day=d.d!=null?+d.d:act.length?act.reduce((a,b)=>n(b)<n(a)?b:a):1;
    VB=VB.open?{...VB,day}:{open:true,name:'',type:VB.type,day,who:[],fill:1,q:''};
    rVisit();$('#visit').scrollIntoView({block:'nearest'});$('#vname').focus({preventScroll:true});return false;
  },
  vclose(){VB.open=false;rVisit();const b=$('#addv');if(b)b.focus({preventScroll:true});return false},
  vtype(d,b){VB.type=d.v;return vre(b)},
  vday(d,b){VB.day=+d.d;return vre(b)},
  vfill(d,b){VB.fill=+d.v;return vre(b)},
  vwho(d,b){
    const i=VB.who.indexOf(d.id),q=VB.q;VB.q='';
    if(i<0)VB.who.push(d.id);else VB.who.splice(i,1);
    if(!q)return vre(b);
    rVisit();$('#vq').focus({preventScroll:true});return false;
  },
  vadd(){
    const V=VB,t=V.type,who=V.who.map(person).filter(Boolean),def=S.set.team[t];
    if(!V.fill&&!who.length)return false;
    const n=[0,1].map(k=>who.filter(p=>p.pool===k).length),st=[0,1].map(k=>V.fill?Math.max(def[k],n[k]):n[k]),own=k=>st[k]===def[k]&&V.fill?null:st[k];
    const m=S.places.filter(p=>p.type===t).length,id=nid(),day=S.days[V.day];
    day.on=true;
    S.places.splice(t==='main'?m:S.places.length,0,{id,name:V.name.trim()||TA[t]+' '+(m+1),type:t,dist:'mid',day:V.day,gender:who.length&&who.length===st[0]+st[1]?'any':'def',c:own(0),a:own(1)});
    who.forEach(p=>addRule(p.id,'pin',id,1));
    const k=S.places.filter(p=>p.day===V.day).length;if(k>(day.cap==null?S.set.cap:day.cap))day.cap=k;
    VB.open=false;soft=true;focusId='addv';
  },
  fixday(d){const p=place(d.id);p.day=p.day===+d.d?-1:+d.d},
  mrule(d){
    if(d.t==='pin'||d.t==='ban')addRule(d.m,d.t,d.p,1);
    else if(d.t==='unpin')S.rules=S.rules.filter(r=>!(r.t==='pin'&&r.a===d.m&&r.b===d.p));
    else{const p=person(d.m),x=+d.d;if(p&&!p.off.includes(x))p.off.push(x)}
  },
  reset(d,b){
    if(d.sure){back=JSON.stringify(S);const t=S.theme;S=fresh();S.theme=t;note='Everything reset.';return}
    b.dataset.sure='1';b.textContent='Tap again to reset';
    setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Reset everything'}},2600);
    return false;
  },
  theme(d){S.theme=d.v;applyTheme();save();render();return false},
  exp(){
    const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify({app:'mashwar',v:1,at:new Date().toISOString(),data:S},null,1)],{type:'application/json'}));
    a.href=u;a.download='mashwar-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),1500);note='Backup file exported.';rSet();return false;
  },
  imp(){const f=$('#imp');f.value='';f.click();return false},
  undo(){if(!back)return false;const t=S.theme,cur=JSON.stringify(S);S=JSON.parse(back);S.theme=t;back=cur;note='Previous data restored.'},
  solve(){solve(false);return false},
  shuffle(){S.seed=(S.seed||1)+1;solve(true);return false},
  dd(d,b){if(anchor===b)shut(true);else ddMenu(b);return false},
  chip(d,b){if(anchor===b)shut(true);else chipMenu(b);return false},
  pick(d){
    const b=document.getElementById(d.dd);if(!b)return false;
    const f=b.dataset.f;focusId=b.id;
    if(f==='rt'){rb.t=d.v;rRules();const n=document.getElementById(focusId);focusId='';if(n)n.focus({preventScroll:true});return false}
    F[f](b.dataset,d.v,null);
  },
  copy(d,b){
    const t=planText(d.np==='1'),l=b.textContent;
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(()=>{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;top:0;opacity:0';document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}).then(()=>{b.textContent='Copied';setTimeout(()=>{if(b.isConnected)b.textContent=l},1200)});
    return false;
  }
};
const F={
  cap(d,v,n){S.days[+d.d].cap=n},
  pname(d,v){const p=place(d.id);if(v.trim())p.name=v.trim()},
  pday(d,v){place(d.id).day=+v},
  pgen(d,v){place(d.id).gender=v},
  pc(d,v,n){place(d.id).c=n},
  pa(d,v,n){place(d.id).a=n},
  name(d,v){person(d.id).name=v.trim()},
  target(d,v,n){person(d.id).target=n},
  pmax(d,v,n){person(d.id).max=n},
  setmax(d,v,n){S.set.maxV=n||1;soft=true},
  setg(d,v){S.set.gender=v},
  setcap(d,v,n){S.set.cap=n||1},
  team(d,v,n){S.set.team[d.t][+d.i]=n||0}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]'),k=b&&b.dataset.act;
  if(k!=='chip'&&k!=='dd'&&k!=='mp'&&!(pk&&$('#menu').contains(e.target)))shut();
  if(!b)return;
  const fn=A[k];note='';
  if(fn&&fn(b.dataset,b)!==false)commit();
});
document.addEventListener('change',e=>{
  const t=e.target,f=t.dataset.f;if(!f||!F[f])return;
  const v=t.value,n=v===''?null:Math.max(0,Math.round(+v)||0);
  F[f](t.dataset,v,n);commit();
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='vname')VB.name=t.value;
  else if(t.id==='vq'){VB.q=t.value;fVisit()}
  else if(t.id==='pq'){pq=t.value;fPeople()}
  else if(t.id==='mq'&&pk)mFind(t.value);
});
document.addEventListener('toggle',e=>{if(e.target.id==='setd')open=e.target.open;else if(e.target.id==='softd')openSoft=e.target.open},true);
document.addEventListener('keydown',e=>{
  const m=$('#menu'),mod=e.ctrlKey||e.metaKey||e.altKey,t=e.target;
  if(!m.hidden){
    if(pk&&m.contains(t)){
      const inq=t.id==='mq';
      if(e.key==='Enter'&&inq&&!mod&&!e.isComposing){
        e.preventDefault();
        const o=m.querySelector('[role=option]');
        if(!fold(pk.q))shut(true);else if(o)A.mt(o.dataset);
        return;
      }
      if(e.key==='Backspace'&&inq&&!pk.q&&!e.repeat){if(rb[pk.id[1]].pop())mSync();return}
      if(e.key==='Tab'){shut(true);return}
      if(inq&&(e.key==='Home'||e.key==='End'))return;
      if(!inq&&e.key.length===1&&e.key!==' '&&!mod){$('#mq').focus({preventScroll:true});return}
    }
    if(e.key==='Escape'){shut(true);return}
    if(e.key==='Tab'){shut();return}
    const k={ArrowDown:1,ArrowUp:-1,Home:-9,End:9}[e.key];
    if(k){e.preventDefault();const l=[...m.querySelectorAll('button')],i=l.indexOf(document.activeElement),j=k===-9?0:k===9?l.length-1:i<0?(pk&&k===1?l.findIndex(x=>x.dataset.act==='mt'):0):(i+k+l.length)%l.length;if(l[j])l[j].focus()}
  }
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter')solve(false);
  else if(e.key==='Enter'&&e.target.id==='vname'&&!e.isComposing){const b=$('#visit [data-act=vadd]');if(b)b.click()}
  else if(e.key==='Enter'&&t.id==='vq'&&!e.isComposing){const p=fold(VB.q)&&vHits()[0];if(p)A.vwho({id:p.id})}
  else if(e.key==='Enter'&&t.id==='pq'&&!e.isComposing){const p=fold(pq)&&hits(S.people,pq)[0],n=p&&document.getElementById('nm_'+p.id);if(n){n.focus();n.select()}}
  else if(e.key==='Escape'&&t.id==='vq'&&VB.q){VB.q=t.value='';fVisit()}
  else if(e.key==='Escape'&&t.id==='pq'){pq=t.value='';fPeople()}
  else if(m.hidden&&!mod&&(e.key==='/'||(e.code==='Slash'&&!e.shiftKey))&&!/^(INPUT|TEXTAREA)$/.test(t.tagName)){e.preventDefault();const n=$('#pq');n.scrollIntoView({block:'center'});n.focus({preventScroll:true});n.select()}
  else if(e.key==='Escape'&&VB.open&&$('#visit').contains(e.target))A.vclose();
});
addEventListener('pointerdown',()=>{held=true},true);
['pointerup','pointercancel'].forEach(k=>addEventListener(k,()=>{held=false;if(pend){pend=false;setTimeout(render,60)}},true));
addEventListener('resize',()=>{if(pk&&$('#menu').contains(document.activeElement))dock(anchor);else shut()});
$('.out').addEventListener('scroll',()=>{if(anchor&&$('#result').contains(anchor))shut()},{passive:true});
$('#imp').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;
  const fail=m=>{note=m;rSet()};
  if(f.size>3e6)return fail('That file is too large to be a Mashwar backup.');
  const r=new FileReader();
  r.onerror=()=>fail('Could not read that file.');
  r.onload=()=>{
    let s=null;try{s=norm(JSON.parse(r.result))}catch(x){}
    if(!s)return fail('Not a Mashwar backup — nothing was changed.');
    back=JSON.stringify(S);s.theme=S.theme;S=s;stale=false;
    note='Imported '+S.people.length+' people · '+S.places.length+' places.';
    save();render();if(!S.res||busy)solve(false);
  };
  r.readAsText(f);
});
applyTheme();render();
if(!S.res)solve(false);
