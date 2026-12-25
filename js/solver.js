function solvePlan(cfg,emit){
  const t0=Date.now(),DN=['Sat','Sun','Mon','Tue','Wed','Thu','Fri'],PN=['Clinical','Admin'];
  const set=cfg.set,P=cfg.places,M=cfg.people,nP=P.length,nM=M.length,notes=[];
  const q=s=>'\u2068'+s+'\u2069';
  const act=[],isAct=new Uint8Array(7);
  cfg.days.forEach((d,i)=>{if(d.on){act.push(i);isAct[i]=1}});
  const done=x=>Object.assign({places:[],issues:notes,hard:notes.filter(n=>n.h).length,cost:0,changes:0,counts:{},targets:{},ms:Date.now()-t0,lvl:0},x);
  if(!nP){notes.push({h:0,m:'Add at least one place to plan.'});return done()}
  if(!act.length){notes.push({h:1,m:'No active days this week.'});return done()}
  let sd=(cfg.seed>>>0)||1;
  const rnd=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const H=1000,WP=60,WK=60,WT=40,WB=15,WS=3,WN=2,WL=45,WF=14,WG=50,WD=50,SB=[0,8,25][set.stab]||0,WC=cfg.ease?Math.min(3,SB):SB;
  const cons=set.cons|0,prox=set.prox|0,strictT=!!set.strictT,favD=set.favD==null?1:set.favD|0,genS=set.genS!==0,capS=set.capS!==0,DV={near:0,mid:1,far:2},DL=['near','mid','far'];
  const mi={},pi={};M.forEach((m,i)=>mi[m.id]=i);P.forEach((p,i)=>pi[p.id]=i);
  const cap=cfg.days.map(d=>d.cap==null?set.cap:d.cap);
  const WI=[0,90,H][set.fill|0]||0,spare=Math.max(0,act.filter(d=>cap[d]>0).length-nP),maxS=set.maxS!==0,topV=set.maxV==null?99:set.maxV;
  const limAt=(m,v)=>m.max!=null?m.max:m.target!=null?Math.max(m.target,v):v,lim=M.map(m=>limAt(m,topV));
  const G=M.map(m=>m.g==='m'?1:0);
  const off=M.map(m=>{let b=0;for(let d=0;d<7;d++)if(!m.on||m.off.indexOf(d)>=0)b|=1<<d;return b});
  const proxDay=new Uint8Array(7);(set.proxDays||[]).forEach(d=>proxDay[d]=1);
  const forbid=new Uint8Array(nM*nP),dist=new Int8Array(nM*nP),ban=new Uint8Array(nM*nM),hasNear=new Uint8Array(nM),withP=[],pins=[],wants=[];
  for(let m=0;m<nM;m++)for(let p=0;p<nP;p++)dist[m*nP+p]=DV[P[p].dist]==null?1:DV[P[p].dist];
  cfg.rules.forEach(r=>{
    const a=mi[r.a],st=r.s===0?2:1;if(a==null)return;
    if(r.t==='not'||r.t==='with'){const b=mi[r.b];if(b==null||b===a)return;if(r.t==='not')ban[a*nM+b]=ban[b*nM+a]=st;else withP.push([a,b,st]);return}
    const p=pi[r.b];if(p==null)return;
    if(r.t==='pin')(st===1?pins:wants).push([a,p]);
    else if(r.t==='ban')forbid[a*nP+p]=st;
    else if(r.t==='near')dist[a*nP+p]=0;
    else if(r.t==='far')dist[a*nP+p]=2;
  });
  for(let m=0;m<nM;m++)for(let p=0;p<nP;p++)if(!dist[m*nP+p])hasNear[m]=1;
  const fav=M.map(m=>favD&&DV[m.fav]!=null?DV[m.fav]:-1),favH=M.map(m=>m.favS==null?+(favD===2):+(m.favS===1));
  const sStart=[],sPool=[],sPlace=[],gRule=[],emptyW=[],fixed=new Int8Array(nP);
  P.forEach((p,i)=>{
    const def=set.team[p.type]||[2,1],c=p.c==null?def[0]:p.c,a=p.a==null?def[1]:p.a;
    sStart.push(sPool.length);
    for(let k=0;k<c+a;k++){sPool.push(k<c?0:1);sPlace.push(i)}
    gRule.push(!p.gender||p.gender==='def'?set.gender:p.gender);
    emptyW.push(H*(set.favor===p.type?1.6:.9));
    fixed[i]=-1;
    if(p.day>=0){if(isAct[p.day])fixed[i]=p.day;else notes.push({h:0,m:q(p.name)+': '+DN[p.day]+' is switched off, so its day was picked automatically.'})}
  });
  const nS=sPool.length;sStart.push(nS);
  const byPool=[[],[]];M.forEach((m,i)=>byPool[m.pool].push(i));
  const tgt=new Float64Array(nM),expl=new Uint8Array(nM),hc=a=>a.filter(n=>n.h&&!n.x).length;
  const room=(i,v)=>{let n=0,run=0;for(let d=0;d<7;d++){if(isAct[d]&&!(off[i]>>d&1)){run++;if(cons!==2||run&1)n++}else run=0}if(maxS)n=Math.min(n,limAt(M[i],v));return expl[i]&&strictT?Math.min(n,tgt[i]):n};
  const seats=[0,0],reach=(k,v)=>byPool[k].reduce((a,i)=>a+room(i,v),0);let short=false,need=0;
  for(let k=0;k<2;k++){
    let ex=0;
    for(let s=0;s<nS;s++)if(sPool[s]===k)seats[k]++;
    byPool[k].forEach(i=>{if(M[i].target!=null){expl[i]=1;tgt[i]=M[i].target;ex+=M[i].target}});
    const au=byPool[k].filter(i=>!expl[i]).map(i=>[room(i,topV),i]).sort((a,b)=>a[0]-b[0]),tot=seats[k];let left=tot-ex;
    au.forEach(([r,i],j)=>{const t=Math.max(0,Math.min(r,left/(au.length-j)));tgt[i]=t;left-=t});
    const can=reach(k,topV),lw=[cons===2&&'back-to-back days barred',maxS&&topV<99&&'a max of '+topV+' visits each'].filter(Boolean).join(' and ');
    if(tot>can){short=true;notes.push({h:1,x:1,m:'Why: '+tot+' '+PN[k]+' seats to fill, but '+PN[k]+' people can cover at most '+can+' visit'+(can===1?'':'s')+' this week'+(lw?' with '+lw:'')+'.'})}
  }
  if(short&&maxS)for(let v=topV+1;v<8&&!need;v++)if(reach(0,v)>=seats[0]&&reach(1,v)>=seats[1])need=v;
  const slots=act.reduce((a,d)=>a+cap[d],0);
  if(capS&&nP>slots)notes.push({h:1,x:1,m:'Why: '+nP+' places need a day, but the active days hold at most '+slots+'.'});
  const B=cfg.base,baseDay=new Int8Array(nP).fill(-1),baseHas=new Uint8Array(nP),baseIn=new Uint8Array(nP*nM),baseList=P.map(()=>[]);
  if(B)P.forEach((p,i)=>{
    if(B.day[p.id]==null)return;
    baseHas[i]=1;baseDay[i]=B.day[p.id];
    (B.team[p.id]||[]).forEach(id=>{const m=mi[id];if(m!=null){baseIn[i*nM+m]=1;baseList[i].push(m)}});
  });
  const stick=!!B&&WC>0;
  const pinTeam=new Int16Array(nS).fill(-1),lock=new Uint8Array(nS);
  pins.forEach(([a,p])=>{
    let ok=false;
    for(let s=sStart[p];s<sStart[p+1];s++)if(pinTeam[s]===a)ok=true;
    if(!ok)for(let s=sStart[p];s<sStart[p+1];s++)if(pinTeam[s]<0&&sPool[s]===M[a].pool){pinTeam[s]=a;lock[s]=1;ok=true;break}
    if(!ok)notes.push({h:1,m:q(M[a].name)+' cannot be pinned to '+q(P[p].name)+': no '+PN[M[a].pool]+' seat left there.'});
  });
  const withL=M.map(()=>[]),wantL=P.map(()=>[]),nW=withP.length;
  withP.forEach(w=>{withL[w[0]].push([w[1],w[2],w[0],w[1]]);withL[w[1]].push([w[0],w[2],w[0],w[1]])});
  wants.forEach(w=>wantL[w[1]].push(w[0]));
  const team=new Int16Array(nS),day=new Int8Array(nP),cnt=new Int16Array(nM),dc=new Int16Array(nM*8),perDay=new Int16Array(7);
  const pc=new Float64Array(nP),mc=new Float64Array(nM),dk=new Float64Array(7);
  const inPlace=(p,m)=>{for(let s=sStart[p];s<sStart[p+1];s++)if(team[s]===m)return true;return false};
  const dupe=p=>{for(let s=sStart[p];s<sStart[p+1];s++)if(team[s]>=0)for(let t=s+1;t<sStart[p+1];t++)if(team[t]===team[s])return true;return false};
  function pcost(p,R){
    const d=day[p],s0=sStart[p],s1=sStart[p+1],bh=stick&&baseHas[p];let c=0,nm=0,nf=0,e0=0,e1=0;
    for(let s=s0;s<s1;s++){
      const m=team[s];
      if(m<0){if(sPool[s])e1++;else e0++;continue}
      if(G[m])nm++;else nf++;
      if(off[m]>>d&1){c+=H;if(R)R.push({h:1,m:q(M[m].name)+' is off on '+DN[d]+' but placed at '+q(P[p].name)+'.'})}
      const fb=forbid[m*nP+p];
      if(fb){c+=fb===1?H:WL;if(R)R.push({h:fb===1?1:0,m:q(M[m].name)+(fb===1?' is barred from ':' would rather skip ')+q(P[p].name)+'.'})}
      const v=dist[m*nP+p],fv=fav[m];
      if(prox&&proxDay[d]&&(v===2||(v&&hasNear[m]))){c+=prox===2?H:WP;if(R)R.push({h:prox===2?1:0,m:q(P[p].name)+' is not a near place for '+q(M[m].name)+' on '+DN[d]+'.'})}
      else c+=(v-1)*WN;
      if(fv>=0&&v!==fv){const g=v>fv?v-fv:fv-v;c+=g*(favH[m]?H:WF);if(R)R.push({h:favH[m],m:q(M[m].name)+' favors '+DL[fv]+' places, '+q(P[p].name)+' is '+DL[v]+'.'})}
      if(bh&&!baseIn[p*nM+m])c+=WC;
      for(let t=s+1;t<s1;t++){const o=team[t],bn=o>=0?ban[m*nM+o]:0;if(bn){c+=bn===1?H:WL;if(R)R.push({h:bn===1?1:0,m:q(M[m].name)+' and '+q(M[o].name)+(bn===1?' must not share ':' would rather not share ')+q(P[p].name)+'.'})}}
      const wl=withL[m];
      for(let w=0;w<wl.length;w++){const e=wl[w];if(!inPlace(p,e[0])){c+=e[1]===1?H:WL;if(R)R.push({h:e[1]===1?1:0,m:q(M[e[2]].name)+' and '+q(M[e[3]].name)+(e[1]===1?' must stay together (':' would rather stay together (')+q(P[p].name)+').'})}}
    }
    const e=e0+e1;
    if(e){c+=e*emptyW[p];if(R)R.push({h:1,m:q(P[p].name)+' is short: '+[e0&&e0+' '+PN[0],e1&&e1+' '+PN[1]].filter(Boolean).join(' + ')+(e>1?' seats':' seat')+' empty.'})}
    else if(s1-s0>1){
      const g=gRule[p],lo=nm<nf?nm:nf;let gv=0;
      if(g==='std')gv=lo>1?lo-1:1-lo;else if(g==='mix')gv=lo?0:1;else if(g==='m')gv=nf;else if(g==='f')gv=nm;
      if(gv){c+=gv*(genS?H:WG);if(R)R.push({h:genS?1:0,m:q(P[p].name)+': gender mix not met ('+nm+'M + '+nf+'F).'})}
    }
    if(bh&&baseDay[p]!==d)c+=WC*2;
    const wn=wantL[p];
    for(let w=0;w<wn.length;w++)if(!inPlace(p,wn[w])){c+=WL;if(R)R.push({h:0,m:q(M[wn[w]].name)+' would rather be at '+q(P[p].name)+'.'})}
    return c;
  }
  function dcost(d,R){
    const n=perDay[d];let c=WS*n*n;
    if(!n&&cap[d]>0)c+=WI;
    if(n>cap[d]){c+=(capS?H:WD)*(n-cap[d]);if(R)R.push({h:capS?1:0,m:DN[d]+' holds '+n+' places, over its max of '+cap[d]+'.'})}
    return c;
  }
  function mcost(m,R){
    const b=m*8;let c=0;
    for(let d=0;d<7;d++){
      const n=dc[b+d];if(!n)continue;
      if(n>1){c+=H*(n-1);if(R)R.push({h:1,m:q(M[m].name)+' has '+n+' places on '+DN[d]+'.'})}
      if(cons&&dc[b+d+1]){c+=cons===2?H:WK;if(R)R.push({h:cons===2?1:0,m:q(M[m].name)+' visits back-to-back ('+DN[d]+' → '+DN[d+1]+').'})}
    }
    const dv=cnt[m]-tgt[m];
    if(expl[m]){if(dv){c+=strictT?H*(dv<0?-dv:dv):WT*dv*dv;if(R)R.push({h:strictT?1:0,m:q(M[m].name)+' gets '+cnt[m]+' visit'+(cnt[m]===1?'':'s')+', target '+tgt[m]+'.'})}}
    else c+=WB*dv*dv;
    const ov=cnt[m]-lim[m];
    if(ov>0){c+=ov*(maxS?H:WG);if(R)R.push({h:maxS?1:0,m:q(M[m].name)+' gets '+cnt[m]+' visits, over the max of '+lim[m]+'.'})}
    return c;
  }
  function full(R){
    cnt.fill(0);dc.fill(0);perDay.fill(0);
    for(let p=0;p<nP;p++){const d=day[p];perDay[d]++;for(let s=sStart[p];s<sStart[p+1];s++){const m=team[s];if(m>=0){cnt[m]++;dc[m*8+d]++}}}
    let c=-WI*spare;
    if(R&&WI){const idle=act.filter(d=>!perDay[d]&&cap[d]>0);if(idle.length>spare)R.push({h:WI===H?1:0,m:'Left without a visit: '+idle.map(d=>DN[d]).join(', ')+'.'})}
    for(let p=0;p<nP;p++)c+=pc[p]=pcost(p,R);
    for(let i=0;i<act.length;i++)c+=dk[act[i]]=dcost(act[i],R);
    for(let m=0;m<nM;m++)c+=mc[m]=mcost(m,R);
    return c;
  }
  function init(ub){
    const ld=new Int8Array(7);
    for(let p=0;p<nP;p++)if(fixed[p]>=0){day[p]=fixed[p];ld[fixed[p]]++}
    for(let p=0;p<nP;p++)if(fixed[p]<0){
      let d=-1;
      if(ub&&baseDay[p]>=0&&isAct[baseDay[p]])d=baseDay[p];
      else{let bv=1e9;for(let i=0;i<act.length;i++){const x=act[i],v=ld[x]+(ld[x]>=cap[x]?10:0)+rnd()*.9;if(v<bv){bv=v;d=x}}}
      day[p]=d;ld[d]++;
    }
    team.set(pinTeam);
    if(ub)for(let p=0;p<nP;p++)for(let j=0;j<baseList[p].length;j++){
      const m=baseList[p][j];if(inPlace(p,m))continue;
      for(let s=sStart[p];s<sStart[p+1];s++)if(team[s]<0&&sPool[s]===M[m].pool){team[s]=m;break}
    }
    for(let s=0;s<nS;s++)if(team[s]<0){const pl=byPool[sPool[s]];if(!pl.length)continue;const m=pl[rnd()*pl.length|0];if(!inPlace(sPlace[s],m))team[s]=m}
  }
  const free=[];for(let s=0;s<nS;s++)if(!lock[s])free.push(s);
  const autoP=[];for(let p=0;p<nP;p++)if(fixed[p]<0)autoP.push(p);
  const nAct=act.length,canDay=autoP.length>0&&nAct>1,nF=free.length,nA=autoP.length;
  let tick=1,nLP=0,nLM=0,nLD=0,nU=0,cur=0,best=Infinity,lvl=0;
  const sP=new Int32Array(nP),sM=new Int32Array(nM),sD=new Int32Array(7),lP=new Int32Array(nP),lM=new Int32Array(nM),lD=new Int32Array(7);
  const vP=new Float64Array(nP),vM=new Float64Array(nM),vD=new Float64Array(7),uK=new Int32Array(16),uV=new Int32Array(16);
  const bestT=new Int16Array(nS),bestD=new Int8Array(nP);
  const tP=p=>{if(sP[p]!==tick){sP[p]=tick;lP[nLP++]=p}};
  const tM=m=>{if(sM[m]!==tick){sM[m]=tick;lM[nLM++]=m}};
  const tD=d=>{if(sD[d]!==tick){sD[d]=tick;lD[nLD++]=d}};
  function rp(s,nm){
    const om=team[s],p=sPlace[s],d=day[p];
    if(om>=0){cnt[om]--;dc[om*8+d]--;tM(om)}
    if(nm>=0){cnt[nm]++;dc[nm*8+d]++;tM(nm)}
    team[s]=nm;tP(p);
  }
  function rm(p,nd){
    const od=day[p];
    for(let s=sStart[p];s<sStart[p+1];s++){const m=team[s];if(m>=0){dc[m*8+od]--;dc[m*8+nd]++;tM(m)}}
    perDay[od]--;perDay[nd]++;tD(od);tD(nd);day[p]=nd;tP(p);
  }
  const put=(s,nm)=>{uK[nU]=s;uV[nU++]=team[s];rp(s,nm)};
  const mv=(p,nd)=>{uK[nU]=~p;uV[nU++]=day[p];rm(p,nd)};
  const end=()=>{tick++;nLP=nLM=nLD=nU=0};
  function delta(){
    let d=0;
    for(let i=0;i<nLP;i++)d+=(vP[i]=pcost(lP[i],null))-pc[lP[i]];
    for(let i=0;i<nLM;i++)d+=(vM[i]=mcost(lM[i],null))-mc[lM[i]];
    for(let i=0;i<nLD;i++)d+=(vD[i]=dcost(lD[i],null))-dk[lD[i]];
    return d;
  }
  function keep(){
    for(let i=0;i<nLP;i++)pc[lP[i]]=vP[i];
    for(let i=0;i<nLM;i++)mc[lM[i]]=vM[i];
    for(let i=0;i<nLD;i++)dk[lD[i]]=vD[i];
    end();
  }
  function undo(){
    while(nU){const k=uK[--nU];if(k>=0)rp(k,uV[nU]);else rm(~k,uV[nU])}
    end();
  }
  const mark=()=>{best=cur;bestT.set(team);bestD.set(day)};
  const pick=()=>{
    let s=free[rnd()*nF|0];
    if(rnd()<.5){const t=free[rnd()*nF|0],a=team[s],b=team[t];if(pc[sPlace[t]]+(b<0?0:mc[b])>pc[sPlace[s]]+(a<0?0:mc[a]))s=t}
    return s;
  };
  function anneal(N,T,dl){
    const al=Math.pow(.2/T,1/N);
    for(let i=0;i<N;i++,T*=al){
      if(!(i&4095)&&i&&Date.now()>dl)break;
      const x=rnd();
      if(canDay&&(x>.86||!nF)){
        const p=autoP[rnd()*nA|0],od=day[p];
        if(x>.94&&nA>1){const p2=autoP[rnd()*nA|0],d2=day[p2];if(d2===od)continue;mv(p,d2);mv(p2,od)}
        else{const nd=act[rnd()*nAct|0];if(nd===od)continue;mv(p,nd)}
      }else if(!nF)continue;
      else if(x<.46){
        const s=pick(),pl=byPool[sPool[s]],k=rnd()*(pl.length+1)|0,nm=k===pl.length?-1:pl[k];
        if(nm===team[s]||(nm>=0&&inPlace(sPlace[s],nm)))continue;
        put(s,nm);
      }else if(x<.8||!nW){
        const s=pick(),t=free[rnd()*nF|0];
        if(sPool[s]!==sPool[t]||sPlace[s]===sPlace[t])continue;
        const a=team[s],b=team[t];
        if(a===b||(a>=0&&inPlace(sPlace[t],a))||(b>=0&&inPlace(sPlace[s],b)))continue;
        put(s,b);put(t,a);
      }else{
        const w=withP[rnd()*nW|0],f=rnd()<.5,m=f?w[0]:w[1],o=f?w[1]:w[0],po=M[o].pool,st=rnd()*nF|0;let s=-1,s2=-1;
        for(let k=0;k<nF;k++){const u=free[(st+k)%nF];if(team[u]===m){s=u;break}}
        if(s<0)continue;
        const p=sPlace[s];
        for(let u=sStart[p];u<sStart[p+1];u++)if(team[u]===o)s2=u;
        if(s2<0){
          let c=-1,n=0;
          for(let u=sStart[p];u<sStart[p+1];u++)if(u!==s&&!lock[u]&&sPool[u]===po&&rnd()*++n<1)c=u;
          if(c<0)continue;
          put(c,o);
        }else{
          const p2=rnd()*nP|0;if(p2===p||lock[s2])continue;
          let t1=-1,t2=-1,n=0;
          for(let u=sStart[p2];u<sStart[p2+1];u++)if(!lock[u]&&sPool[u]===sPool[s]&&rnd()*++n<1)t1=u;
          n=0;
          for(let u=sStart[p2];u<sStart[p2+1];u++)if(u!==t1&&!lock[u]&&sPool[u]===po&&rnd()*++n<1)t2=u;
          if(t1<0||t2<0)continue;
          const a=team[t1],b=team[t2];
          put(s,a);put(s2,b);put(t1,m);put(t2,o);
          if(dupe(p)||dupe(p2)){undo();continue}
        }
      }
      const d=delta();
      if(d<=0||rnd()<Math.exp(-d/T)){keep();cur+=d;if(cur<best-1e-7)mark()}else undo();
    }
  }
  const gain=()=>{const d=delta();if(d<-1e-7){keep();cur+=d;return true}undo();return false};
  function polish(dl){
    for(let g=0,imp=true;imp&&g<6;g++){
      imp=false;
      for(let i=0;i<nF;i++){
        if(!(i&7)&&Date.now()>dl)return;
        const s=free[i],p=sPlace[s],pl=byPool[sPool[s]];
        for(let k=-1;k<pl.length;k++){
          const nm=k<0?-1:pl[k];
          if(nm===team[s]||(nm>=0&&inPlace(p,nm)))continue;
          put(s,nm);if(gain())imp=true;
        }
        for(let j=i+1;j<nF;j++){
          const t=free[j],p2=sPlace[t];
          if(sPool[s]!==sPool[t]||p2===p)continue;
          const a=team[s],b=team[t];
          if(a===b||(a>=0&&inPlace(p2,a))||(b>=0&&inPlace(p,b)))continue;
          put(s,b);put(t,a);if(gain())imp=true;
        }
      }
      if(canDay)for(let i=0;i<nA;i++){
        const p=autoP[i];
        for(let k=0;k<nAct;k++){if(act[k]===day[p])continue;mv(p,act[k]);if(gain())imp=true}
        for(let j=i+1;j<nA;j++){
          const p2=autoP[j],d1=day[p],d2=day[p2];
          if(d1===d2)continue;
          mv(p,d2);mv(p2,d1);if(gain())imp=true;
        }
      }
    }
  }
  const okSeat=(m,p,d)=>{const v=dist[m*nP+p];return!(off[m]>>d&1)&&forbid[m*nP+p]!==1&&!(prox===2&&proxDay[d]&&(v===2||(v&&hasNear[m])))&&!(favH[m]&&fav[m]>=0&&v!==fav[m])};
  const okMan=(m,d)=>{const b=m*8+d;return!dc[b]&&!(cons===2&&(dc[b+1]||(d&&dc[b-1])))&&!(maxS&&cnt[m]>=lim[m])&&!(strictT&&expl[m]&&cnt[m]>=tgt[m])};
  function repack(ps,dl,top){
    const L=[],D=ps.map(p=>day[p]),hole=cur>=900,K=ps.length>1?7:12;
    ps.forEach(p=>{for(let s=sStart[p];s<sStart[p+1];s++)if(!lock[s])L.push(s)});
    const T=L.map(s=>team[s]);
    L.forEach(s=>{if(team[s]>=0)rp(s,-1)});
    const C=byPool.map(a=>a.length<=K+2?a:a.map(m=>[cnt[m]-tgt[m]+rnd()*1.5-(T.includes(m)?5:0),m]).sort((x,y)=>x[0]-y[0]).slice(0,K).map(x=>x[1]));
    let bd=-1e-7,bT=null,bD=null,n=0,stop=false;
    const seat=(i,from)=>{
      if(stop)return;
      if(!(++n&127)&&(n>top||Date.now()>dl)){stop=true;return}
      if(i===L.length){const d=delta();if(d<bd){bd=d;bT=L.map(s=>team[s]);bD=ps.map(p=>day[p])}return}
      const s=L[i],p=sPlace[s],d=day[p],c=C[sPool[s]],nx=i+1<L.length&&sPlace[L[i+1]]===p&&sPool[L[i+1]]===sPool[s];
      for(let j=from;j<c.length;j++){
        const m=c[j];if(!okMan(m,d)||!okSeat(m,p,d))continue;
        rp(s,m);seat(i+1,nx?j+1:0);rp(s,-1);
      }
      if(hole)seat(i+1,nx?from:0);
    };
    const when=i=>{
      if(stop)return;
      if(i===ps.length){if(!hole&&capS&&ps.some(p=>perDay[day[p]]>cap[day[p]]))return;seat(0,0);return}
      const p=ps[i];
      if(fixed[p]>=0||!canDay){when(i+1);return}
      const st=rnd()*nAct|0;
      for(let k=0;k<nAct;k++){const nd=act[(st+k)%nAct];if(nd!==day[p])rm(p,nd);when(i+1)}
      if(day[p]!==D[i])rm(p,D[i]);
    };
    when(0);
    if(bT){
      ps.forEach((p,i)=>{if(day[p]!==bD[i])rm(p,bD[i])});
      L.forEach((s,i)=>{if(bT[i]>=0)rp(s,bT[i])});
      cur+=delta();keep();return true;
    }
    L.forEach((s,i)=>{if(T[i]>=0)rp(s,T[i])});end();return false;
  }
  function refine(dl,two){
    for(let imp=true;imp;){
      imp=false;
      for(let p=0;p<nP;p++){if(Date.now()>dl)return;if(repack([p],dl,30000))imp=true}
      if(!two||imp)continue;
      const pr=[];for(let p=0;p<nP;p++)for(let o=p+1;o<nP;o++)pr.push([p,o]);
      for(let i=pr.length-1;i>0;i--){const j=rnd()*(i+1)|0,t=pr[i];pr[i]=pr[j];pr[j]=t}
      for(const x of pr){if(Date.now()>dl)return;if(repack(x,dl,40000)){imp=true;break}}
    }
  }
  function floor(){
    const TH=450;let lb=-WI*spare;
    for(let p=0;p<nP;p++){
      let mn=Infinity;
      (fixed[p]>=0?[fixed[p]]:act).forEach(d=>{
        const one=m=>{
          const v=dist[m*nP+p],fb=forbid[m*nP+p],fv=fav[m];let c=(off[m]>>d&1?H:0)+(fb?fb===1?H:WL:0);
          c+=prox&&proxDay[d]&&(v===2||(v&&hasNear[m]))?prox===2?H:WP:(v-1)*WN;
          if(fv>=0)c+=Math.abs(v-fv)*(favH[m]?H:WF);
          return c+(stick&&baseHas[p]&&!baseIn[p*nM+m]?WC:0);
        };
        const n=[0,0];let c=stick&&baseHas[p]&&baseDay[p]!==d?WC*2:0;
        for(let s=sStart[p];s<sStart[p+1];s++)if(lock[s])c+=one(pinTeam[s]);else n[sPool[s]]++;
        for(let k=0;k<2;k++){
          const l=byPool[k].map(one).sort((a,b)=>a-b),e=emptyW[p]-TH;
          for(let j=0;j<n[k];j++)c+=j<l.length?Math.min(l[j],e):e;
        }
        if(c<mn)mn=c;
      });
      lb+=mn;
    }
    const f=(m,n)=>{const v=n-tgt[m];return(expl[m]?strictT?H*Math.abs(v):WT*v*v:WB*v*v)+Math.max(0,n-lim[m])*(maxS?H:WG)};
    for(let k=0;k<2;k++){
      const n=byPool[k].map(m=>{lb+=f(m,0);return 0});
      for(let j=0;j<seats[k];j++){
        let g=TH,w=-1;
        byPool[k].forEach((m,i)=>{const x=f(m,n[i]+1)-f(m,n[i]);if(x<g){g=x;w=i}});
        lb+=g;if(w>=0)n[w]++;
      }
    }
    const g=(d,n)=>WS*n*n+(!n&&cap[d]>0?WI:0)+Math.max(0,n-cap[d])*(capS?H:WD),ld=new Int16Array(7);
    for(let p=0;p<nP;p++)if(fixed[p]>=0)ld[fixed[p]]++;
    for(let j=0;j<nA;j++){let b=act[0],v=Infinity;act.forEach(d=>{const x=g(d,ld[d]+1)-g(d,ld[d]);if(x<v){v=x;b=d}});ld[b]++}
    act.forEach(d=>{lb+=g(d,ld[d])});
    return lb+1e-6;
  }
  function ruin(){
    const th=best>=H?H:40;
    for(let p=0;p<nP;p++){
      let hot=pc[p]>=th;
      for(let s=sStart[p];!hot&&s<sStart[p+1];s++)if(team[s]>=0&&mc[team[s]]>=th)hot=true;
      if(rnd()>(hot?.7:.12))continue;
      for(let s=sStart[p];s<sStart[p+1];s++)if(!lock[s])team[s]=-1;
      for(let s=sStart[p];s<sStart[p+1];s++)if(!lock[s]){const pl=byPool[sPool[s]];if(!pl.length)continue;const m=pl[rnd()*pl.length|0];if(!inPlace(p,m))team[s]=m}
      if(canDay&&fixed[p]<0&&rnd()<.4)day[p]=act[rnd()*nAct|0];
    }
  }
  function stage(runs,N,dl,two){
    for(let i=0;i<runs.length;i++){
      const k=runs[i];
      if(k>1){team.set(bestT);day.set(bestD);if(k===3){full(null);ruin()}}else init(k===0);
      cur=full(null);
      if(cur<best)mark();
      if(nF||canDay)anneal(N,[30,240,45,110][k],dl);
      if(Date.now()>dl)break;
    }
    team.set(bestT);day.set(bestD);cur=full(null);
    polish(dl);
    refine(Math.min(dl,Date.now()+(two?500:200)),two);
    mark();
  }
  function out(){
    team.set(bestT);day.set(bestD);
    const R=[],cost=full(R);
    let changes=0;
    if(B)for(let p=0;p<nP;p++)if(baseHas[p]){
      if(baseDay[p]!==day[p])changes++;
      for(let s=sStart[p];s<sStart[p+1];s++)if(team[s]>=0&&!baseIn[p*nM+team[s]])changes++;
    }
    const counts={},targets={};
    M.forEach((m,i)=>{counts[m.id]=cnt[i];targets[m.id]=Math.round(tgt[i]*10)/10});
    const issues=notes.concat(R).sort((a,b)=>b.h-a.h);
    return{
      places:P.map((p,i)=>{const t=[],pl=[];for(let s=sStart[i];s<sStart[i+1];s++){t.push(team[s]<0?null:M[team[s]].id);pl.push(sPool[s])}return{id:p.id,day:day[i],team:t,pools:pl}}),
      issues,hard:hc(issues),cost:Math.round(cost),changes,counts,targets,ms:Date.now()-t0,lvl,need,opt:best<=LB?1:0
    };
  }
  const Nq=Math.min(400000,Math.max(60000,2500*(nF+2*nA))),eff=(set.effort|0)||2,nh=hc(notes),LB=floor();
  stage(stick?[0,1]:[1,1],Nq,Infinity);
  let res=out(),stall=0,sent=Infinity;
  while(eff>1&&best>LB&&(nF||canDay)&&lvl<40){
    const bad=res.hard>nh,lim=cfg.budget||(bad?[0,6000,15000]:[0,1200,5000])[eff-1];
    if(stall>=(bad?3:2)+(eff===3?2:0)||Date.now()-t0>=lim)break;
    if(emit&&best<sent-1e-6){sent=best;res.part=1;emit(res)}
    lvl++;
    const b0=best;
    stage(lvl&1?[3,stick?0:1]:[3,2],Nq*(bad?3:1.5),t0+lim,true);
    stall=best<b0-1e-6?0:stall+1;
    res=out();
  }
  return res;
}
if(typeof document==='undefined'&&typeof self!=='undefined')self.onmessage=e=>self.postMessage(solvePlan(e.data,r=>self.postMessage(r)));
