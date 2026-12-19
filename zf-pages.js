/* ZenFantasy pages for the ROSTER / LEAGUE / SCOUTING menu.
   Loads after the main app; uses window.TL (model), window.HIST (history.json),
   ext.json (player notes) and zf-extra.json (ages, extra stats, NBA schedule, trade buzz). */
(function(){
'use strict';
const VIEWS=['waivers','tfind','standings','tstats','records','worder','rules','lhist','tx','sim','scout','trend','crystal'];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f1=v=>v==null||isNaN(v)?'–':(Math.round(v*10)/10).toFixed(1);
const f0=v=>v==null||isNaN(v)?'–':String(Math.round(v));
const sg=(v,d=0)=>v==null||isNaN(v)?'–':(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d);
const pct=v=>v==null?'–':v>=.995?'>99%':v<.005?'<1%':Math.round(v*100)+'%';
const ord=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');
const ls={get(k,d){try{const v=localStorage.getItem('zf_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('zf_'+k,JSON.stringify(v))}catch(e){}}};
const TL=()=>window.TL;

/* ---------- styles ---------- */
const css=`
.zc{background:var(--card);border-radius:14px;padding:12px 14px;margin:12px 0}
.zc>h3{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.zsub{margin:2px 0 8px;font-size:13px;color:var(--mute)}
.znote{font-size:12px;color:var(--mute);margin:8px 0;border-left:3px solid var(--line);padding-left:8px}
.zpend{font-size:13px;background:var(--card);border:1px dashed var(--mute);border-radius:12px;padding:10px 12px;margin:10px 0;color:var(--mute)}
.zpend b{display:block;color:var(--ink);margin-bottom:2px}
.zkp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
@media(max-width:520px){.zkp{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
.zkp div{background:var(--card);border-radius:12px;padding:10px;font-size:12px;color:var(--mute)}
.zkp b{display:block;font:700 22px/1.1 "Space Grotesk",sans-serif;color:var(--ink)}
.zkp .hl{background:var(--mint);color:#0b0b0b}.zkp .hl b{color:#0b0b0b}
.ztw{overflow:auto;border:1px solid var(--line);border-radius:12px;max-height:72vh}
.ztw table.st td:first-child{max-width:46vw}
.zstar{border:0;background:transparent;min-width:40px;min-height:40px;font-size:20px;color:var(--mute);line-height:1}
.zstar.on{color:#ffb020}
.zrow{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:14px}
.zrow:first-of-type{border-top:0}
.zrow .g{flex:1;min-width:0}.zrow .g b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.zrow .g small{display:block;color:var(--mute);font-size:12px}
.zrow .v{font:700 18px/1 "Space Grotesk",sans-serif;text-align:right;white-space:nowrap}
.zrow .v small{display:block;font:500 11px Inter,sans-serif;color:var(--mute);margin-top:2px}
.zgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media(max-width:760px){.zgrid{grid-template-columns:minmax(0,1fr)}}
.zgg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin:10px 0 4px}
.zg{text-align:center;font-size:12px;color:var(--mute)}
.zg svg{width:100%;max-width:190px;display:block;margin:0 auto}
.zg b{display:block;font:700 15px/1.2 "Space Grotesk",sans-serif;color:var(--ink)}
.zg .w{font-weight:700}
.zpk{border:1px solid var(--line);border-radius:14px;padding:12px;margin:10px 0;background:var(--bg)}
.zpk .side{background:transparent;padding:0}
.zpk .lines{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;font-size:13px}
.zpk .lines b{display:block;font-size:11px;color:var(--mute);text-transform:uppercase;letter-spacing:.05em;margin-bottom:2px}
.zacc{display:flex;align-items:baseline;gap:8px;margin-top:10px}
.zacc b{font:800 26px/1 "Space Grotesk",sans-serif}
.zbar{height:8px;border-radius:4px;background:var(--line);overflow:hidden;flex:1}
.zbar i{display:block;height:100%;background:var(--mintInk)}
.zhist{display:flex;align-items:flex-end;gap:3px;height:120px;margin:10px 0 4px}
.zhist div{flex:1;background:var(--mintInk);border-radius:3px 3px 0 0;position:relative;min-height:1px}
.zhist div.me{background:var(--mint)}
.zhist div.cut{background:var(--line)}
.zhx{display:flex;gap:3px;font-size:10px;color:var(--mute)}.zhx span{flex:1;text-align:center}
.zseed{display:grid;grid-template-columns:46px minmax(0,1fr) 46px;gap:8px;align-items:center;font-size:13px;margin:4px 0}
.zseed .zbar{height:10px}
.ztag{display:inline-block;font-size:11px;font-weight:800;border-radius:6px;padding:2px 7px;margin-right:4px;vertical-align:1px;border:1px solid var(--line)}
.ztag.g{background:var(--good);color:var(--bg);border-color:var(--good)}.ztag.b{background:var(--bad);color:var(--bg);border-color:var(--bad)}.ztag.y{background:var(--warn);color:var(--bg);border-color:var(--warn)}
.zrep{border:1px solid var(--line);border-radius:14px;padding:12px;margin:12px 0}
.zrep .rrow{border-bottom:0;padding-top:0}
.zrep dl{display:grid;grid-template-columns:96px minmax(0,1fr);gap:6px 10px;margin:8px 0 0;font-size:13px}
.zrep dt{color:var(--mute);font-weight:600}.zrep dd{margin:0}
.zcrit{display:grid;grid-template-columns:minmax(0,1fr) 64px 84px 40px;gap:6px;align-items:center;margin:6px 0}
.zcrit select,.zcrit input{min-height:38px;font-size:15px;width:100%;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:0 8px}
.zwk{border:1px solid var(--line);border-radius:12px;margin:8px 0;overflow:hidden}
.zwk summary{padding:10px 12px;font-weight:700;cursor:pointer;list-style:none;display:flex;justify-content:space-between}
.zwk summary::-webkit-details-marker{display:none}
.zmu{display:grid;grid-template-columns:minmax(0,1fr) 64px 64px minmax(0,1fr);gap:6px;padding:7px 12px;border-top:1px solid var(--line);font-size:13px;align-items:center}
.zmu .r{text-align:right}.zmu .n{font-family:"Space Grotesk";font-weight:700;text-align:center}.zmu .w{font-weight:700}
.zdraft{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.zdraft div{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:6px 8px;font-size:12px}
.zdraft div.me{border-color:var(--mintInk)}
.zdraft b{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ztx{padding:9px 0;border-top:1px solid var(--line);font-size:14px}
.ztx small{color:var(--mute);display:block;font-size:12px}
.ztx .a{color:var(--good);font-weight:700}.ztx .d{color:var(--bad);font-weight:700}.ztx .t{color:var(--warn);font-weight:700}
.zrec{display:grid;gap:0}
.zrec .zrow b{white-space:normal}
#menuPanel{max-height:calc(100dvh - 96px - env(safe-area-inset-top));overflow-y:auto;overscroll-behavior:contain}
#menuPanel .msec{min-height:50px}
#menuPanel .msec b{letter-spacing:.14em;font-size:13px}
#menuPanel .msec small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#menuPanel .msec svg{opacity:.7;transition:transform .2s}
#menuPanel .msec.open svg{transform:rotate(180deg)}
#menuPanel .mgrp{padding:0 0 6px 10px;border-left:1px solid #2a2a2a;margin-left:19px}
#menuPanel .mgrp[hidden]{display:none}
#menuPanel .mgrp button{min-height:50px}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- sections ---------- */
const mainEl=document.querySelector('main.wrap');
VIEWS.forEach(v=>{if(!document.getElementById('v-'+v)){const s=document.createElement('section');s.className='view';s.id='v-'+v;mainEl&&mainEl.appendChild(s)}});

/* ---------- extra data ---------- */
let EXT=null,X=null,enriched=false;
const j=u=>fetch(u,{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
const ready=Promise.all([j('ext.json').then(v=>EXT=v),j('zf-extra.json').then(v=>X=v),window.HISTP||Promise.resolve(null)]);

const norm=n=>String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/-/g,' ').replace(/[^a-z ]/g,'').split(/\s+/).filter(w=>w&&!['jr','sr','ii','iii','iv'].includes(w)).join(' ');
let BIO=null,BIOI=null;
function bioOf(name){if(!X||!X.bio)return null;if(!BIO){BIO=X.bio;BIOI={};for(const k in BIO){const w=k.split(' ');BIOI[w[0][0]+' '+w.slice(1).join(' ')]=k}}
 const k=norm(name);if(BIO[k])return BIO[k];if(BIOI[k])return BIO[BIOI[k]];const w=k.split(' ');const k2=w[0][0]+' '+w.slice(1).join(' ');return BIOI[k2]?BIO[BIOI[k2]]:null}

/* ---------- schedule ---------- */
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const TODAY=(()=>{const d=new Date();d.setHours(0,0,0,0);return d})();
const SEASON_END=new Date(2027,3,12);
const WK8=new Date(2026,11,14);
function wkRange(w){let s,e;if(w<=16){s=addD(WK8,7*(w-8));e=addD(s,7)}else if(w===17){s=new Date(2027,1,15);e=new Date(2027,2,1)}else{s=addD(new Date(2027,2,1),7*(w-18));e=addD(s,7)}return{s,e}}
const fmtD=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
function gamesIn(tm,s,e){const L=X&&X.sched&&X.sched[tm];if(!L)return null;if(s<TODAY)s=TODAY;if(e<=s)return 0;const a=iso(s),b=iso(e);let n=L.filter(x=>x>=a&&x<b).length;
 if(X.schedPartial&&X.schedPartial.includes(tm)){const ka=new Date(2027,0,15),kb=new Date(2027,2,12);const days=(e-s)/864e5;const ov=Math.max(0,(Math.min(e,kb)-Math.max(s,ka))/864e5);n+=Math.round(.5*(days-ov))}return n}
function b2bIn(tm,s,e){const L=X&&X.sched&&X.sched[tm];if(!L)return null;const a=iso(s<TODAY?TODAY:s),b=iso(e);const d=L.filter(x=>x>=a&&x<b);let n=0;for(let i=1;i<d.length;i++)if((new Date(d[i])-new Date(d[i-1]))/864e5===1)n++;return n}
const partial=tm=>!!(X&&X.schedPartial&&X.schedPartial.includes(tm));
const curWeek=()=>TL().CURW;

/* ---------- long-term value ---------- */
const ageMult=a=>a==null?1:a<=21?1.4:a<=23?1.3:a<=25?1.18:a<=27?1.05:a<=29?.92:a<=31?.75:a<=33?.55:a<=35?.38:.25;
function LTV(p){let base=p.eos||p.fp||0;if(p.ls)base=.75*base+.25*p.ls;return Math.pow(Math.max(0,base-15),1.3)*ageMult(p.age)/4}
const pickLT=r=>{const T=TL();return(T.PICKV[r]||0)/180*16};

function enrich(){const T=TL();if(!T||enriched)return;enriched=true;
 const wk=curWeek();const cw=wkRange(wk),nw=wkRange(wk+1);
 T.all.forEach(p=>{const b=bioOf(p.n);if(b){[p.age,p.gs,p.tpm,p.tpa,p.ftm,p.fta,p.orb,p.drb]=b}
  p.ftp=p.fta?p.ftm/p.fta:null;p.tpp=p.tpa?p.tpm/p.tpa:null;
  const x=EXT&&EXT.p&&EXT.p[p.id];if(x){p.ls=x.ls||null;p.l7=x.l7&&x.l7[0]?x.l7[1]:null;p.mpg7=x.l7&&x.l7[0]?x.l7[2]:null;p.l31=x.l31&&x.l31[0]?x.l31[1]:null;p.an=x.a||'';p.ad=x.ad||null;p.ytr=x.tr||0;if(x.gs!=null&&p.gs==null)p.gs=x.gs}
  p.ts=p.fga&&p.fta!=null?p.pts/(2*(p.fga+.44*p.fta)):null;p.stk=p.st+p.blk;p.usg=p.mpg?(p.fga+.44*(p.fta||0)+p.to)/p.mpg*36:null;p.tot=p.fp*p.gp;
  p.g7=gamesIn(p.tm,TODAY,addD(TODAY,7));p.g14=gamesIn(p.tm,TODAY,addD(TODAY,14));p.g30=gamesIn(p.tm,TODAY,addD(TODAY,30));
  p.gwk=gamesIn(p.tm,TODAY,cw.e);p.gnx=gamesIn(p.tm,nw.s,nw.e);p.gros=gamesIn(p.tm,TODAY,SEASON_END);p.b2b=b2bIn(p.tm,TODAY,addD(TODAY,14));p.ltv=LTV(p)});
 if(window.PF&&!PF._zp){const o=PF.apply;PF.apply=(L,k,opt)=>o(k==='stats'?finderFilter(L):L,k,opt);PF._zp=1}
 const sv=$('#v-stats');if(sv&&sv.classList.contains('on'))T.rr.stats();}

/* ---------- watch list ---------- */
const W={list(){return ls.get('watch',[])},has(id){return this.list().some(x=>x.id===id)},
 toggle(id){const T=TL();let L=this.list();if(this.has(id))L=L.filter(x=>x.id!==id);else{const p=T.byId[id];L.push({id,t:Date.now(),d:T.D.updated,fp:p.fp,mpg:p.mpg,fp14:p.fp14,ros:p.ros,ppg:p.ppg,own:p.own})}ls.set('watch',L);
  document.querySelectorAll(`[data-watch="${id}"]`).forEach(b=>{b.classList.toggle('on',this.has(id));if(b.classList.contains('zwbtn'))b.textContent=this.has(id)?'★ Watching':'☆ Watch'});return this.has(id)}};
const star=id=>`<button class="zstar${W.has(id)?' on':''}" data-watch="${id}" aria-label="Add to scouting list" title="Scouting list">★</button>`;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-watch]');if(!b||!window.TL)return;e.preventDefault();e.stopPropagation();const on=W.toggle(+b.dataset.watch);const t=$('#toast');if(t){t.textContent=on?'Added to scouting list':'Removed from scouting list';t.classList.add('on');clearTimeout(W.h);W.h=setTimeout(()=>t.classList.remove('on'),1500)}
 if($('#v-scout')&&$('#v-scout').classList.contains('on'))R.scout()},true);
/* add a Watch button to the trading card */
(function(){const act=document.getElementById('pcAct');if(!act)return;new MutationObserver(()=>{if(act.querySelector('.zwbtn')||!window.TL)return;const img=document.querySelector('#pcOv .pcCard img');const m=img&&img.src.match(/(\d+)\.webp/);if(!m)return;const id=+m[1];if(!TL().byId[id])return;
 const b=document.createElement('button');b.className='zwbtn'+(W.has(id)?' on':'');b.dataset.watch=id;b.type='button';b.textContent=W.has(id)?'★ Watching':'☆ Watch';act.appendChild(b)}).observe(act,{childList:true})})();

/* ---------- small builders ---------- */
const head=(h,sub)=>`<h2>${h}</h2>${sub?`<div class="mute small">${sub}</div>`:''}`;
const zc=(t,sub,body,right='')=>`<div class="zc"><h3><span>${t}</span>${right}</h3>${sub?`<p class="zsub">${sub}</p>`:''}${body}</div>`;
const pend=t=>`<div class="zpend"><b>Fills in once Yahoo sign-in is live</b>${t}</div>`;
const note=t=>`<div class="znote">${t}</div>`;
const tname=t=>{const T=TL();return T.TEAMS[t]?T.TEAMS[t].n:'Team '+t};
const tshort=t=>{const T=TL();return T.TEAMS[t]?T.TEAMS[t].s:'Team '+t};
const ownLbl=p=>p.own>0?esc(tshort(p.own)):p.own<0?'Waivers':'FA';
const pname=id=>{const p=TL().byId[id];return p?`<span class="pn" data-id="${id}">${esc(p.n)}</span>`:`<span class="mute">player #${id} (not in the current player pool)</span>`};
const gtxt=n=>n==null?'–':(n+'');
const gauge=(v,id)=>{v=Math.max(-1,Math.min(1,v||0));const a=Math.PI*(1-(v+1)/2),cx=100,cy=100,L=66;const tx=cx+L*Math.cos(a),ty=cy-L*Math.sin(a),px=Math.sin(a)*7,py=Math.cos(a)*7;
 return `<svg viewBox="0 0 200 116" role="img" aria-label="${v>=0?'Win':'Loss'} meter"><defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#e8262a"/><stop offset=".28" stop-color="#f7861e"/><stop offset=".5" stop-color="#f9e51b"/><stop offset=".72" stop-color="#9acd32"/><stop offset="1" stop-color="#11954a"/></linearGradient></defs>
 <path d="M18 100 A82 82 0 0 1 182 100" fill="none" stroke="url(#${id})" stroke-width="28"/>
 <polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${(cx+px).toFixed(1)},${(cy+py).toFixed(1)} ${(cx-px).toFixed(1)},${(cy-py).toFixed(1)}" fill="#3a3a3a" stroke="#f4f4f4" stroke-width="1"/><circle cx="100" cy="100" r="10" fill="#3a3a3a" stroke="#f4f4f4" stroke-width="1"/><circle cx="100" cy="100" r="4" fill="#fff"/></svg>`};
let GID=0;
const RR=(p,o)=>window.RROW(p,o);
const avail=p=>p.inj==='O'?0:p.inj?.8:1;

/* ---------- league math from weekly results ---------- */
function leagueStats(){const T=TL();const ids=Object.keys(T.TEAMS).map(Number);const S={};ids.forEach(t=>S[t]={t,pf:0,pa:0,w:0,l:0,sc:[],res:[],apw:0,apl:0,hi:0,lo:1e9,tops:0,bots:0});
 T.WEEKS.forEach((wk,wi)=>{const all=[];wk.forEach(([a,as,b,bs])=>{all.push([a,as],[b,bs]);[[a,as,b,bs],[b,bs,a,as]].forEach(([x,xs,y,ys])=>{const s=S[x];if(!s)return;s.pf+=xs;s.pa+=ys;s.sc.push(xs);s.res.push(xs>ys?'W':xs<ys?'L':'T');s.hi=Math.max(s.hi,xs);s.lo=Math.min(s.lo,xs)})});
  all.forEach(([x,xs])=>{all.forEach(([y,ys])=>{if(x!==y){if(xs>ys)S[x].apw++;else if(xs<ys)S[x].apl++}})});
  const srt=all.slice().sort((a,b)=>b[1]-a[1]);if(srt.length){S[srt[0][0]].tops++;S[srt[srt.length-1][0]].bots++}});
 ids.forEach(t=>{const s=S[t];const n=s.sc.length||1;s.avg=s.pf/n;s.paavg=s.pa/n;const m=s.avg;s.sd=Math.sqrt(s.sc.reduce((a,v)=>a+(v-m)**2,0)/n);s.app=s.apw/Math.max(1,s.apw+s.apl);s.ew=s.app*s.sc.length;s.aw=s.res.filter(r=>r==='W').length;s.luck=s.aw-s.ew;
  let k=s.res.length-1,c=s.res[k];let len=0;while(k>=0&&s.res[k]===c){len++;k--}s.streak=c?c+len:'–';s.l3=s.res.slice(-3).join('')});
 return S}
const standOrder=()=>{const T=TL();return Object.keys(T.TEAMS).map(Number).sort((a,b)=>(T.TEAMS[b].w-T.TEAMS[a].w)||(T.TEAMS[b].pf-T.TEAMS[a].pf))};

/* ---------- full season simulation ---------- */
function simFull(ms,N,seed=7){const T=TL();const D=T.D;const ids=Object.keys(T.TEAMS).map(Number);const PO=Math.min(D.po||6,ids.length);const REGW=D.regWeeks||19;
 let s0=seed;const r=()=>{s0|=0;s0=s0+0x6D2B79F5|0;let t=Math.imul(s0^s0>>>15,1|s0);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const g=()=>{let u=0,v=0;while(!u)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
 const base={},bp={};ids.forEach(t=>{base[t]=T.TEAMS[t].w;bp[t]=T.TEAMS[t].pf});if(T.CURW<=REGW)(T.WK7||[]).forEach(([a,as,b,bs])=>{base[as>=bs?a:b]++;bp[a]+=as;bp[b]+=bs});
 const out={};ids.forEach(t=>out[t]={hist:new Array(REGW+2).fill(0),seed:new Array(ids.length+1).fill(0),made:0,semi:0,fin:0,champ:0,pts:0});
 for(let s=0;s<N;s++){const w={...base},pts={...bp},off={};ids.forEach(t=>off[t]=g()*(T.TSD||70));
  for(let k=0;k<T.REG_LEFT;k++){let pairs;if(k===0&&T.WK8)pairs=T.WK8;else{const o=ids.slice();for(let i=o.length-1;i>0;i--){const jj=Math.floor(r()*(i+1));[o[i],o[jj]]=[o[jj],o[i]]}pairs=[];for(let i=0;i+1<o.length;i+=2)pairs.push([o[i],o[i+1]])}
   for(const[a,b]of pairs){const sa=ms[a]+off[a]+g()*T.SD,sb=ms[b]+off[b]+g()*T.SD;pts[a]+=sa;pts[b]+=sb;w[sa>sb?a:b]++}}
  const order=ids.slice().sort((a,b)=>w[b]-w[a]||pts[b]-pts[a]);order.forEach((t,i)=>{out[t].seed[i+1]++;out[t].hist[Math.min(REGW+1,w[t])]++;out[t].pts+=pts[t]});
  const sd=order.slice(0,PO);sd.forEach(t=>out[t].made++);const gm=(a,b)=>(ms[a]+off[a]+g()*T.SD)>(ms[b]+off[b]+g()*T.SD)?a:b;
  if(PO===6){const q1=gm(sd[2],sd[5]),q2=gm(sd[3],sd[4]);const lf=[q1,q2].sort((a,b)=>sd.indexOf(a)-sd.indexOf(b));[sd[0],sd[1],q1,q2].forEach(t=>out[t].semi++);const s1=gm(sd[0],lf[1]),s2=gm(sd[1],lf[0]);out[s1].fin++;out[s2].fin++;out[gm(s1,s2)].champ++}
  else{let rd=sd.slice();while(rd.length>4){const nx=[];for(let i=0;i<rd.length/2;i++)nx.push(gm(rd[i],rd[rd.length-1-i]));rd=nx}if(rd.length===4){rd.forEach(t=>out[t].semi++);rd=[gm(rd[0],rd[3]),gm(rd[1],rd[2])]}if(rd.length===2){rd.forEach(t=>out[t].fin++);out[gm(rd[0],rd[1])].champ++}else if(rd.length===1)out[rd[0]].champ++}}
 ids.forEach(t=>{const o=out[t];['made','semi','fin','champ','pts'].forEach(k=>o[k]/=N);o.hist=o.hist.map(v=>v/N);o.seed=o.seed.map(v=>v/N);o.ew=o.hist.reduce((a,v,i)=>a+v*i,0)});return out}
const oddsFor=(ms,t,N=2500)=>simFull(ms,N)[t];

/* ---------- lineup helpers ---------- */
function weakest(t){return TL().all.filter(p=>p.own===t&&p.inj!=='O').sort((a,b)=>a.v-b.v)[0]}
function addGain(p,t){const T=TL();const w=weakest(t);const r=T.roster(t).filter(i=>!w||i!==w.id).concat(p.id);return T.teamWeek(r)*T.K-T.PROJ[t]}
function teamGames(t,s,e){const T=TL();return T.all.filter(p=>p.own===t).sort((a,b)=>b.week-a.week).slice(0,10).reduce((a,p)=>a+(gamesIn(p.tm,s,e)||0)*avail(p),0)}

/* ================= ROSTER: Waiver Wire ================= */
const R={};
R.waivers=function(){const T=TL(),MY=T.MY,el=$('#v-waivers');const S=ls.get('ww',{who:'all',sort:'score'});
 let L=T.all.filter(p=>p.own<=0&&(S.who==='all'||(S.who==='fa'&&p.own===0)||(S.who==='wv'&&p.own<0)));
 if(window.PF)L=PF.apply(L,'waivers',{nosort:1});
 const wst=weakest(MY);const nw=curWeek()+1;
 let I=L.map(p=>({p,s:.45*(p.gp14>=2?p.fp14:p.fp)+.35*p.ppg+.2*p.fp+.5*Math.max(0,p.gp14>=2?p.mpg14-p.mpg:0),g:addGain(p,MY)}));
 const key={score:x=>x.s,gain:x=>x.g,g7:x=>(x.p.g7||0)*x.p.v*avail(x.p),fp14:x=>x.p.gp14?x.p.fp14:0}[S.sort]||(x=>x.s);
 I=window.PF&&PF.sorted('waivers')?PF.sortItems(I,'waivers'):I.sort((a,b)=>key(b)-key(a));
 const best=I.slice().sort((a,b)=>b.g-a.g)[0];
 const bdg=p=>{const b=[];if(p.gp14>=2&&p.trend>=4)b.push(`<span class="bd hot">Hot L14 ${sg(p.trend,1)}</span>`);if(p.gp14>=2&&p.mpg14-p.mpg>=3)b.push(`<span class="bd up">Minutes ${sg(p.mpg14-p.mpg,1)}</span>`);if(p.ppg-p.fp>=2)b.push('<span class="bd up">Proj > season</span>');if(p.g7>=4)b.push(`<span class="bd up">${p.g7} games next 7 days</span>`);if(p.ros<40)b.push('<span class="bd">Low owned</span>');return b.join('')};
 el.innerHTML=head('Waiver wire','Every free agent and player on waivers, ranked for your team. Score blends last-14 form, minutes trend and rest-of-season projection; "lineup gain" is what he adds to your weekly projection if he replaces your weakest healthy player.')+
 `<div class="zkp"><div class="hl"><b>${best?esc(best.p.n):'–'}</b>Best pickup for you${best?` · ${sg(best.g,1)} pts/wk`:''}</div><div><b>${wst?esc(wst.n):'–'}</b>Your weakest healthy player${wst?` · ${f1(wst.v)} value`:''}</div><div><b>${L.length}</b>Available players shown</div></div>
 <div class="bar"><div class="seg" data-zs="who">${[['all','All'],['fa','Free agents'],['wv','Waivers']].map(([v,l])=>`<button data-v="${v}" class="${S.who===v?'on':''}">${l}</button>`).join('')}</div>
 <div class="seg" data-zs="sort">${[['score','Radar score'],['gain','Lineup gain'],['g7','Next 7 days'],['fp14','Last 14']].map(([v,l])=>`<button data-v="${v}" class="${S.sort===v?'on':''}">${l}</button>`).join('')}</div></div>
 <div class="pfhost" data-host="waivers"></div>
 <div class="zc">${I.slice(0,60).map(({p,s,g})=>RR(p,{l3:`<b>${f1(s)}</b> score · lineup ${g>0?`<b class="good">${sg(g,1)}</b>`:sg(g,1)} pts/wk · ${gtxt(p.g7)} games next 7d · ${p.ros}% rostered`,end:star(p.id),foot:`<div class="badges">${bdg(p)}</div>L14 ${p.gp14?f1(p.fp14):'–'} · season ${f1(p.fp)} · proj ${p.ppg?f1(p.ppg):'–'} FP/G · ${p.own<0?'on waivers':'free agent'}${p.age?` · age ${p.age}`:''}`})).join('')||'<div class="mute small">Nobody matches these filters.</div>'}</div>
 ${note(`Games count from the official NBA schedule${X?'':' (loading)'}. Week ${nw} runs ${fmtD(wkRange(nw).s)} to ${fmtD(addD(wkRange(nw).e,-1))} (week dates estimated: Monday to Sunday). Waiver vs free agent status is as of the last data refresh (${esc(T.D.updated)}). Tap a name for the player card, ★ adds him to your scouting list.`)}`;
 window.PF&&PF.mountAll()};

/* ================= ROSTER: Trade Finder ================= */
function tfEval(tr){const T=TL();const e=T.evalTrade(tr);const st=e.dA*T.SEASON_WKS;
 const lt=tr.gb.reduce((a,i)=>a+T.byId[i].ltv,0)-tr.ga.reduce((a,i)=>a+T.byId[i].ltv,0)+tr.pb.reduce((a,r)=>a+pickLT(r),0)-tr.pa.reduce((a,r)=>a+pickLT(r),0);
 return{tr,e,st,lt,ws:Math.tanh(st/180),wl:Math.tanh(lt/14)}}
function tfPackages(S){const T=TL(),MY=T.MY;const mode=(T.trade&&T.trade().mode)||'keeper';
 const mine=T.roster(MY).filter(i=>!S.lock.includes(i)).sort((x,y)=>T.byId[y].week-T.byId[x].week);const top=mine.slice(0,12),top3=mine.slice(0,8);
 const mp=S.picks?T.ownedPicks(MY).filter(r=>T.pickRd(r)<=8):[];const mk=(ga,pa)=>({a:MY,b:S.b,ga,gb:S.gb.slice(),pa,pb:S.pb.slice(),mode});
 const C=[];top.forEach(i=>C.push(mk([i],[])));if(S.max>=2)for(let i=0;i<top.length;i++)for(let k=i+1;k<top.length;k++)C.push(mk([top[i],top[k]],[]));
 if(S.max>=3)for(let i=0;i<top3.length;i++)for(let k=i+1;k<top3.length;k++)for(let m=k+1;m<top3.length;m++)C.push(mk([top3[i],top3[k],top3[m]],[]));
 mp.forEach(r=>{C.push(mk([],[r]));top.slice(0,10).forEach(i=>C.push(mk([i],[r])))});
 for(let i=0;i<mp.length;i++)for(let k=i+1;k<mp.length;k++)C.push(mk([],[mp[i],mp[k]]));
 const R0=C.map(tfEval).filter(x=>x.e.prob>=.08);
 const sc={best:x=>.55*x.ws+.45*x.wl+.7*x.e.prob,likely:x=>x.e.prob+.05*(x.ws+x.wl),now:x=>x.ws+.15*x.e.prob,future:x=>x.wl+.15*x.e.prob}[S.sort]||(x=>x.e.prob);
 R0.sort((a,b)=>sc(b)-sc(a));const out=[],seen=new Set();for(const x of R0){const k=(x.tr.ga.slice().sort().join('-'))+'|'+x.tr.pa.join('-');const main=x.tr.ga.length?x.tr.ga.slice().sort((u,v)=>T.byId[v].v-T.byId[u].v)[0]:'k'+x.tr.pa[0];if(seen.has(k)||seen.has('m'+main+S.sort))continue;seen.add(k);if(out.filter(o=>(o.tr.ga.length?o.tr.ga.slice().sort((u,v)=>T.byId[v].v-T.byId[u].v)[0]:'k'+o.tr.pa[0])===main).length>=2)continue;out.push(x);if(out.length>=6)break}
 return out}
R.tfind=function(){const T=TL(),MY=T.MY,el=$('#v-tfind');const others=Object.keys(T.TEAMS).map(Number).filter(t=>t!==MY);
 const S=ls.get('tf',{b:others[0],gb:[],pb:[],max:2,picks:true,lock:[],sort:'best',lockOpen:false});if(!others.includes(S.b))S.b=others[0];
 S.gb=S.gb.filter(i=>T.byId[i]&&T.byId[i].own===S.b);const theirPicks=T.ownedPicks(S.b);S.pb=S.pb.filter(r=>theirPicks.includes(r));S.lock=S.lock.filter(i=>T.byId[i]&&T.byId[i].own===MY);ls.set('tf',S);
 const ros=T.all.filter(p=>p.own===S.b).sort((a,b)=>b.week-a.week);const myR=T.all.filter(p=>p.own===MY).sort((a,b)=>b.week-a.week);
 const want=S.gb.length||S.pb.length;let res='';
 if(want){const P=tfPackages(S);const tag=`tf${++GID}`;
  res=P.length?P.map((x,i)=>{const e=x.e;const o0=T.ODDS[MY];const o1=i<4?oddsFor(e.ms1,MY,1500).made:null;
   const send=[...x.tr.ga.map(id=>pname(id)),...x.tr.pa.map(r=>esc(T.pickName(r,MY)))].join(', ');const get=[...x.tr.gb.map(id=>pname(id)),...x.tr.pb.map(r=>esc(T.pickName(r,S.b)))].join(', ');
   const ages=[...x.tr.gb,...x.tr.ga].map(id=>T.byId[id]).filter(p=>p.age).map(p=>`${esc(window.RH.ab(p.n))} ${p.age}`).join(', ');
   return `<div class="zpk"><div class="lines"><div><b>You send</b>${send}</div><div><b>You get</b>${get}</div></div>
   <div class="zacc"><b>${Math.round(e.prob*100)}%</b><span class="mute small">chance ${esc(T.TEAMS[S.b].s)} accept · ${esc(T.mLabel(e.prob))}</span></div><div class="zbar" style="margin-top:6px"><i style="width:${Math.round(e.prob*100)}%"></i></div>
   <div class="zgg"><div class="zg">${gauge(x.ws,tag+'s'+i)}<b class="${x.st>=0?'good':'bad'}">${x.st>=0?'You win':'You lose'} short term</b>${sg(x.st,0)} proj pts this season${o1!=null?` · playoff odds ${Math.round(o0*100)}→${Math.round(o1*100)}%`:''}</div>
   <div class="zg">${gauge(x.wl,tag+'l'+i)}<b class="${x.lt>=0?'good':'bad'}">${x.lt>=0?'You win':'You lose'} long term</b>${sg(x.lt,1)} keeper value${ages?` · ages ${ages}`:''}</div></div>
   <div class="bar" style="margin:6px 0 0"><button class="mini" data-tfload="${i}">Open in Trade Proposal</button><span class="mute small">Grade ${T.grade(e.netA)} · ${sg(e.dA,1)} pts/wk</span></div></div>`}).join(''):'<div class="mute small" style="padding:8px 0">No package gets to even an 8% chance with these settings. Try allowing more players or your picks, or unlocking players.</div>';
  R.tfind._last=P}
 el.innerHTML=head('Trade finder','Pick the players and picks you want from one team. ZenFantasy builds packages from your roster, with the chance they accept and two meters: short term (this season\'s points and playoff odds) and long term (keeper value, using age and draft picks).')+
 `<div class="zc"><div class="pf-lbl">Team to trade with</div><select id="tfTeam" style="width:100%">${others.map(t=>`<option value="${t}" ${t===S.b?'selected':''}>${esc(T.TEAMS[t].n)} (${T.TEAMS[t].w}-${T.TEAMS[t].l})</option>`).join('')}</select>
 <div class="pf-lbl" style="margin-top:12px">What you want (tap to pick)</div><div class="roster on" style="display:block;max-height:340px">${ros.map(p=>`<button class="${S.gb.includes(p.id)?'sel':''}" data-tfp="${p.id}">${RR(p,{nopn:1,l3:`value <b>${f1(p.v)}</b> · proj <b>${p.ppg?f1(p.ppg):'–'}</b>${p.age?` · age ${p.age}`:''}`})}</button>`).join('')}</div>
 <div class="pf-lbl" style="margin-top:10px">Their draft picks</div><div class="picksel on">${theirPicks.map(v=>{const o=T.pickOrig(v,S.b);return `<button data-tfk="${v}" style="${S.pb.includes(v)?'background:var(--mint);color:#0b0b0b':''}">R${T.pickRd(v)}${o!==S.b&&T.TEAMS[o]?`<small style="display:block;font-size:9px;opacity:.7">${esc(T.TEAMS[o].s)}</small>`:''}</button>`}).join('')||'<span class="mute small">None</span>'}</div>
 <div class="bar" style="margin-top:12px"><span class="small mute">You give up to</span><div class="seg" data-tfs="max">${[1,2,3].map(n=>`<button data-v="${n}" class="${S.max===n?'on':''}">${n} player${n>1?'s':''}</button>`).join('')}</div>
 <button class="chip${S.picks?' on':''}" data-tft="picks">Offer my picks</button><button class="chip${S.lockOpen?' on':''}" data-tft="lockOpen">Untouchables${S.lock.length?` (${S.lock.length})`:''}</button></div>
 ${S.lockOpen?`<div class="bar">${myR.map(p=>`<button class="chip${S.lock.includes(p.id)?' on':''}" data-tfl="${p.id}">${esc(window.RH.ab(p.n))}</button>`).join('')}</div>`:''}
 </div>
 ${want?`<div class="bar"><span class="small mute">Sort</span><div class="seg" data-tfs="sort">${[['best','Best overall'],['likely','Most likely'],['now','Win now'],['future','Long term']].map(([v,l])=>`<button data-v="${v}" class="${S.sort===v?'on':''}">${l}</button>`).join('')}</div></div>${res}`:'<div class="zpend"><b>Pick a target</b>Tap one or more of their players or picks above.</div>'}
 ${note('Acceptance uses the same model as Trade Proposal (their record, playoff odds, what they gain on the numbers they see, roster fit, how active the manager is). Long-term keeper value weighs end-of-season FP/G, last season and an age curve; ages are from Basketball Reference (Dec 18). Players without a listed age count as prime age. Picks use your Trade Proposal pick setting ('+esc((T.trade&&T.trade().mode)||'keeper')+').')}`};
document.addEventListener('click',e=>{const el=$('#v-tfind');if(!el||!el.contains(e.target))return;const b=e.target.closest('button');if(!b)return;const T=TL();const S=ls.get('tf',{});
 if(b.dataset.tfp){const id=+b.dataset.tfp;S.gb=S.gb.includes(id)?S.gb.filter(x=>x!==id):[...S.gb,id]}
 else if(b.dataset.tfk){const v=+b.dataset.tfk;S.pb=S.pb.includes(v)?S.pb.filter(x=>x!==v):[...S.pb,v]}
 else if(b.dataset.tfl){const id=+b.dataset.tfl;S.lock=S.lock.includes(id)?S.lock.filter(x=>x!==id):[...S.lock,id]}
 else if(b.dataset.tft){S[b.dataset.tft]=!S[b.dataset.tft]}
 else if(b.closest('[data-tfs]')&&b.dataset.v){const k=b.closest('[data-tfs]').dataset.tfs;S[k]=k==='max'?+b.dataset.v:b.dataset.v}
 else if(b.dataset.tfload!=null){const x=R.tfind._last&&R.tfind._last[+b.dataset.tfload];if(x){T.loadPack(x.tr)}return}
 else return;
 ls.set('tf',S);R.tfind()});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='tfTeam'){const S=ls.get('tf',{});S.b=+e.target.value;S.gb=[];S.pb=[];ls.set('tf',S);R.tfind()}});

/* ================= LEAGUE: Standings ================= */
R.standings=function(){const T=TL(),MY=T.MY,el=$('#v-standings');const L=leagueStats();const o=standOrder();const PO=Math.min(T.D.po||6,o.length);const cut=T.TEAMS[o[PO-1]];
 const rows=o.map((t,i)=>{const tm=T.TEAMS[t],s=L[t];const gb=((cut.w-tm.w)+(tm.l-cut.l))/2;return `<tr style="${t===MY?'font-weight:700':''}${i===PO-1?';box-shadow:inset 0 -2px 0 var(--mintInk)':''}"><td><div class="pc1"><span class="mute" style="width:18px">${i+1}</span><div><span style="display:block;overflow:hidden;text-overflow:ellipsis">${esc(tm.n)}</span><span class="pm">${t===MY?'you · ':''}${tm.mv} moves</span></div></div></td><td><b>${tm.w}-${tm.l}</b></td><td>${i<PO?'–':gb.toFixed(1)}</td><td>${f0(tm.pf)}</td><td>${f0(s.pa)}</td><td class="${tm.pf-s.pa>=0?'good':'bad'}">${sg(tm.pf-s.pa)}</td><td>${s.streak}</td><td>${s.l3||'–'}</td><td>${f0(s.avg)}</td><td>${pct(T.ODDS[t])}</td></tr>`}).join('');
 const cw=(T.WK7||[]).map(([a,as,b,bs])=>`<div class="zmu"><span class="${as>=bs?'w':''}">${esc(tshort(a))}</span><span class="n">${f1(as)}</span><span class="n">${f1(bs)}</span><span class="r ${bs>as?'w':''}">${esc(tshort(b))}</span></div>`).join('');
 el.innerHTML=head('Standings',`Head-to-head points. Top ${PO} make the playoffs (line under the ${ord(PO)} seed). Tiebreak shown by points for.`)+
 `<div class="ztw"><table class="st"><thead><tr><th>Team</th><th>W-L</th><th>GB</th><th>PF</th><th>PA</th><th>Diff</th><th>Strk</th><th>Last 3</th><th>Avg/wk</th><th>Playoffs</th></tr></thead><tbody>${rows}</tbody></table></div>
 ${cw?zc(`Week ${T.CURW} so far`,`Live scores as of ${esc(T.D.updated)}. Not final.`,`<div class="zwk" style="margin:0">${cw}</div>`):''}
 ${note(`GB = games behind the ${ord(PO)} seed. PA, streaks and last 3 come from the weekly results; the current week isn't counted until it's final. Playoff odds from 2,000 simulated seasons with current rosters.`)}`};

/* ================= LEAGUE: Team Stats ================= */
R.tstats=function(){const T=TL(),MY=T.MY,el=$('#v-tstats');const L=leagueStats();const S=ls.get('ts',{k:'avg',d:-1});const nw=wkRange(curWeek()+1);
 const ids=Object.keys(T.TEAMS).map(Number);const rows=ids.map(t=>{const tm=T.TEAMS[t],s=L[t];const top=T.all.filter(p=>p.own===t).sort((a,b)=>b.v-a.v).slice(0,10);const sum=k=>top.reduce((a,p)=>a+(p[k]||0),0);const ag=top.filter(p=>p.age);
  return{t,n:tm.s,avg:s.avg,hi:s.hi,lo:s.lo<1e9?s.lo:null,sd:s.sd,pa:s.paavg,app:s.app,ap:`${s.apw}-${s.apl}`,luck:s.luck,proj:T.PROJ[t],mv:tm.mv,tops:s.tops,fpp:sum('fp'),pts:sum('pts'),reb:sum('reb'),ast:sum('ast'),stk:sum('st')+sum('blk'),to:sum('to'),tpm:sum('tpm'),age:ag.length?ag.reduce((a,p)=>a+p.age,0)/ag.length:null,gnx:X?teamGames(t,nw.s,nw.e):null}});
 const C=[['n','Team'],['avg','Avg/wk'],['hi','High'],['lo','Low'],['sd','Swing'],['pa','PA/wk'],['ap','All-play'],['luck','Luck'],['proj','Proj/wk'],['tops','Top wks'],['mv','Moves'],['fpp','Top-10 FP/G'],['pts','PTS'],['reb','REB'],['ast','AST'],['stk','STL+BLK'],['to','TO'],['tpm','3PM'],['age','Avg age'],['gnx','Games wk '+(curWeek()+1)]];
 const kk=S.k==='ap'?'app':S.k;rows.sort((a,b)=>{const x=a[kk],y=b[kk];return(typeof x==='string'?x.localeCompare(y):(x??-1e9)-(y??-1e9))*S.d});
 const cell=(r,k)=>k==='n'?`<td><span style="${r.t===MY?'font-weight:700':''}">${esc(r.n)}</span></td>`:k==='ap'?`<td>${r.ap} <span class="pm">${Math.round(r.app*100)}%</span></td>`:k==='luck'?`<td class="${r.luck>.5?'good':r.luck<-.5?'bad':''}">${sg(r.luck,1)}</td>`:k==='age'?`<td>${r.age?r.age.toFixed(1):'–'}</td>`:['hi','lo','avg','pa','proj'].includes(k)?`<td>${f0(r[k])}</td>`:k==='gnx'?`<td>${r.gnx!=null?f0(r.gnx):'–'}</td>`:['mv','tops'].includes(k)?`<td>${r[k]}</td>`:`<td>${f1(r[k])}</td>`;
 el.innerHTML=head('Team stats','How every team scores, how lucky they\'ve been and what their rosters produce. Tap a column to sort.')+
 `<div class="ztw"><table class="st" id="tsTbl"><thead><tr>${C.map(([k,l])=>`<th data-k="${k}" class="${k===S.k?'sorted':''}">${l}${k===S.k?(S.d<0?' ↓':' ↑'):''}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${C.map(([k])=>cell(r,k)).join('')}</tr>`).join('')}</tbody></table></div>
 ${note('All-play = record if you played every team every week. Luck = actual wins minus all-play expected wins (positive means a friendly schedule). Swing = standard deviation of weekly scores. Top wks = weeks as the league\'s top scorer. Roster columns add up the per-game stats of each team\'s top 10 players by trade value. Games next week = scheduled games for those 10, skipping players listed as out.')}`};
document.addEventListener('click',e=>{const th=e.target.closest&&e.target.closest('#tsTbl th');if(!th)return;const S=ls.get('ts',{k:'avg',d:-1});if(S.k===th.dataset.k)S.d*=-1;else{S.k=th.dataset.k;S.d=th.dataset.k==='n'||th.dataset.k==='to'||th.dataset.k==='age'?1:-1}ls.set('ts',S);R.tstats()});

/* ================= LEAGUE: Records ================= */
R.records=function(){const T=TL(),MY=T.MY,el=$('#v-records');const L=leagueStats();const games=[];T.WEEKS.forEach((wk,wi)=>wk.forEach(([a,as,b,bs])=>games.push({w:wi+1,a,as,b,bs,m:Math.abs(as-bs),tot:as+bs})));
 const scores=[];games.forEach(g=>{scores.push({w:g.w,t:g.a,s:g.as,o:g.b,os:g.bs},{w:g.w,t:g.b,s:g.bs,o:g.a,os:g.as})});
 const top=(arr,f,n=3)=>arr.slice().sort((x,y)=>f(y)-f(x)).slice(0,n);
 const row=(main,sub,val,vsub='',me=false)=>`<div class="zrow"><div class="g"><b${me?' style="color:var(--mintInk)"':''}>${main}</b><small>${sub}</small></div><div class="v">${val}${vsub?`<small>${vsub}</small>`:''}</div></div>`;
 const blk=(title,rows)=>zc(title,'',`<div class="zrec">${rows}</div>`);
 const sc=s=>row(esc(tname(s.t)),`Week ${s.w} vs ${esc(tshort(s.o))} (${f1(s.os)})`,f1(s.s),s.s>s.os?'won':'lost',s.t===MY);
 const gm=g=>row(`${esc(tshort(g.a))} ${f1(g.as)} – ${f1(g.bs)} ${esc(tshort(g.b))}`,`Week ${g.w}`,'');
 // streaks
 const streaks=[];Object.values(L).forEach(s=>{let c='',n=0,best={W:0,L:0},endW={W:0,L:0};s.res.forEach((r,i)=>{if(r===c)n++;else{c=r;n=1}if(n>(best[r]||0)){best[r]=n;endW[r]=i+1}});streaks.push({t:s.t,W:best.W||0,L:best.L||0,eW:endW.W,eL:endW.L,cur:s.streak})});
 // players
 const P=T.all.filter(p=>p.gp>=10);const pl=(title,arr,val,sub)=>blk(title,arr.map(p=>row(`<span class="pn" data-id="${p.id}">${esc(p.n)}</span>`,`${esc(p.tm)} · ${ownLbl(p)}${sub?' · '+sub(p):''}`,val(p),'',p.own===MY)).join(''));
 // draft
 const H=window.HIST;let draft='';if(H&&H.dr){const dr=String(H.dr).split(',').map((x,i)=>{const[pid,t]=x.split(':').map(Number);return{pick:i+1,rd:Math.floor(i/10)+1,pid,t,p:T.byId[pid]}}).filter(d=>d.p);const rk=d=>d.p.gp>=5?d.p.fp:0;const ranked=dr.slice().sort((a,b)=>rk(b)-rk(a));ranked.forEach((d,i)=>d.rank=i+1);
  const val=top(dr.filter(d=>d.p.gp>=5),d=>d.pick-d.rank),bust=top(dr.filter(d=>d.pick<=40),d=>d.rank-d.pick);
  draft=blk('Draft steals (best value vs draft slot)',val.map(d=>row(`<span class="pn" data-id="${d.pid}">${esc(d.p.n)}</span>`,`Pick ${d.pick} (round ${d.rd}) by ${esc(tshort(d.t))} · now ${ord(d.rank)} in FP/G among drafted players`,f1(d.p.fp),'FP/G',d.t===MY)).join(''))+
   blk('Draft busts (top 40 picks)',bust.map(d=>row(`<span class="pn" data-id="${d.pid}">${esc(d.p.n)}</span>`,`Pick ${d.pick} by ${esc(tshort(d.t))} · ${d.p.gp} games · now ${ord(d.rank)}${d.p.inj?' · '+esc(d.p.inj):''}`,f1(d.p.fp),'FP/G',d.t===MY)).join(''))}
 // transactions
 let txb='';if(H&&H.tx){const adds={},tr={};H.tx.forEach(x=>{if(x[1]==='t'){x[2].forEach(s=>{tr[s[0]]=(tr[s[0]]||0)+1})}else{const wk=x[0].slice(0,6);(x[2]||[]).forEach(a=>{if(typeof a==='string'&&a[0]==='a'){const k=x[1]+'|'+weekKey(x[0]);adds[k]=(adds[k]||0)+1}})}});
  const ta=Object.entries(adds).sort((a,b)=>b[1]-a[1]).slice(0,3);const tt=Object.entries(tr).sort((a,b)=>b[1]-a[1]).slice(0,3);
  txb=blk('Most active managers',top(Object.keys(T.TEAMS).map(Number),t=>T.TEAMS[t].mv).map(t=>row(esc(tname(t)),`${tr[t]||0} trades`,T.TEAMS[t].mv,'moves',t===MY)).join(''))+
   blk('Most pickups in one week',ta.map(([k,n])=>{const[t,w]=k.split('|');return row(esc(tname(+t)),`Week of ${w}`,n,'adds',+t===MY)}).join('')||'<div class="mute small">None yet</div>')+
   blk('Most trades',tt.map(([t,n])=>row(esc(tname(+t)),'',n,'trades',+t===MY)).join('')||'<div class="mute small">None yet</div>')}
 const S=Object.values(L);
 el.innerHTML=head('League records',`Like the NBA record book: single-week marks, streaks, season leaders and draft and trade records. Covers this season through week ${T.WEEKS.length} (the current week counts once it's final).`)+
 `<div class="zgrid"><div>${blk('Most points in a week',top(scores,s=>s.s).map(sc).join(''))}${blk('Fewest points in a week',top(scores,s=>-s.s).map(sc).join(''))}${blk('Highest score in a loss',top(scores.filter(s=>s.s<s.os),s=>s.s).map(sc).join(''))}${blk('Lowest score in a win',top(scores.filter(s=>s.s>s.os),s=>-s.s).map(sc).join(''))}
 ${blk('Biggest blowouts',top(games,g=>g.m).map(g=>gm(g).replace('<div class="v"></div>',`<div class="v">${f1(g.m)}<small>margin</small></div>`)).join(''))}${blk('Closest games',top(games,g=>-g.m).map(g=>gm(g).replace('<div class="v"></div>',`<div class="v">${f1(g.m)}<small>margin</small></div>`)).join(''))}
 ${blk('Most combined points',top(games,g=>g.tot).map(g=>gm(g).replace('<div class="v"></div>',`<div class="v">${f1(g.tot)}<small>total</small></div>`)).join(''))}</div>
 <div>${blk('Longest winning streak',top(streaks,s=>s.W).map(s=>row(esc(tname(s.t)),`ended week ${s.eW}${s.cur==='W'+s.W?' · active':''}`,s.W,'wins',s.t===MY)).join(''))}${blk('Longest losing streak',top(streaks,s=>s.L).map(s=>row(esc(tname(s.t)),`ended week ${s.eL}${s.cur==='L'+s.L?' · active':''}`,s.L,'losses',s.t===MY)).join(''))}
 ${blk('Best scoring average',top(S,s=>s.avg).map(s=>row(esc(tname(s.t)),`high ${f1(s.hi)} · low ${f1(s.lo)}`,f1(s.avg),'per week',s.t===MY)).join(''))}${blk('Best all-play record',top(S,s=>s.app).map(s=>row(esc(tname(s.t)),`${s.apw}-${s.apl} against every team, every week`,Math.round(s.app*100)+'%','',s.t===MY)).join(''))}
 ${blk('Weeks as top scorer',top(S,s=>s.tops).map(s=>row(esc(tname(s.t)),`${s.bots} weeks as lowest scorer`,s.tops,'weeks',s.t===MY)).join(''))}${blk('Unluckiest (most points against)',top(S,s=>s.pa).map(s=>row(esc(tname(s.t)),`luck ${sg(s.luck,1)} wins vs all-play`,f0(s.pa),'PA',s.t===MY)).join(''))}
 ${blk('Most consistent',top(S,s=>-s.sd).map(s=>row(esc(tname(s.t)),'standard deviation of weekly scores',f1(s.sd),'swing',s.t===MY)).join(''))}</div></div>
 <h3 style="margin:18px 0 0">Player season leaders</h3><div class="mute small">Players in the league pool with 10+ games, league scoring.</div>
 <div class="zgrid"><div>${pl('Highest FP/G',top(P,p=>p.fp,5),p=>f1(p.fp),p=>p.gp+' GP')}${pl('Most total fantasy points',top(P,p=>p.tot,5),p=>f0(p.tot),p=>f1(p.fp)+' FP/G')}${pl('Best FP per 36 (20+ MPG)',top(P.filter(p=>p.mpg>=20),p=>p.f36,5),p=>f1(p.f36),p=>f1(p.mpg)+' MPG')}</div>
 <div>${pl('Most steals + blocks',top(P,p=>p.stk,5),p=>f1(p.stk),p=>`${f1(p.st)} stl, ${f1(p.blk)} blk`)}${pl('Most 3-pointers per game',top(P.filter(p=>p.tpm!=null),p=>p.tpm,5),p=>f1(p.tpm),p=>p.tpp!=null?Math.round(p.tpp*100)+'% from 3':'')}${pl('Best true shooting (10+ FGA)',top(P.filter(p=>p.ts&&p.fga>=10),p=>p.ts,5),p=>(p.ts*100).toFixed(1)+'%',p=>f1(p.pts)+' pts')}</div></div>
 <div class="zgrid"><div>${draft}</div><div>${txb}</div></div>
 ${pend('All-time records across past seasons (champions, best seasons ever, career leaders) need the league\'s history from Yahoo. Single-game player highs also need box scores.')}`};
function weekKey(ts){const d=txDate(ts);const m=new Date(d);m.setDate(m.getDate()-((m.getDay()+6)%7));return fmtD(m)}
function txDate(ts){return new Date(2000+ +ts.slice(0,2),+ts.slice(2,4)-1,+ts.slice(4,6),+ts.slice(6,8),+ts.slice(8,10))}

/* ================= LEAGUE: Waiver order ================= */
R.worder=function(){const T=TL(),MY=T.MY,el=$('#v-worder');const H=window.HIST;const D=T.D;
 if(Array.isArray(D.waiver)&&D.waiver.length){el.innerHTML=head('Waiver order','From Yahoo.')+zc('Current priority','',D.waiver.map((t,i)=>`<div class="zrow"><div class="v" style="width:28px;text-align:left">${i+1}</div><div class="g"><b>${esc(tname(t))}</b></div></div>`).join(''));return}
 let order=null,claims=[];if(H&&H.dr){const r1=String(H.dr).split(',').slice(0,Object.keys(T.TEAMS).length).map(x=>+x.split(':')[1]);order=r1.slice().reverse();
  (H.tx||[]).slice().sort((a,b)=>a[0]<b[0]?-1:1).forEach(x=>{if(x[1]==='t')return;(x[2]||[]).forEach(a=>{if(typeof a==='string'&&a[0]==='a'&&/:W$/.test(a)){claims.push({ts:x[0],t:x[1],pid:+a.slice(1).split(':')[0]});order=order.filter(t=>t!==x[1]).concat(x[1])}})})}
 const last={};claims.forEach(c=>last[c.t]=c);
 el.innerHTML=head('Waiver order','Who gets first claim on a player coming off waivers.')+
 (order?zc('Estimated priority',`Assumes Yahoo's default rolling list: it starts in reverse draft order and a team drops to the back after each successful waiver claim. Check Yahoo before you rely on it.`,order.map((t,i)=>`<div class="zrow"><div class="v" style="min-width:28px;text-align:left">${i+1}</div><div class="g"><b style="${t===MY?'color:var(--mintInk)':''}">${esc(tname(t))}${t===MY?' (you)':''}</b><small>${last[t]?`last waiver claim ${fmtD(txDate(last[t].ts))}: ${T.byId[last[t].pid]?esc(T.byId[last[t].pid].n):'player #'+last[t].pid}`:'no waiver claims this season'}</small></div></div>`).join('')):'<div class="mute small">Draft data is still loading.</div>')+
 zc('Waiver claims this season',`${claims.length} claims through ${esc((H&&H.updated)||'the last history refresh')}.`,claims.slice().reverse().map(c=>`<div class="ztx"><span class="a">Claimed</span> ${pname(c.pid)} <small>${esc(tname(c.t))} · ${fmtD(txDate(c.ts))}</small></div>`).join('')||'<div class="mute small">None</div>')+
 pend('The real waiver priority, waiver period and any FAAB budgets come straight from Yahoo.')};

/* ================= LEAGUE: Rules ================= */
R.rules=function(){const T=TL(),el=$('#v-rules');const D=T.D;const n=Object.keys(T.TEAMS).length;const PO=Math.min(D.po||6,n);const REGW=D.regWeeks||19;
 const SC=[['Points','PTS',1],['Rebounds','REB',1],['Assists','AST',1.5],['Steals','ST',2],['Blocks','BLK',2],['Field goals made','FGM',.5],['Field goals attempted','FGA',-.5],['Turnovers','TO',-1],['Personal fouls','PF',-.5]];
 const slots={};Object.keys(T.TEAMS).forEach(t=>{const c={};T.all.filter(p=>p.own===+t&&p.slot).forEach(p=>c[p.slot]=(c[p.slot]||0)+1);for(const k in c)slots[k]=Math.max(slots[k]||0,c[k])});
 const SO=['PG','SG','G','SF','PF','F','C','Util','BN','IL'];
 el.innerHTML=head('League rules',esc(document.title&&D.leagueName?D.leagueName:"Long Island's Finest Fantasy"))+
 zc('Format','',`<div class="zrow"><div class="g"><b>Head-to-head points</b><small>${n} teams. Each week you play one team; most fantasy points wins.</small></div></div><div class="zrow"><div class="g"><b>${REGW}-week regular season</b><small>Then playoffs in weeks ${REGW+1} to ${REGW+3}.</small></div></div><div class="zrow"><div class="g"><b>Top ${PO} make the playoffs</b><small>${PO===6?'Top 2 seeds get a week '+(REGW+1)+' bye, and the bracket reseeds after round 1.':'Single elimination.'}</small></div></div><div class="zrow"><div class="g"><b>Draft</b><small>${D.rounds||13}-round snake draft. Future picks can be traded.</small></div></div>`)+
 zc('Scoring','Fantasy points per stat.',SC.map(([l,k,v])=>`<div class="zrow"><div class="g"><b>${l}</b><small>${k}</small></div><div class="v ${v>0?'good':'bad'}">${v>0?'+':'−'}${Math.abs(v)}</div></div>`).join(''))+
 zc('Lineup slots','As seen on rosters at the last refresh.',SO.filter(k=>slots[k]).map(k=>`<div class="zrow"><div class="g"><b>${k==='BN'?'Bench':k==='IL'?'Injured list':k==='Util'?'Utility':k}</b></div><div class="v">${slots[k]}</div></div>`).join(''))+
 pend('Trade deadline, trade review rules, waiver period, acquisition limits and keeper rules come from Yahoo league settings.')};

/* ================= LEAGUE: History ================= */
R.lhist=function(){const T=TL(),MY=T.MY,el=$('#v-lhist');const H=window.HIST;
 const wks=T.WEEKS.map((wk,wi)=>{const all=[];wk.forEach(([a,as,b,bs])=>all.push([a,as],[b,bs]));const hi=all.slice().sort((x,y)=>y[1]-x[1])[0];
  return `<details class="zwk"${wi===T.WEEKS.length-1?' open':''}><summary><span>Week ${wi+1}</span><span class="mute small">top: ${esc(tshort(hi[0]))} ${f1(hi[1])}</span></summary>${wk.map(([a,as,b,bs])=>`<div class="zmu"><span class="${as>bs?'w':''}">${esc(tshort(a))}</span><span class="n">${f1(as)}</span><span class="n">${f1(bs)}</span><span class="r ${bs>as?'w':''}">${esc(tshort(b))}</span></div>`).join('')}</details>`}).reverse().join('');
 let draft='<div class="mute small">Loading draft…</div>';if(H&&H.dr){const dr=String(H.dr).split(',').map((x,i)=>{const[pid,t]=x.split(':').map(Number);return{i,pid,t}});const nT=Object.keys(T.TEAMS).length;const S=ls.get('lh',{rd:1});
  draft=`<div class="bar" style="flex-wrap:nowrap;overflow-x:auto">${Array.from({length:Math.ceil(dr.length/nT)},(_,r)=>`<button class="chip${S.rd===r+1?' on':''}" data-lhr="${r+1}">R${r+1}</button>`).join('')}</div><div class="zdraft">${dr.slice((S.rd-1)*nT,S.rd*nT).map(d=>{const p=T.byId[d.pid];return `<div class="${d.t===MY?'me':''}"><span class="pm">Pick ${d.i+1} · ${esc(tshort(d.t))}</span><b>${p?`<span class="pn" data-id="${d.pid}">${esc(p.n)}</span>`:'player #'+d.pid}</b><span class="pm">${p?`${f1(p.fp)} FP/G now · ${ownLbl(p)}`:'not in current pool'}</span></div>`}).join('')}</div>`}
 const trades=H&&H.tx?H.tx.filter(x=>x[1]==='t').slice().reverse():[];
 el.innerHTML=head('League history','This season, week by week, plus the draft board and every trade.')+
 zc('Weekly results','Newest first. Winners in bold.',wks)+zc('2026 draft board','',draft)+
 zc('Trades this season','',trades.map(txTrade).join('')||'<div class="mute small">None yet</div>')+
 pend('Past seasons (champions, final standings and old drafts) come from Yahoo\'s league history.')};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lhr]');if(!b)return;ls.set('lh',{rd:+b.dataset.lhr});R.lhist()});
function txTrade(x){const T=TL();const parts=x[2].map(([t,ps,pk])=>{const items=[...ps.map(pname),...(pk||[]).map(k=>{if(typeof k==='number')return `round ${k} pick`;const[rd,frm]=String(k).split('@');return `round ${rd} pick (from ${esc(frm)})`})];return `<b>${esc(tshort(t))}</b> get ${items.join(', ')||'nothing'}`});
 return `<div class="ztx"><span class="t">Trade</span> ${parts.join('; ')}<small>${fmtD(txDate(x[0]))}</small></div>`}

/* ================= LEAGUE: Transactions ================= */
R.tx=function(){const T=TL(),el=$('#v-tx');const H=window.HIST;const S=ls.get('txf',{t:'all',k:'all'});
 if(!H||!H.tx){el.innerHTML=head('Transaction history','')+'<div class="mute small">Loading…</div>';return}
 const L=H.tx.slice().sort((a,b)=>a[0]<b[0]?1:-1).filter(x=>{const isT=x[1]==='t';const teams=isT?x[2].map(s=>s[0]):[x[1]];if(S.t!=='all'&&!teams.includes(+S.t))return false;
  if(S.k==='all')return true;if(S.k==='trade')return isT;if(isT)return false;const a=x[2]||[];return S.k==='add'?a.some(s=>s[0]==='a'):S.k==='drop'?a.some(s=>s[0]==='d'):a.some(s=>/:W$/.test(s))});
 const one=x=>{if(x[1]==='t')return txTrade(x);return `<div class="ztx">${(x[2]||[]).map(a=>{const pid=+a.slice(1).split(':')[0],src=a.split(':')[1];return a[0]==='a'?`<span class="a">Added</span> ${pname(pid)} <span class="pm">${src==='W'?'waiver claim':'free agent'}</span>`:`<span class="d">Dropped</span> ${pname(pid)}`}).join(' · ')}<small>${esc(tname(x[1]))} · ${txDate(x[0]).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</small></div>`};
 el.innerHTML=head('Transaction history',`Every add, drop and trade this season, through ${esc(H.updated||'the last refresh')}.`)+
 `<div class="bar"><select id="txTeam"><option value="all">All teams</option>${Object.keys(T.TEAMS).map(t=>`<option value="${t}" ${String(S.t)===t?'selected':''}>${esc(T.TEAMS[t].n)}</option>`).join('')}</select></div>
 <div class="bar"><div class="seg" id="txKind">${[['all','All'],['add','Adds'],['drop','Drops'],['trade','Trades'],['claim','Waiver claims']].map(([v,l])=>`<button data-v="${v}" class="${S.k===v?'on':''}">${l}</button>`).join('')}</div><span class="mute small">${L.length} moves</span></div>
 <div class="zc">${L.slice(0,300).map(one).join('')||'<div class="mute small">No moves match.</div>'}</div>
 ${note('Times are Eastern. Players no longer in the league\'s player pool show by Yahoo player number.')}`};
document.addEventListener('change',e=>{if(e.target&&e.target.id==='txTeam'){const S=ls.get('txf',{t:'all',k:'all'});S.t=e.target.value;ls.set('txf',S);R.tx()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#txKind button');if(!b)return;const S=ls.get('txf',{t:'all',k:'all'});S.k=b.dataset.v;ls.set('txf',S);R.tx()});

/* ================= LEAGUE: Projections add-on (matchups) ================= */
function projAddon(){const T=TL(),MY=T.MY,v=$('#v-season');if(!v||!X)return;let box=$('#zpMatch');if(!box){box=document.createElement('div');box.id='zpMatch';v.appendChild(box)}
 const cw=wkRange(T.CURW),nw=wkRange(T.CURW+1);const ids=Object.keys(T.TEAMS).map(Number);const gN={},gC={};ids.forEach(t=>{gN[t]=teamGames(t,nw.s,nw.e);gC[t]=teamGames(t,TODAY,cw.e)});const avgN=ids.reduce((a,t)=>a+gN[t],0)/ids.length||1;
 const adj=t=>T.PROJ[t]*(.55+.45*gN[t]/avgN);const wp=(a,b)=>T.phi((adj(a)-adj(b))/(T.SD*Math.SQRT2));
 const nx=(T.WK8||[]).map(([a,b])=>{const p=wp(a,b);return `<div class="zmu"><span class="${p>=.5?'w':''}">${esc(tshort(a))}${a===MY?' ★':''}<span class="pm" style="display:block">${f0(adj(a))} pts · ${f0(gN[a])} games</span></span><span class="n">${Math.round(p*100)}%</span><span class="n">${Math.round((1-p)*100)}%</span><span class="r ${p<.5?'w':''}">${esc(tshort(b))}${b===MY?' ★':''}<span class="pm" style="display:block">${f0(adj(b))} pts · ${f0(gN[b])} games</span></span></div>`}).join('');
 const cur=(T.WK7||[]).map(([a,as,b,bs])=>`<div class="zmu"><span class="${as>=bs?'w':''}">${esc(tshort(a))}<span class="pm" style="display:block">${f0(gC[a])} games left</span></span><span class="n">${f1(as)}</span><span class="n">${f1(bs)}</span><span class="r ${bs>as?'w':''}">${esc(tshort(b))}<span class="pm" style="display:block">${f0(gC[b])} games left</span></span></div>`).join('');
 box.innerHTML=`<h3 style="margin:22px 0 0">Week ${T.CURW+1} matchups</h3><div class="mute small">${fmtD(nw.s)} to ${fmtD(addD(nw.e,-1))} (estimated week dates). Win chances use each team's projected weekly points, adjusted for how many games their top 10 players have scheduled.</div><div class="zwk">${nx||'<div class="mute small" style="padding:10px">Schedule not posted yet.</div>'}</div>
 ${cur?`<h3 style="margin:18px 0 0">Week ${T.CURW} so far</h3><div class="mute small">Scores as of ${esc(T.D.updated)}, with games left for each team's top 10 from today.</div><div class="zwk">${cur}</div>`:''}`}

/* ================= LEAGUE: Season Simulation ================= */
R.sim=function(){const T=TL(),MY=T.MY,el=$('#v-sim');const ids=Object.keys(T.TEAMS).map(Number);let t=ls.get('simt',MY);if(!T.TEAMS[t])t=MY;const D=T.D;const PO=Math.min(D.po||6,ids.length);const REGW=D.regWeeks||19;
 const N=10000;const S=simFull(T.PROJ,N);const me=S[t];const tm=T.TEAMS[t];const L=leagueStats();const s=L[t];
 const projRank=ids.slice().sort((a,b)=>T.PROJ[b]-T.PROJ[a]).indexOf(t)+1;const o=standOrder();const rank=o.indexOf(t)+1;
 const sixth=ids.slice().sort((a,b)=>S[b].ew-S[a].ew)[PO-1];const bestSeed=me.seed.indexOf(Math.max(...me.seed.slice(1)));
 const nxt=(T.WK8||[]).find(p=>p.includes(t));const opp=nxt?nxt.find(x=>x!==t):null;const nwp=opp?T.phi((T.PROJ[t]-T.PROJ[opp])/(T.SD*Math.SQRT2)):null;
 const outs=T.all.filter(p=>p.own===t&&p.inj==='O'&&p.ppg>0).sort((a,b)=>b.ppg-a.ppg);
 // histogram
 const lo=Math.max(0,Math.floor(me.ew-6)),hi=Math.min(REGW,Math.ceil(me.ew+6));const hmax=Math.max(...me.hist.slice(lo,hi+1),.001);
 const cutW=Math.round(S[sixth].ew);
 const hist=`<div class="zhist">${me.hist.slice(lo,hi+1).map((v,i)=>`<div class="${lo+i>=cutW?'me':'cut'}" style="height:${Math.round(v/hmax*100)}%" title="${lo+i} wins: ${pct(v)}"></div>`).join('')}</div><div class="zhx">${me.hist.slice(lo,hi+1).map((v,i)=>`<span>${lo+i}</span>`).join('')}</div>`;
 const seeds=me.seed.slice(1).map((v,i)=>`<div class="zseed"><span>${ord(i+1)}</span><div class="zbar"><i style="width:${Math.round(v/Math.max(...me.seed.slice(1))*100)}%;${i<PO?'':'background:var(--line)'}"></i></div><span style="text-align:right">${pct(v)}</span></div>`).join('');
 // what-ifs
 const sens=[-50,-25,25,50].map(d=>({d,o:oddsFor({...T.PROJ,[t]:T.PROJ[t]+d},t,2500).made}));
 const fa=T.all.filter(p=>p.own<=0&&p.inj!=='O'&&p.ppg>0).map(p=>({p,g:addGain(p,t)})).sort((a,b)=>b.g-a.g).slice(0,3).map(x=>({...x,o:oddsFor({...T.PROJ,[t]:T.PROJ[t]+x.g},t,2500).made}));
 let trades=[];if(t===MY){const cands=T.all.filter(p=>p.own>0&&p.own!==MY&&p.inj!=='O'&&p.ppg>0&&p.avail>.6).sort((a,b)=>(b.ppg-b.fp)+(b.v*.05)-((a.ppg-a.fp)+(a.v*.05))).slice(0,6);
  cands.forEach(p=>{const pk=(T.findPacks(p.id)||[]).find(x=>x.prob>=.35&&!x.over);if(pk){const e=T.evalTrade(pk.tr);trades.push({p,pk,e,o:oddsFor(e.ms1,MY,2500).made})}});trades=trades.sort((a,b)=>b.o-a.o).slice(0,3)}
 const base=me.made;const wst=weakest(t);
 const verdict=base>=.85?['Lock','You\'re in. Play for seeding and the title: turn depth into a star and stack games in the playoff weeks.']:base>=.6?['In good shape','Likely in, not safe. Upgrade your weakest lineup spot and avoid deals that cost points this season.']:base>=.35?['On the bubble','Every point matters. Buy now: grab the best waiver add and target players projected to beat their season numbers.']:base>=.12?['Long shot','You need help. Swing for upside now, or start selling older players for picks and younger keepers.']:['Rebuild','Playoffs are unlikely. Sell veterans to contenders for picks and young players with long-term value.'];
 const why=[];why.push(`${tm.w}-${tm.l}, ${ord(rank)} in the standings${rank>PO?`, ${((T.TEAMS[o[PO-1]].w-tm.w)+(tm.l-T.TEAMS[o[PO-1]].l))/2} games out of the last playoff spot`:''}.`);
 why.push(`Projected ${f0(T.PROJ[t])} pts a week with current rosters, ${ord(projRank)} best in the league (the ${ord(PO)}-best projection is ${f0(T.PROJ[ids.slice().sort((a,b)=>T.PROJ[b]-T.PROJ[a])[PO-1]])}).`);
 if(s&&s.sc.length)why.push(`All-play record ${s.apw}-${s.apl} (${Math.round(s.app*100)}%): ${s.luck>.6?`you've won ${f1(s.luck)} more games than your scoring earned, so expect some regression`:s.luck<-.6?`you've lost ${f1(-s.luck)} more games than your scoring deserved; better luck is likely ahead`:'your record matches how you\'ve scored'}.`);
 if(opp!=null)why.push(`Next week vs ${esc(T.TEAMS[opp].s)}: ${Math.round(nwp*100)}% to win.`);
 if(outs.length)why.push(`Out right now: ${outs.slice(0,3).map(p=>esc(p.n)).join(', ')} (${f1(outs.reduce((a,p)=>a+p.ppg,0))} projected FP/G combined).`);
 why.push(`${T.REG_LEFT} regular-season weeks left. After next week the schedule is randomized in the simulation.`);
 el.innerHTML=head('Season simulation',`${N.toLocaleString()} simulated seasons with current rosters: what's likely, why, and the moves that change the odds.`)+
 `<div class="bar"><select id="simTeam">${ids.map(x=>`<option value="${x}" ${x===t?'selected':''}>${esc(T.TEAMS[x].n)}${x===MY?' (you)':''}</option>`).join('')}</select></div>
 <div class="zkp"><div class="hl"><b>${pct(me.made)}</b>Make the playoffs</div><div><b>${pct(me.champ)}</b>Win the title</div><div><b>${f1(me.ew)}-${f1(REGW-me.ew)}</b>Average final record</div><div><b>${ord(bestSeed)}</b>Most likely seed · ${pct(me.seed[bestSeed])}</div><div><b>${pct(me.fin)}</b>Reach the final</div><div><b>${pct(me.semi)}</b>Reach the semifinals</div></div>
 ${zc(`Verdict: ${verdict[0]}`,'',`<p style="margin:0">${verdict[1]}</p>`)}
 ${zc('Why','',`<ul class="why small">${why.map(w=>`<li>${w}</li>`).join('')}</ul>`)}
 ${zc('Final wins','Share of simulations ending at each win total. Gold bars reach the win total the projected '+ord(PO)+' seed averages.',hist)}
 ${zc('Seed odds','',seeds)}
 ${zc('Moves that change the odds','Playoff odds after each move, from 2,500 fresh simulations each.',
  `<div class="zrow"><div class="g"><b>Standing pat</b><small>current roster</small></div><div class="v">${pct(base)}</div></div>`+
  fa.map(x=>`<div class="zrow"><div class="g"><b>Add <span class="pn" data-id="${x.p.id}">${esc(x.p.n)}</span>${wst?` for ${esc(wst.n)}`:''}</b><small>waiver move · ${sg(x.g,1)} pts/wk</small></div><div class="v ${x.o>base?'good':''}">${pct(x.o)}<small>${sg((x.o-base)*100,0)} pts</small></div></div>`).join('')+
  trades.map(x=>`<div class="zrow"><div class="g"><b>Trade ${x.pk.send.map(esc).join(' + ')} for <span class="pn" data-id="${x.p.id}">${esc(x.p.n)}</span></b><small>${Math.round(x.pk.prob*100)}% they accept · ${sg(x.e.dA,1)} pts/wk</small></div><div class="v ${x.o>base?'good':''}">${pct(x.o)}<small>${sg((x.o-base)*100,0)} pts</small></div></div>`).join('')+
  sens.map(x=>`<div class="zrow"><div class="g"><b>${x.d>0?'Gain':'Lose'} ${Math.abs(x.d)} pts a week</b><small>sensitivity</small></div><div class="v">${pct(x.o)}</div></div>`).join(''))}
 ${note('Weekly scores are drawn around each team\'s projected average with this season\'s real week-to-week spread, plus a season-long team factor. The current week counts for whoever leads it now. Playoff format: top '+PO+(PO===6?', top two seeds get byes, bracket reseeds.':'.'))}`};
document.addEventListener('change',e=>{if(e.target&&e.target.id==='simTeam'){ls.set('simt',+e.target.value);R.sim()}});

/* ================= SCOUTING: Player Finder criteria ================= */
const FSTATS=[['fp','FP/G'],['f36','FP per 36'],['fp14','FP/G last 14'],['l7','FP/G last 7 (Dec 12)'],['l31','FP/G last 31 (Dec 12)'],['ppg','Yahoo proj FP/G'],['eos','End-of-season FP/G'],['ls','Last season FP/G'],['trend','Trend (L14 − season)'],['v','Trade value'],['pfp','ROS proj total'],['tot','Total fantasy pts'],
 ['mpg','MPG'],['mpg14','MPG last 14'],['gp','Games played'],['gs','Games started'],['age','Age'],['pts','PTS'],['reb','REB'],['orb','OREB'],['drb','DREB'],['ast','AST'],['st','STL'],['blk','BLK'],['stk','STL+BLK'],['to','TO'],['pf','Fouls'],['fgm','FGM'],['fga','FGA'],['fgp','FG%'],['tpm','3PM'],['tpa','3PA'],['tpp','3P%'],['ftm','FTM'],['fta','FTA'],['ftp','FT%'],['ts','True shooting %'],['usg','Usage per 36 (FGA+0.44FTA+TO)'],['ros','Rostered %'],['pre','Preseason rank'],
 ['g7','Games next 7 days'],['g14','Games next 14 days'],['g30','Games next 30 days'],['gwk','Games left this week'],['gnx','Games next week'],['gros','Games rest of season'],['b2b','Back-to-backs next 14 days'],['ltv','Keeper value']];
const PCT=new Set(['fgp','tpp','ftp','ts']);
const PRESETS=[['Streamers next 7 days',[['g7','>=',4],['fp','>=',20],['ros','<=',60]]],['Young risers',[['age','<=',23],['trend','>=',2],['mpg','>=',20]]],['Stocks specialists',[['stk','>=',2.5]]],['Efficient volume',[['ts','>=',58],['fga','>=',12]]],['Minutes climbing',[['mpg14','>=',24],['trend','>=',3]]],['Heavy schedule next week',[['gnx','>=',4],['fp','>=',22]]]];
function finderFilter(L){const C=ls.get('fc',[]);if(!C.length)return L;return L.filter(p=>C.every(([k,op,v])=>{let x=p[k];if(k==='fp14'||k==='mpg14')x=p.gp14?x:null;if(x==null||isNaN(x))return false;if(PCT.has(k))x*=100;return op==='>='?x>=v:x<=v}))}
function finderPanel(){const v=$('#v-stats');if(!v)return;let box=$('#zpFind');const host=v.querySelector('.pfhost[data-host="stats"]');if(!box){box=document.createElement('div');box.id='zpFind';host?host.parentNode.insertBefore(box,host):v.appendChild(box)}
 const C=ls.get('fc',[]);const open=ls.get('fco',true);
 box.innerHTML=`<div class="zc" style="margin-top:6px"><h3><span>Advanced criteria</span><button class="pf-tg${open?' on':''}" id="fcTg">${open?'Hide':'Show'}${C.length?` (${C.length})`:''}</button></h3>${open?`<p class="zsub">Stack any number of rules, like Basketball Reference's player finder. Percent stats use 0 to 100. Ages and extra stats from Basketball Reference, games from the NBA schedule.</p>
 ${C.map(([k,op,val],i)=>`<div class="zcrit"><select data-fci="${i}" data-f="k">${FSTATS.map(([s,l])=>`<option value="${s}" ${s===k?'selected':''}>${l}</option>`).join('')}</select><select data-fci="${i}" data-f="op"><option ${op==='>='?'selected':''}>&gt;=</option><option ${op==='<='?'selected':''}>&lt;=</option></select><input type="number" inputmode="decimal" step="any" data-fci="${i}" data-f="v" value="${val}" aria-label="Value"><button class="x" data-fcx="${i}" aria-label="Remove rule">×</button></div>`).join('')}
 <div class="bar"><button class="chip" id="fcAdd">+ Add rule</button>${C.length?'<button class="chip" id="fcClr">Clear rules</button>':''}</div>
 <div class="pf-lbl">Presets</div><div class="bar" style="margin-top:0">${PRESETS.map((p,i)=>`<button class="chip" data-fcp="${i}">${p[0]}</button>`).join('')}</div>`:''}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#zpFind button');if(!b)return;let C=ls.get('fc',[]);
 if(b.id==='fcTg')ls.set('fco',!ls.get('fco',true));else if(b.id==='fcAdd')C.push(['fp','>=',20]);else if(b.id==='fcClr')C=[];else if(b.dataset.fcx!=null)C.splice(+b.dataset.fcx,1);else if(b.dataset.fcp!=null)C=PRESETS[+b.dataset.fcp][1].map(r=>r.slice());else return;
 ls.set('fc',C);finderPanel();TL().rr.stats()});
document.addEventListener('change',e=>{const t=e.target;if(!t||t.dataset.fci==null||!t.closest('#zpFind'))return;const C=ls.get('fc',[]);const r=C[+t.dataset.fci];if(!r)return;if(t.dataset.f==='k')r[0]=t.value;else if(t.dataset.f==='op')r[1]=t.value.includes('<')?'<=':'>=';else r[2]=+t.value||0;ls.set('fc',C);TL().rr.stats()});

/* ================= SCOUTING: Scouting List ================= */
function verdictOf(p){const T=TL();const MY=T.MY;const tr=p.gp14>=2?p.fp14-p.fp:0,mn=p.gp14>=2?p.mpg14-p.mpg:0,pj=p.ppg-p.fp;const sched=p.gnx!=null?p.gnx:3.5;
 let sc=0;const why=[];if(tr>=3){sc+=1;why.push(`hot: ${sg(tr,1)} FP/G over the last 14 days`)}else if(tr<=-4){sc-=1;why.push(`cold: ${sg(tr,1)} FP/G over the last 14 days`)}
 if(mn>=3){sc+=1;why.push(`minutes up ${sg(mn,1)} a game`)}else if(mn<=-3){sc-=1;why.push(`minutes down ${sg(mn,1)} a game`)}
 if(pj>=2){sc+=.5;why.push(`projection (${f1(p.ppg)}) beats his season (${f1(p.fp)})`)}else if(pj<=-3){sc-=.5;why.push(`projection (${f1(p.ppg)}) is below his season (${f1(p.fp)})`)}
 if(p.inj==='O'){sc-=1.5;why.push('listed out')}else if(p.inj){sc-=.5;why.push(`listed ${p.inj}`)}
 if(sched>=4){sc+=.5;why.push(`${sched} games next week`)}else if(sched<=2){sc-=.5;why.push(`only ${sched} games next week`)}
 let v,c;if(p.own===MY){if(sc<=-1.5&&p.v<T.all.filter(q=>q.own===MY).sort((a,b)=>b.v-a.v)[9]?.v){v='Drop candidate';c='b'}else if(tr>=4&&pj<0){v='Sell high';c='y'}else{v='Hold';c='g'}}
 else if(p.own<=0){v=sc>=1.5?'Add now':sc>=.5?'Worth a look':'Pass for now';c=sc>=1.5?'g':sc>=.5?'y':''}else{v=sc>=1?'Buy':pj>=2&&tr<0?'Buy low':sc<=-1?'Pass':'Monitor';c=v.startsWith('Buy')?'g':v==='Pass'?'b':''}
 return{v,c,why}}
R.scout=function(){const T=TL(),el=$('#v-scout');const L=W.list().filter(x=>T.byId[x.id]);const q=ls.get('scq','');
 const res=q.length>=2?T.all.filter(p=>p.n.toLowerCase().includes(q.toLowerCase())).slice(0,8):[];
 const rep=x=>{const p=T.byId[x.id];const vd=verdictOf(p);const d=(k,l,fmt=f1)=>x[k]!=null&&p[k]!=null&&Math.abs(p[k]-x[k])>=.05?`${l} ${sg(p[k]-x[k],1)}`:'';const ch=[d('fp','FP/G'),d('fp14','L14'),d('mpg','MPG'),x.ros!=null&&p.ros!==x.ros?`rostered ${sg(p.ros-x.ros)}%`:'',x.own!==p.own?`now ${ownLbl(p)}`:''].filter(Boolean);
  return `<div class="zrep">${RR(p,{end:star(p.id)})}<div><span class="ztag ${vd.c}">${esc(vd.v)}</span><span class="small">${vd.why.length?esc(vd.why.join('; ')):'Nothing has moved much; steady.'}</span></div>
  <dl><dt>Health</dt><dd>${p.inj?`<span class="bad">${esc(p.inj)}</span>`:'No injury tag'}</dd>
  <dt>Role</dt><dd>${f1(p.mpg)} MPG season · ${p.gp14?f1(p.mpg14):'–'} last 14${p.mpg7?` · ${f1(p.mpg7)} last 7 (Dec 12)`:''}${p.gs!=null?` · ${f0(p.gs)} starts in ${p.gp} games`:''}</dd>
  <dt>Form</dt><dd>${f1(p.fp)} FP/G season · ${p.gp14?f1(p.fp14):'–'} last 14${p.l7?` · ${f1(p.l7)} last 7`:''}${p.l31?` · ${f1(p.l31)} last 31`:''}${p.ls?` · ${f1(p.ls)} last season`:''}</dd>
  <dt>Outlook</dt><dd>Yahoo projects ${p.ppg?f1(p.ppg):'–'} FP/G for ~${f0(p.pgp)} more games (${p.pfp||0} total). End of season ${f1(p.eos)}.${p.age?` Age ${p.age}.`:''}</dd>
  <dt>Schedule</dt><dd>${gtxt(p.g7)} games next 7 days · ${gtxt(p.gnx)} next week · ${gtxt(p.b2b)} back-to-backs in 14 days${partial(p.tm)?' (partly estimated)':''}</dd>
  <dt>Market</dt><dd>${p.ros}% rostered on Yahoo · ${ownLbl(p)}${p.ad?` · Yahoo-wide on Dec 12: ${p.ad[0]} adds, ${p.ad[1]} drops`:''}</dd>
  ${p.an?`<dt>Notes</dt><dd>${esc(p.an)} <span class="mute">(as of ${esc((EXT&&EXT.an)||'Dec 13')})</span></dd>`:''}
  <dt>Since added</dt><dd>${ch.length?esc(ch.join(' · ')):'No change yet'} <span class="mute">(added ${new Date(x.t).toLocaleDateString('en-US',{month:'short',day:'numeric'})}, data from ${esc(x.d||'then')})</span></dd></dl></div>`};
 el.innerHTML=head('Scouting list',`Players you're watching, with a fresh report every time the league data refreshes (last: ${esc(T.D.updated)}). Tap ★ anywhere, or ☆ Watch on a player card, to add someone.`)+
 `<div class="bar"><input type="search" id="scQ" placeholder="Add a player: type a name" value="${esc(q)}" aria-label="Find a player to watch"></div>${res.length?`<div class="zc">${res.map(p=>RR(p,{end:star(p.id),l3:`${ownLbl(p)} · ${f1(p.fp)} FP/G`})).join('')}</div>`:''}
 ${L.length?L.slice().reverse().map(rep).join(''):'<div class="zpend"><b>Your list is empty</b>Search above, or tap ★ next to any player in Waiver Wire, Trending or Crystal Ball.</div>'}
 ${note('Verdicts are rules of thumb from form, minutes, projection, health and schedule. The notes paragraph is the Dec 13 written outlook; last 7 / last 31 splits are a Dec 12 snapshot. Season, last-14, projection, health and rostered % update with every data refresh. Live daily news and rotation reports need a news feed; that part fills in once one is connected.')}`;
 const qi=$('#scQ');if(qi&&document.activeElement!==qi&&R.scout._f){qi.focus();qi.setSelectionRange(qi.value.length,qi.value.length)}};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='scQ'){ls.set('scq',e.target.value);R.scout._f=1;R.scout();R.scout._f=0}});

/* ================= SCOUTING: Trending ================= */
R.trend=function(){const T=TL(),MY=T.MY,el=$('#v-trend');const H=window.HIST;const P=T.all;
 const lst=(arr,val,sub)=>arr.map(p=>RR(p,{end:star(p.id),l3:`${val(p)} · ${ownLbl(p)} · ${p.ros}% rostered`,foot:sub?sub(p):''})).join('')||'<div class="mute small">Nobody fits right now.</div>';
 const withAd=P.filter(p=>p.ad);const adds=withAd.filter(p=>p.ad[0]>p.ad[1]).sort((a,b)=>(b.ad[0]-b.ad[1])-(a.ad[0]-a.ad[1])).slice(0,8);const drops=withAd.filter(p=>p.ad[1]>p.ad[0]).sort((a,b)=>(b.ad[1]-b.ad[0])-(a.ad[1]-a.ad[0])).slice(0,8);
 const cut=iso(addD(TODAY,-14)).replace(/-/g,'').slice(2);const lg={};if(H&&H.tx)H.tx.forEach(x=>{if(x[1]==='t'||x[0].slice(0,6)<cut)return;(x[2]||[]).forEach(a=>{if(typeof a!=='string')return;const id=+a.slice(1).split(':')[0];lg[id]=lg[id]||{a:0,d:0};lg[id][a[0]]++})});
 const lgA=Object.entries(lg).filter(([,v])=>v.a).sort((a,b)=>b[1].a-a[1].a).slice(0,6),lgD=Object.entries(lg).filter(([,v])=>v.d).sort((a,b)=>b[1].d-a[1].d).slice(0,6);
 const hot=P.filter(p=>p.gp14>=2&&p.trend>=4&&p.inj!=='O').sort((a,b)=>b.trend-a.trend).slice(0,8),cold=P.filter(p=>p.gp14>=2&&p.trend<=-4&&p.gp>=8).sort((a,b)=>a.trend-b.trend).slice(0,8);
 const minUp=P.filter(p=>p.gp14>=2&&p.mpg14-p.mpg>=3).sort((a,b)=>(b.mpg14-b.mpg)-(a.mpg14-a.mpg)).slice(0,8);
 const RU=X&&X.rumors?X.rumors:null,EL=X&&X.elig?X.elig:null;
 const findP=k=>P.find(p=>norm(p.n)===k);
 const rum=RU?RU.list.map(([k,nm,pc,txt])=>{const p=findP(k);const cant=EL&&EL.cant.includes(k);return{nm,p,pc:cant?0:pc,txt}}).sort((a,b)=>b.pc-a.pc):[];
 const eligRows=EL?P.filter(p=>p.own>0||p.ros>=50).map(p=>({p,k:norm(p.n)})).filter(x=>EL.cant.includes(x.k)||EL.wait.includes(x.k)||EL.veto.includes(x.k)):[];
 el.innerHTML=head('Trending players','Who\'s moving: form, minutes, adds and drops, and NBA trade buzz.')+
 `<div class="zgrid"><div>${zc('Hottest last 14 days','Biggest jump over season average.',lst(hot,p=>`<b class="good">${sg(p.trend,1)}</b> FP/G vs season`))}${zc('Minutes climbing','Last 14 days vs season.',lst(minUp,p=>`<b class="good">${sg(p.mpg14-p.mpg,1)}</b> MPG (${f1(p.mpg14)} now)`))}${zc('Cooling off','Biggest drop under season average.',lst(cold,p=>`<b class="bad">${sg(p.trend,1)}</b> FP/G vs season`))}</div>
 <div>${zc('Most added across Yahoo',`Net adds in all Yahoo leagues on ${esc((EXT&&EXT.tx)||'Dec 12')} (one-day snapshot).`,lst(adds,p=>`<b class="good">+${p.ad[0]-p.ad[1]}</b> net adds`))}${zc('Most dropped across Yahoo',`Net drops on ${esc((EXT&&EXT.tx)||'Dec 12')}.`,lst(drops,p=>`<b class="bad">−${p.ad[1]-p.ad[0]}</b> net drops`))}
 ${zc('Your league, last 14 days','Adds and drops in Long Island\'s Finest.',`<div class="pf-lbl">Added</div>${lgA.map(([id,v])=>`<div class="ztx"><span class="a">${v.a}×</span> ${pname(+id)}</div>`).join('')||'<div class="mute small">None</div>'}<div class="pf-lbl" style="margin-top:8px">Dropped</div>${lgD.map(([id,v])=>`<div class="ztx"><span class="d">${v.d}×</span> ${pname(+id)}</div>`).join('')||'<div class="mute small">None</div>'}`)}</div></div>
 ${zc('NBA trade watch',RU?`Players named in recent trade reporting. The percentage is ZenFantasy's estimate from how the report words it (shopped or available scores high, "not trading" scores low); it isn't betting odds. Source: <a href="${esc(RU.src.url)}" target="_blank" rel="noopener">${esc(RU.src.name)}</a>, ${esc(RU.src.date)}.`:'Loading…',
  rum.map(x=>`<div class="zrow"><div class="g"><b>${x.p?`<span class="pn" data-id="${x.p.id}">${esc(x.nm)}</span>`:esc(x.nm)}</b><small>${esc(x.txt)}${x.p?` · ${ownLbl(x.p)}`:''}</small></div><div class="v">${x.pc}%<small>est. traded</small></div>${x.p?star(x.p.id):''}</div>`).join(''))}
 ${eligRows.length?zc('Trade limits on relevant players',`From the <a href="${esc(EL.src.url)}" target="_blank" rel="noopener">${esc(EL.src.name)}</a>, ${esc(EL.src.date)}.`,eligRows.map(({p,k})=>`<div class="zrow"><div class="g"><b><span class="pn" data-id="${p.id}">${esc(p.n)}</span></b><small>${EL.cant.includes(k)?"Can't be traded this season":EL.wait.includes(k)?'Not tradable until Jan. 15':'Can block or veto a trade'} · ${ownLbl(p)}</small></div></div>`).join('')):''}
 ${note('Hot, cold and minutes lists update with every data refresh. Yahoo-wide adds and drops are a one-time Dec 12 pull; league moves come from the transaction log (through '+esc((H&&H.updated)||'the last refresh')+'). Trade buzz is a snapshot of the cited reports, not a live feed.')}`};

/* ================= SCOUTING: Crystal Ball ================= */
R.crystal=function(){const T=TL(),MY=T.MY,el=$('#v-crystal');const S=ls.get('cb',{m:'buy'});const mine=T.all.filter(p=>p.own===MY);
 let body='';
 if(S.m==='buy'){const C=T.all.filter(p=>p.own!==MY&&p.inj!=='O'&&p.ppg>0).map(p=>({p,g:addGain(p,MY)})).filter(x=>x.g>0).sort((a,b)=>b.g-a.g);
  const fa=C.filter(x=>x.p.own<=0).slice(0,8);const tr=C.filter(x=>x.p.own>0).slice(0,10).map(x=>{const pk=(T.findPacks(x.p.id)||[]).filter(k=>!k.over).sort((a,b)=>b.prob-a.prob)[0];return{...x,pk}});
  const base=T.ODDS[MY];const top5=[...fa.slice(0,3).map(x=>({...x,kind:'fa'})),...tr.filter(x=>x.pk&&x.pk.prob>=.3).slice(0,3).map(x=>({...x,kind:'tr'}))].map(x=>{const ms={...T.PROJ};if(x.kind==='fa')ms[MY]+=x.g;else Object.assign(ms,T.evalTrade(x.pk.tr).ms1);return{...x,o:oddsFor(ms,MY,2000).made}}).sort((a,b)=>b.o-a.o);
  body=zc('Biggest boost to your title chances','Each move run through 2,000 fresh season simulations.',`<div class="zrow"><div class="g"><b>Standing pat</b></div><div class="v">${pct(base)}<small>playoff odds</small></div></div>`+top5.map(x=>`<div class="zrow"><div class="g"><b>${x.kind==='fa'?'Add':'Trade for'} <span class="pn" data-id="${x.p.id}">${esc(x.p.n)}</span></b><small>${x.kind==='fa'?`free pickup · ${sg(x.g,1)} pts/wk`:`send ${x.pk.send.map(esc).join(' + ')} · ${Math.round(x.pk.prob*100)}% accept`}</small></div><div class="v ${x.o>base?'good':''}">${pct(x.o)}<small>${sg((x.o-base)*100,0)} pts</small></div>${star(x.p.id)}</div>`).join(''))+
   `<div class="zgrid"><div>${zc('Best free pickups','Added to your lineup in place of your weakest healthy player.',fa.map(x=>RR(x.p,{end:star(x.p.id),l3:`<b class="good">${sg(x.g,1)}</b> pts/wk · ${gtxt(x.p.g7)} games next 7d · ${ownLbl(x.p)}`})).join('')||'<div class="mute small">No free agent beats your roster right now.</div>')}</div>
   <div>${zc('Best trade targets','Most added value per week, with the likeliest package from your roster.',tr.map(x=>RR(x.p,{end:star(x.p.id),l3:`<b class="good">${sg(x.g,1)}</b> pts/wk · ${esc(tshort(x.p.own))}`,foot:x.pk?`Likeliest: send ${x.pk.send.map(esc).join(' + ')} · ${Math.round(x.pk.prob*100)}% · grade ${x.pk.g}`:'No package gets past 15% right now.'})).join(''))}</div></div>`+
   buyLists()}
 else{const contenders=Object.keys(T.TEAMS).map(Number).filter(t=>t!==MY).sort((a,b)=>T.ODDS[b]-T.ODDS[a]);const mode=(T.trade&&T.trade().mode)||'keeper';
  const sells=mine.filter(p=>p.gp>=3).map(p=>{let best=null;contenders.forEach(t=>{T.ownedPicks(t).filter(r=>T.pickRd(r)<=6).forEach(r=>{const tr={a:MY,b:t,ga:[p.id],gb:[],pa:[],pb:[r],mode};const e=T.evalTrade(tr);const val=pickLT(r);if(e.prob>=.4&&(!best||val>best.val||(val===best.val&&e.prob>best.e.prob)))best={tr,e,val,t,r}})});return{p,best}}).filter(x=>x.best).sort((a,b)=>(b.best.val-b.p.ltv)-(a.best.val-a.p.ltv)).slice(0,8);
  const young=[];mine.filter(p=>p.age&&p.age>=28).forEach(p=>{T.all.filter(q=>q.own>0&&q.own!==MY&&q.age&&q.age<=24&&q.ltv>p.ltv).forEach(q=>{const tr={a:MY,b:q.own,ga:[p.id],gb:[q.id],pa:[],pb:[],mode};const e=T.evalTrade(tr);if(e.prob>=.35)young.push({p,q,e,lt:q.ltv-p.ltv,st:e.dA*T.SEASON_WKS})})});young.sort((a,b)=>b.lt-a.lt);const yo=[],seen=new Set();young.forEach(x=>{if(seen.has(x.p.id)||seen.has('q'+x.q.id))return;seen.add(x.p.id);seen.add('q'+x.q.id);yo.push(x)});
  const ages=mine.filter(p=>p.age).sort((a,b)=>b.age-a.age);
  body=zc('Sell for draft picks','For each of your players: the best 2027 pick (round 1 to 6) a team would likely give, at a 40%+ chance. Contending teams pay most for points now.',sells.map(x=>{const b=x.best;return `<div class="zrow"><div class="g"><b><span class="pn" data-id="${x.p.id}">${esc(x.p.n)}</span> → ${esc(T.pickName(b.r,b.t))}</b><small>${esc(T.TEAMS[b.t].s)} (${pct(T.ODDS[b.t])} playoff odds) · ${Math.round(b.e.prob*100)}% accept · you ${sg(b.e.dA*T.SEASON_WKS,0)} pts this season${x.p.age?` · age ${x.p.age}`:''}</small></div><div class="v ${b.val>=x.p.ltv?'good':''}">${sg(b.val-x.p.ltv,1)}<small>keeper value</small></div></div>`}).join('')||'<div class="mute small">No pick deal gets to 40% right now.</div>')+
   zc('Swap older players for young keepers','1-for-1 deals that turn a player 28 or older into one 24 or younger with more long-term value, at a 35%+ chance.',yo.slice(0,8).map(x=>`<div class="zrow"><div class="g"><b><span class="pn" data-id="${x.p.id}">${esc(x.p.n)}</span> (${x.p.age}) → <span class="pn" data-id="${x.q.id}">${esc(x.q.n)}</span> (${x.q.age})</b><small>${esc(tshort(x.q.own))} · ${Math.round(x.e.prob*100)}% accept · ${sg(x.st,0)} pts this season</small></div><div class="v good">${sg(x.lt,1)}<small>keeper value</small></div>${star(x.q.id)}</div>`).join('')||'<div class="mute small">No young-player swap gets to 35% right now.</div>')+
   zc('Your roster by age','Who to move before value drops.',ages.map(p=>`<div class="zrow"><div class="g"><b><span class="pn" data-id="${p.id}">${esc(p.n)}</span></b><small>${f1(p.fp)} FP/G · keeper value ${f1(p.ltv)}</small></div><div class="v">${p.age}<small>age</small></div></div>`).join(''))+sellLists()}
 el.innerHTML=head('Crystal ball mode','The moves that add the most value, ranked. Buy to get better now, sell to cash in for picks or younger keepers.')+
 `<div class="bar"><div class="seg" id="cbMode"><button data-v="buy" class="${S.m==='buy'?'on':''}">Buy</button><button data-v="sell" class="${S.m==='sell'?'on':''}">Sell</button></div></div>${body}
 ${note('Weekly gains use each team\'s best lineup with blended season, recent and projected form. Acceptance uses the Trade Proposal model. Keeper value uses end-of-season FP/G, last season and an age curve (ages from Basketball Reference, Dec 18). Picks use your Trade Proposal pick setting.')}`};
function buyLists(){const T=TL(),MY=T.MY;const P=T.all;
 const buy=P.filter(p=>p.own>0&&p.own!==MY&&p.gp>=5&&p.inj!=='O'&&p.ppg>0&&p.avail>.6&&(p.ppg-p.fp>=1.5||(p.gp14>=2&&p.fp14<p.fp-4&&p.ppg>=p.fp))).sort((a,b)=>(b.ppg-Math.min(b.fp,b.gp14>=2?b.fp14:b.fp))-(a.ppg-Math.min(a.fp,a.gp14>=2?a.fp14:a.fp))).slice(0,6);
 const stash=P.filter(p=>p.own>0&&p.own!==MY&&p.inj==='O'&&p.ppg>=24&&p.pgp>=40).sort((a,b)=>b.pfp-a.pfp).slice(0,6);
 const r=(arr,l3)=>arr.map(p=>RR(p,{end:star(p.id),l3:l3(p)})).join('')||'<div class="mute small">Nobody fits right now.</div>';
 return `<div class="zgrid"><div>${zc('Buy low','Projected to beat what they\'ve done so far.',r(buy,p=>`season ${f1(p.fp)} → proj <b>${f1(p.ppg)}</b> · ${esc(tshort(p.own))}`))}</div><div>${zc('Injury stashes','Studs out now, projected for 40+ more games.',r(stash,p=>`<b>${p.pfp}</b> ROS pts · ${f1(p.ppg)} proj · ${esc(tshort(p.own))}`))}</div></div>`}
function sellLists(){const T=TL(),MY=T.MY;const sell=T.all.filter(p=>p.own===MY&&p.gp>=5&&((p.gp14>=2&&p.fp14-p.ppg>=3)||p.fp-p.ppg>=2.5)).sort((a,b)=>Math.max(b.fp14-b.ppg,b.fp-b.ppg)-Math.max(a.fp14-a.ppg,a.fp-a.ppg)).slice(0,6);
 return zc('Sell high','Your players running hotter than their projection.',sell.map(p=>RR(p,{l3:`season ${f1(p.fp)} · L14 ${p.gp14?f1(p.fp14):'–'} vs proj <b>${f1(p.ppg)}</b>`})).join('')||'<div class="mute small">Nobody on your roster is running hot right now.</div>')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#cbMode button');if(!b)return;ls.set('cb',{m:b.dataset.v});R.crystal()});

/* ---------- shared seg handler for waivers ---------- */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#v-waivers [data-zs] button');if(!b)return;const k=b.closest('[data-zs]').dataset.zs;const S=ls.get('ww',{who:'all',sort:'score'});S[k]=b.dataset.v;ls.set('ww',S);R.waivers()});

/* ---------- public ---------- */
window.ZP={views:VIEWS,render(v){if(!window.TL)return;ready.then(()=>{enrich();try{
  if(R[v])R[v]();else if(v==='stats')finderPanel();else if(v==='season')projAddon();
  window.PF&&PF.mountAll()}catch(err){console.error(err);const el=document.getElementById('v-'+v);if(el)el.insertAdjacentHTML('afterbegin','<p class="bad">This page hit an error. Reload to try again.</p>')}})},
 rerender(k){if(k==='waivers')R.waivers()},R};
})();
