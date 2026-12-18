// @ts-nocheck
/* The Burnout design engine, generated from the approved mockup by gen_site.py.
   Drawings, scroll scenes, quiz, offers and the programs, insights and about
   renderers. mountBurnout runs once per page load in the browser. */
export function mountBurnout(opts){
function alertBox(el,t){let p=el.querySelector('.ferr');if(!p){p=document.createElement('p');p.className='ferr m';el.querySelector('form').appendChild(p)}p.textContent=t}

{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), seg=(p,a,b)=>clamp((p-a)/(b-a)), ez=t=>t*t*(3-2*t);
const T=(el,s)=>{if(el&&!RM)el.style.transform=s};
const ARW='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
$$('.ar').forEach(a=>a.innerHTML=ARW);
const C={ink:'#141413',mute:'#5e5d59',oat:'#f0eee6',line:'#dddbd0',sig:'#ff5a36',butter:'#f6dc98',sky:'#8fb3e2',mint:'#ccded5',leaf:'#62ad6a',brick:'#d9694d',char:'#2a2927',sheet:'#efe6d8',graph:'#f4ede0',dotted:'#fbf6e8',grid:'#d5c9b6',speck:'#cfc4b1',pencil:'#1f1e1c',chalk:'#f1eadd',iv:'#faf9f5'};

/* ---------- nav and footer ---------- */
const navHTML='<div class="pg"><a class="wm" href="/">Marin Lazic</a><nav class="nl" aria-label="Main"><a href="/library">Programs</a><a href="/executive-health-performance">Coaching</a><a href="/pricing">Pricing</a><a href="/corporate-health-performance">Corporate</a><a href="/resources">Resources</a><details class="nmore"><summary><span class="dk">More</span><span class="mb">Menu</span></summary><div class="nmenu"><a class="mo" href="/library">Programs</a><a class="mo" href="/executive-health-performance">Coaching</a><a class="mo" href="/pricing">Pricing</a><a class="mo" href="/corporate-health-performance">Corporate</a><a class="mo" href="/resources">Resources</a><a href="/about">About</a><a href="/insights">Insights</a><a href="/speaking">Speaking</a><a href="/#contact">Contact</a><a href="/apply">Apply for coaching</a></div></details><a class="btn" href="/assessment">Take the assessment <i class="ar">'+ARW+'</i></a></nav></div>';
$$('[data-nav]').forEach(n=>n.innerHTML=navHTML);
const foot='<div class="pg"><div class="fg2"><div><a class="wm" href="/">Marin Lazic</a><p style="margin-top:12px;max-width:380px">Health and performance coaching in Sydney and online. Marin Lazic, ASCA Level 2 Strength and Conditioning Coach.</p></div><ul class="flinks"><li><a href="/assessment">Performance Assessment<span>Free</span></a></li><li><a href="/library">Program library<span>Buy one</span></a></li><li><a href="/apply">Coaching<span>Apply</span></a></li><li><a href="/pricing">Pricing<span>Four ways in</span></a></li><li><a href="/gift">Gift vouchers<span>Christmas</span></a></li><li><a href="/corporate-health-performance">Corporate<span>For teams</span></a></li><li><a href="/resources">Resources<span>Guides</span></a></li><li><a href="/insights">Insights<span>Articles</span></a></li><li><a href="/speaking">Speaking<span>Enquire</span></a></li><li><a href="/about">About<span>Marin</span></a></li><li><a href="/#contact">Contact<span>Email</span></a></li></ul></div><div class="fbot"><div class="fsoc"><a href="https://www.instagram.com/marinLazic">Instagram</a><a href="https://www.linkedin.com/in/marinlazic">LinkedIn</a><a href="https://www.youtube.com/@MarinLazic">YouTube</a><a href="https://x.com/marinlazic">X</a><a href="https://marinlazic.substack.com/">Substack</a></div><p><a href="/privacy">Privacy</a> · © 2026 Marin Lazic</p></div></div>';
$$('[data-foot]').forEach(f=>f.innerHTML=foot);

/* ---------- drawing kit: thin line, round ends, shapes filled with the colour behind ---------- */
const L=(st,w=3)=>`fill="none" stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" class="dl"`;
const F=(st,f,w=3)=>`fill="${f}" stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" class="dl"`;
const measure=(y,x1,x2,st)=>`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" ${L(st,1.6)}/><line x1="${x1}" y1="${y-8}" x2="${x1}" y2="${y+8}" ${L(st,1.6)}/><line x1="${x2}" y1="${y-8}" x2="${x2}" y2="${y+8}" ${L(st,1.6)}/>`;
const D={
 rack:(st,f)=>{let o=`<line x1="-140" y1="-190" x2="-140" y2="170" ${L(st)}/><line x1="140" y1="-190" x2="140" y2="170" ${L(st)}/><line x1="-150" y1="-190" x2="150" y2="-190" ${L(st)}/><line x1="-190" y1="170" x2="190" y2="170" ${L(st)}/>`;
  for(let y=-150;y<150;y+=26)o+=`<circle cx="-140" cy="${y}" r="3" fill="${st}"/><circle cx="140" cy="${y}" r="3" fill="${st}"/>`;
  o+=`<path d="M -140 -40 h -16 v 20" ${L(st)}/><path d="M 140 -40 h 16 v 20" ${L(st)}/><g class="barbell"><line x1="-230" y1="-34" x2="230" y2="-34" ${L(st)}/>`;
  for(const[x,w,h]of[[-218,22,120],[-196,16,90],[196,22,120],[180,16,90]])o+=`<rect x="${x}" y="${-34-h/2}" width="${w}" height="${h}" rx="3" ${F(st,f)}/>`;
  return o+`</g>${measure(210,-190,190,st)}`},
 kb:(st,f)=>`<path d="M -70 -20 C -76 -160 76 -160 70 -20" ${L(st,10)}/><path d="M -70 -20 C -76 -160 76 -160 70 -20" fill="none" stroke="${f}" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="50" r="110" ${F(st,f)}/><line x1="-70" y1="148" x2="70" y2="148" ${L(st)}/>${measure(196,-110,110,st)}`,
 watch:(st,f)=>{let o=`<rect x="-18" y="-128" width="36" height="26" rx="4" ${F(st,f)}/><line x1="78" y1="-78" x2="98" y2="-98" ${L(st)}/><circle cx="0" cy="20" r="120" ${F(st,f)}/>`;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;o+=`<line x1="${(100*Math.sin(a)).toFixed(1)}" y1="${(20-100*Math.cos(a)).toFixed(1)}" x2="${(112*Math.sin(a)).toFixed(1)}" y2="${(20-112*Math.cos(a)).toFixed(1)}" ${L(st,2)}/>`}
  return o+`<g class="sweep"><line x1="0" y1="20" x2="58" y2="-46" ${L(st)}/><circle cx="58" cy="-46" r="8" fill="${C.sig}"/></g><circle cx="0" cy="20" r="6" fill="${st}"/>${measure(180,-120,120,st)}`},
 bed:(st,f,moon=true)=>`<rect x="-190" y="-70" width="26" height="170" rx="6" ${F(st,f)}/><rect x="-164" y="10" width="350" height="64" rx="8" ${F(st,f)}/><ellipse cx="-110" cy="-4" rx="44" ry="16" ${F(st,f)}/><path d="M -40 10 C 20 -20 120 -20 186 10" ${L(st,2)}/><line x1="-150" y1="74" x2="-150" y2="104" ${L(st)}/><line x1="172" y1="74" x2="172" y2="104" ${L(st)}/>${moon?`<circle class="bob" cx="120" cy="-150" r="28" fill="${C.sig}"/>`:''}${measure(150,-190,186,st)}`,
 phone:(st,f)=>{let o=`<rect x="-100" y="-190" width="200" height="380" rx="24" ${F(st,f)}/><line x1="-24" y1="-168" x2="24" y2="-168" ${L(st)}/>`;
  [120,90,130,70].forEach((w,i)=>o+=`<line x1="-70" y1="${-120+i*34}" x2="${-70+w}" y2="${-120+i*34}" ${L(st,2.4)}/>`);
  [40,60,52,84,100].forEach((h,i)=>o+=`<rect x="${-70+i*30}" y="${150-h}" width="20" height="${h}" fill="${i==4?C.sig:f}" stroke="${st}" stroke-width="2" class="${i==4?'':'dl'}"/>`);
  return o+measure(232,-100,100,st)},
 week:(st,f)=>{let o=`<rect x="-230" y="-150" width="460" height="300" rx="8" ${F(st,f)}/><line x1="-230" y1="-110" x2="230" y2="-110" ${L(st,2)}/>`;
  for(let i=1;i<7;i++)o+=`<line x1="${-230+i*65.7}" y1="-150" x2="${-230+i*65.7}" y2="150" ${L(st,1.4)}/>`;
  for(let i=0;i<7;i++)o+=`<circle cx="${-197+i*65.7}" cy="-130" r="4" fill="${st}"/>`;
  const work=[0,1,2,3,4], tr=[0,2,4], rec=[1,3,5];
  work.forEach(i=>o+=`<rect x="${-222+i*65.7}" y="-96" width="50" height="96" rx="4" fill="none" stroke="${st}" stroke-width="2" stroke-dasharray="5 5"/>`);
  tr.forEach(i=>o+=`<rect class="bob" x="${-222+i*65.7}" y="12" width="50" height="40" rx="4" fill="${C.sig}"/>`);
  rec.forEach(i=>o+=`<rect x="${-222+i*65.7}" y="64" width="50" height="34" rx="4" ${F(st,f,2)}/>`);
  return o+measure(196,-230,230,st)},
 plane:(st,f)=>`<path d="M -220 10 L 150 -10 C 200 -12, 230 0, 228 12 C 226 24, 200 30, 150 28 L -220 22 Z" ${F(st,f)}/><path d="M -20 12 L -110 140 L -60 140 L 60 20" ${F(st,f)}/><path d="M -20 0 L -90 -110 L -46 -110 L 50 -2" ${F(st,f)}/><path d="M -190 12 L -232 -62 L -200 -62 L -150 8" ${F(st,f)}/><circle cx="120" cy="8" r="5" fill="${st}"/><circle cx="90" cy="8" r="5" fill="${st}"/><circle cx="60" cy="8" r="5" fill="${st}"/><path d="M -240 -150 Q 0 -230 240 -150" ${L(st,1.6)} stroke-dasharray="2 10"/><circle cx="240" cy="-150" r="9" fill="${C.sig}"/>${measure(200,-220,228,st)}`,
 radar:(st,f)=>{const V=[58,44,82,70,63,39];let o='';for(const r of[60,120,180])o+=`<polygon points="${[0,1,2,3,4,5].map(i=>{const a=(-90+i*60)*Math.PI/180;return(r*Math.cos(a)).toFixed(1)+','+(r*Math.sin(a)).toFixed(1)}).join(' ')}" ${L(st,1.6)}/>`;
  for(let i=0;i<6;i++){const a=(-90+i*60)*Math.PI/180;o+=`<line x1="0" y1="0" x2="${(180*Math.cos(a)).toFixed(1)}" y2="${(180*Math.sin(a)).toFixed(1)}" ${L(st,1.2)}/>`}
  o+=`<polygon points="${V.map((v,i)=>{const a=(-90+i*60)*Math.PI/180;return(1.8*v*Math.cos(a)).toFixed(1)+','+(1.8*v*Math.sin(a)).toFixed(1)}).join(' ')}" ${F(st,f)} fill-opacity=".92"/>`;
  const a=(-90+300)*Math.PI/180;return o+`<circle cx="${(70.2*Math.cos(a)).toFixed(1)}" cy="${(70.2*Math.sin(a)).toFixed(1)}" r="10" fill="${C.sig}"/>`},
 roll:(st,f)=>`<rect x="-200" y="-50" width="400" height="100" rx="50" ${F(st,f)}/><ellipse cx="150" cy="0" rx="30" ry="50" ${F(st,f)}/><ellipse cx="150" cy="0" rx="10" ry="18" ${L(st,2)}/><path d="M -150 -50 v 100 M -100 -50 v 100 M -50 -50 v 100 M 0 -50 v 100 M 50 -50 v 100" ${L(st,1.4)}/><circle cx="-180" cy="-110" r="12" fill="${C.sig}"/>${measure(130,-200,200,st)}`,
 spark:(st,f)=>`<polygon points="30,-190 -110,20 -10,20 -40,190 110,-30 10,-30" ${F(st,f)}/><circle cx="30" cy="-190" r="10" fill="${C.sig}"/>${measure(230,-110,110,st)}`,
 heart:(st,f)=>`<rect x="-220" y="-130" width="440" height="260" rx="10" ${F(st,f)}/><path d="M -200 20 H -90 L -60 -40 L -20 90 L 20 -100 L 50 20 H 200" ${L(st,3.5)}/><circle cx="20" cy="-100" r="10" fill="${C.sig}"/>${measure(180,-220,220,st)}`,
 clock:(st,f)=>{let o=`<circle cx="0" cy="0" r="150" ${F(st,f)}/>`;for(let i=0;i<12;i++){const a=i*Math.PI/6;o+=`<line x1="${(124*Math.sin(a)).toFixed(1)}" y1="${(-124*Math.cos(a)).toFixed(1)}" x2="${(138*Math.sin(a)).toFixed(1)}" y2="${(-138*Math.cos(a)).toFixed(1)}" ${L(st,2.4)}/>`}
  return o+`<line x1="0" y1="0" x2="${(70*Math.sin(Math.PI/3)).toFixed(1)}" y2="${(-70*Math.cos(Math.PI/3)).toFixed(1)}" ${L(st,4)}/><line x1="0" y1="0" x2="0" y2="-110" ${L(st,3)}/><circle cx="0" cy="0" r="7" fill="${C.sig}"/>${measure(200,-150,150,st)}`},
 wave:(st,f)=>`<path d="M -260 140 C -230 40, -150 -60, -30 -80 C 70 -96, 150 -50, 150 0 C 150 40, 100 50, 84 22 C 72 0, 92 -20, 112 -6" ${F(st,f)}/><path d="M -260 140 C -230 40, -150 -60, -30 -80 C 70 -96, 150 -50, 150 0 L 260 60 L 260 140 Z" fill="${f}" stroke="none"/><path d="M -260 140 C -230 40, -150 -60, -30 -80 C 70 -96, 150 -50, 150 0 C 150 40, 100 50, 84 22 C 72 0, 92 -20, 112 -6" ${L(st)}/><path d="M 150 0 C 190 30, 230 50, 260 60" ${L(st)}/><path d="M -200 60 C -150 20, -90 -10, -20 -20 M -170 110 C -110 70, -50 50, 20 46" ${L(st,1.6)}/><circle cx="-30" cy="-80" r="9" fill="${C.sig}"/>`,
 bars:(st,f,a,b,mx)=>{const H=300,ha=H*a/mx,hb=H*b/mx;return `<line x1="-200" y1="150" x2="200" y2="150" ${L(st,2)}/><rect class="grow" x="-150" y="${150-ha}" width="110" height="${ha}" fill="${f}" stroke="${st}" stroke-width="3"/><rect class="grow" x="30" y="${150-hb}" width="110" height="${hb}" fill="${C.sig}" stroke="${st}" stroke-width="3"/><text x="-95" y="${140-ha}" text-anchor="middle" font-family="Inter" font-size="22" font-weight="600" fill="${st}">${a}</text><text x="85" y="${140-hb}" text-anchor="middle" font-family="Inter" font-size="22" font-weight="600" fill="${st}">${b}</text>`},
 rise:(st,f)=>{const pts=[[-210,110],[-150,92],[-90,70],[-40,52],[10,30],[70,6],[120,-14],[170,-46],[210,-70]];let o=`<path d="M ${pts.map(p=>p.join(' ')).join(' L ')}" ${L(st,3.5)}/>`;pts.slice(0,-1).forEach(p=>o+=`<circle cx="${p[0]}" cy="${p[1]}" r="5" ${F(st,f,2)}/>`);return o+`<circle cx="210" cy="-70" r="10" fill="${C.sig}"/>`},
};
/* new line drawings: an empty battery, a pulled plug, a falling line */
D.battery=(st,f)=>`<rect x="-180" y="-96" width="330" height="192" rx="20" ${F(st,f)}/><rect x="150" y="-38" width="30" height="76" rx="8" ${F(st,f)}/><rect x="-154" y="-70" width="58" height="140" rx="10" fill="${C.sig}"/><line x1="-70" y1="-70" x2="-70" y2="70" ${L(st,1.6)} stroke-dasharray="2 10"/><line x1="10" y1="-70" x2="10" y2="70" ${L(st,1.6)} stroke-dasharray="2 10"/><line x1="90" y1="-70" x2="90" y2="70" ${L(st,1.6)} stroke-dasharray="2 10"/>${measure(150,-180,150,st)}`;
D.plug=(st,f)=>`<rect x="70" y="-120" width="150" height="240" rx="18" ${F(st,f)}/><rect x="112" y="-46" width="14" height="34" rx="5" fill="${st}"/><rect x="164" y="-46" width="14" height="34" rx="5" fill="${st}"/><rect x="-170" y="-64" width="120" height="128" rx="16" ${F(st,f)}/><line x1="-50" y1="-28" x2="-6" y2="-28" ${L(st,6)}/><line x1="-50" y1="28" x2="-6" y2="28" ${L(st,6)}/><path d="M -170 0 C -230 0 -220 110 -270 150" ${L(st)}/><circle cx="32" cy="0" r="10" fill="${C.sig}"/>`;
D.fall=(st,f)=>{const pts=[[-210,-90],[-150,-84],[-90,-60],[-40,-50],[10,-20],[70,10],[120,30],[170,70],[210,96]];let o=`<path d="M ${pts.map(p=>p.join(' ')).join(' L ')}" ${L(st,3.5)}/>`;pts.slice(0,-1).forEach(p=>o+=`<circle cx="${p[0]}" cy="${p[1]}" r="5" ${F(st,f,2)}/>`);return o+`<circle cx="210" cy="96" r="10" fill="${C.sig}"/>${measure(150,-210,210,st)}`};

const dots=(x,y,w,h,id)=>`<defs><pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.5" fill="${C.speck}"/></pattern></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.dotted}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`;
const graph=(x,y,w,h,id)=>`<defs><pattern id="${id}" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="${C.grid}" stroke-width="1.1"/></pattern></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.graph}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`;
let uid=0;const U=p=>p+(++uid);
const img=(src,x,y,w,h)=>`<image href="/images/burnout/${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
const art=(name,x,y,s,st,f,...a)=>`<g transform="translate(${x} ${y}) scale(${s})">${D[name](st,f,...a)}</g>`;
/* three layouts from the brand book. Layers carry data-z so they move at different depths. */
function collage(o){
 const{W,H}=o, col=C[o.col||'butter'];
 let g='',d='';
 if(o.lay==='A'){ // drawing on a flat colour, graph paper and a photo along the bottom
  const sp=Math.round(H*.72); g+=`<g data-z="-.5"><rect width="${W}" height="${sp}" fill="${col}"/>${graph(0,sp,o.photo?W*.55:W,H-sp,U('g'))}${o.photo?img(o.photo,W*.55,sp,W*.45,H-sp):''}</g>`;
  d=art(o.draw,W/2,sp/2+6,o.s||Math.min(W,sp)/520,C.pencil,col,...(o.args||[]));
 }else if(o.lay==='B'){ // drawing on a paper sheet over dot paper and a colour, photo top right
  g+=`<g data-z="-.6">${dots(0,0,W,H,U('d'))}<rect width="${Math.round(W*.36)}" height="${H}" fill="${col}"/>${o.photo?img(o.photo,W*.6,0,W*.4,H*.3):''}</g>`;
  g+=`<g data-z="-.2"><rect x="${W*.12}" y="${H*.2}" width="${W*.76}" height="${H*.66}" fill="${C.sheet}" stroke="${C.pencil}" stroke-width="1.6"/></g>`;
  d=art(o.draw,W/2,H*.53,o.s||Math.min(W*.76,H*.66)/560,C.pencil,C.sheet,...(o.args||[]));
 }else{ // C: light line on a dark field, colour band and photo on the left
  const band=Math.round(W*.24); g+=`<g data-z="-.5"><rect width="${W}" height="${H}" fill="${C.char}"/><rect width="${band}" height="${o.photo?H*.62:H}" fill="${col}"/>${o.photo?img(o.photo,0,H*.62,band,H*.38):''}</g>`;
  d=art(o.draw,band+(W-band)/2,H/2,o.s||Math.min(W-band,H)/520,C.chalk,C.char,...(o.args||[]));
 }
 return `<svg class="pic" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.alt||''}">${g}<g data-z=".35">${d}</g></svg>`;
}
/* the wide home picture: training, sleep and recovery as one strip */
function heroStrip(W,H){
 const a=W*.34,b=W*.24,c=W-a-b, sp=Math.round(H*.7);
 let s=`<svg class="pic" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Three drawings for training, sleep and recovery: a squat rack with a loaded bar, a bed under the moon, and a load line on graph paper.">`;
 s+=`<g data-k="a" data-z="-.4"><rect width="${a}" height="${sp}" fill="${C.butter}"/>${graph(0,sp,a,H-sp,U('g'))}</g>`;
 s+=`<g data-k="b" data-z="-.7"><rect x="${a}" width="${b}" height="${H}" fill="${C.char}"/></g>`;
 s+=`<g data-k="c" data-z="-.3">${dots(a+b,0,c,H,U('d'))}<rect x="${a+b+c*.56}" y="0" width="${c*.44}" height="${H*.46}" fill="${C.sky}"/>${img('trap.webp',a+b+c*.56,H*.46,c*.44,H*.54)}</g>`;
 s+=`<g data-k="d" data-z="-.1"><rect x="${a+b+c*.06}" y="${H*.14}" width="${c*.46}" height="${H*.72}" fill="${C.sheet}" stroke="${C.pencil}" stroke-width="2"/></g>`;
 s+=`<g data-z=".3">${art('rack',a/2,sp/2+10,sp/470,C.pencil,C.butter)}${art('bed',a+b/2,H*.52,b/430,C.chalk,C.char)}${art('rise',a+b+c*.29,H*.5,c*.46/480,C.pencil,C.sheet)}</g></svg>`;
 return s;
}
/* picture recipes, each one new */
const PIC={
 hero:(w,h)=>heroStrip(w,h),
 tri:(w,h)=>collage({W:w,H:h,lay:'B',draw:'bed',col:'butter',alt:'A bed under the moon on a sheet of paper'}),
 rackcard:(w,h)=>collage({W:w,H:h,lay:'A',draw:'rack',col:'butter',photo:'trap.webp',alt:'A squat rack drawn on butter yellow'}),
 yearcard:(w,h)=>collage({W:w,H:h,lay:'B',draw:'rise',col:'sky',alt:'A load line rising across a sheet of paper'}),
 radarcard:(w,h)=>collage({W:w,H:h,lay:'C',draw:'radar',col:'mint',alt:'A six point radar drawn in light line on a dark field'}),
 wavecard:(w,h)=>collage({W:w,H:h,lay:'A',draw:'wave',col:'sky',photo:'ice.webp',alt:'A breaking wave drawn on sky blue'}),
 radar:(w,h)=>collage({W:w,H:h,lay:'B',draw:'radar',col:'sky',alt:'A six point radar on a sheet of paper'}),
 phone:(w,h)=>collage({W:w,H:h,lay:'A',draw:'phone',col:'butter',photo:'trap.webp',alt:'A phone with a program and a bar chart'}),
 week:(w,h)=>collage({W:w,H:h,lay:'C',draw:'week',col:'mint',alt:'A week planner with training blocks between work blocks'}),
 bars:(w,h,el)=>collage({W:w,H:h,lay:'A',draw:'bars',col:['sky','butter','mint'][(+el.dataset.a)%3],args:[+el.dataset.a,+el.dataset.b,+el.dataset.max],s:h*.72/420,alt:`Two bars to scale, ${el.dataset.a} and ${el.dataset.b}`}),
 guide:(w,h)=>collage({W:w,H:h,lay:'C',draw:'wave',col:'mint',photo:'ice.webp',alt:'A breaking wave in light line on a dark field'}),
 kb:(w,h)=>collage({W:w,H:h,lay:'A',draw:'kb',col:'butter',photo:'trap.webp',alt:'A kettlebell drawn on butter yellow'}),
 bed:(w,h)=>collage({W:w,H:h,lay:'C',draw:'bed',col:'sky',alt:'A bed under the moon in light line'}),
 roll:(w,h)=>collage({W:w,H:h,lay:'B',draw:'roll',col:'mint',alt:'A foam roller on a sheet of paper'}),
 rack:(w,h)=>collage({W:w,H:h,lay:'A',draw:'rack',col:'butter',photo:'trap.webp',alt:'A squat rack with a loaded bar'}),
 watch:(w,h)=>collage({W:w,H:h,lay:'B',draw:'watch',col:'sky',alt:'A stopwatch on a sheet of paper'}),
 bedc:(w,h)=>collage({W:w,H:h,lay:'C',draw:'bed',col:'mint',photo:'pool.webp',alt:'A bed under the moon in light line on a dark field'}),
 plane:(w,h)=>collage({W:w,H:h,lay:'A',draw:'plane',col:'sky',alt:'A plane flying a dotted route'}),
 week2:(w,h)=>collage({W:w,H:h,lay:'B',draw:'week',col:'butter',photo:'desk.webp',alt:'A week planner with training blocks'}),
 radar2:(w,h)=>collage({W:w,H:h,lay:'C',draw:'radar',col:'butter',alt:'A six point radar in light line'}),
 radarhero:(w,h)=>collage({W:w,H:h,lay:'A',draw:'radar',col:'mint',photo:'desk.webp',alt:'A six point radar on mint green'}),
 phone2:(w,h)=>collage({W:w,H:h,lay:'B',draw:'phone',col:'mint',alt:'A phone with a program'}),
 week3:(w,h)=>collage({W:w,H:h,lay:'A',draw:'week',col:'sky',photo:'desk.webp',alt:'A week planner'}),
 guide2:(w,h)=>collage({W:w,H:h,lay:'C',draw:'wave',col:'butter',alt:'A breaking wave in light line'}),
 guide3:(w,h)=>collage({W:w,H:h,lay:'B',draw:'wave',col:'mint',photo:'ice.webp',alt:'A breaking wave on a sheet of paper'}),
 spark:(w,h)=>collage({W:w,H:h,lay:'A',draw:'spark',col:'butter',alt:'A lightning bolt'}),
 roll2:(w,h)=>collage({W:w,H:h,lay:'B',draw:'roll',col:'sky',alt:'A foam roller'}),
 heart:(w,h)=>collage({W:w,H:h,lay:'A',draw:'heart',col:'mint',photo:'pool.webp',alt:'A heart rate line'}),
 clock:(w,h)=>collage({W:w,H:h,lay:'C',draw:'clock',col:'sky',alt:'A clock at 2am in light line'}),
 clock2:(w,h)=>collage({W:w,H:h,lay:'C',draw:'clock',col:'butter',alt:'A clock at 2am in light line'}),
 radar3:(w,h)=>collage({W:w,H:h,lay:'A',draw:'radar',col:'mint',photo:'desk.webp',alt:'A six point radar on mint green'}),
 phone3:(w,h)=>collage({W:w,H:h,lay:'B',draw:'phone',col:'butter',alt:'A phone with a program'}),
 kb2:(w,h)=>collage({W:w,H:h,lay:'A',draw:'kb',col:'butter',alt:'A kettlebell'}),
 battery:(w,h)=>collage({W:w,H:h,lay:'A',draw:'battery',col:'butter',alt:'A battery with one bar left'}),
 plug:(w,h)=>collage({W:w,H:h,lay:'B',draw:'plug',col:'sky',alt:'A plug pulled out of its socket'}),
 fall:(w,h)=>collage({W:w,H:h,lay:'C',draw:'fall',col:'mint',alt:'A line falling across the page'}),
 waveg:(w,h)=>collage({W:w,H:h,lay:'A',draw:'wave',col:'sky',alt:'A breaking wave'}),
 weekg:(w,h)=>collage({W:w,H:h,lay:'B',draw:'week',col:'butter',alt:'A week planner'}),
 phoneg:(w,h)=>collage({W:w,H:h,lay:'A',draw:'phone',col:'mint',alt:'A phone with a program'}),
 rackg:(w,h)=>collage({W:w,H:h,lay:'C',draw:'rack',col:'butter',alt:'A squat rack'}),
 radarg:(w,h)=>collage({W:w,H:h,lay:'B',draw:'radar',col:'sky',alt:'A team radar'}),
 bed2:(w,h)=>collage({W:w,H:h,lay:'C',draw:'bed',col:'sky',alt:'A bed under the moon'}),
 rise2:(w,h)=>collage({W:w,H:h,lay:'A',draw:'rise',col:'mint',alt:'A load line rising'}),
 roll3:(w,h)=>collage({W:w,H:h,lay:'B',draw:'roll',col:'butter',alt:'A foam roller'}),
};
$$('[data-pic]').forEach(el=>{const w=+el.dataset.w,h=+el.dataset.h;el.innerHTML=PIC[el.dataset.pic](w,h,el)});

/* big objects that sit in front of words */
const OBJ={
 rack:()=>art('rack',0,40,1.5,C.pencil,C.butter),
 night:()=>`<g>${art('bed',0,40,1.15,C.chalk,C.char,false)}</g><circle class="moon" cx="330" cy="-200" r="54" fill="${C.sig}"/>`,
 wave:()=>`<g class="wv">${art('wave',0,0,2.3,C.pencil,C.mint)}<rect x="-640" y="320" width="1280" height="700" fill="${C.mint}"/><line x1="-640" y1="321" x2="640" y2="321" stroke="${C.mint}" stroke-width="4"/></g>`,
};
$$('[data-obj]').forEach(el=>el.innerHTML=OBJ[el.dataset.obj]());

/* social cards, drawn */
const CARD={
 igkb:()=>`<svg viewBox="0 0 400 500" aria-hidden="true"><rect width="400" height="500" fill="${C.butter}"/>${graph(0,380,400,120,U('g'))}</svg><p class="w" style="top:9%;font-size:15cqw">Get stronger<br>for years.</p><svg viewBox="0 0 400 500" aria-hidden="true">${art('kb',200,262,.72,C.pencil,C.butter)}</svg><p class="tg">marinlazic.com</p>`,
 storywave:()=>`<svg viewBox="0 0 360 640" aria-hidden="true"><rect width="360" height="640" fill="${C.sky}"/></svg><p class="w" style="top:30%;font-size:27cqw">Recover.</p><svg viewBox="0 0 360 640" aria-hidden="true">${art('wave',150,420,.95,C.pencil,C.mint)}<rect x="-20" y="552" width="400" height="120" fill="${C.mint}"/></svg><p class="tg" style="bottom:auto;top:5%">The Recovery Guide</p>`,
 lichart:()=>`<svg viewBox="0 0 573 300" aria-hidden="true"><rect width="573" height="300" fill="${C.oat}"/></svg><p class="w" style="top:9%;left:6%;right:auto;text-align:left;font-size:6.6cqw">You don't get an off season.</p><svg class="lic" viewBox="0 0 573 300" aria-hidden="true"></svg><p class="tg">Performance coaching for founders, CEOs and business owners.</p>`,
 ssname:()=>`<svg viewBox="0 0 640 360" aria-hidden="true">${dots(0,0,640,360,U('d'))}<rect x="380" width="260" height="360" fill="${C.mint}"/></svg><p class="w" style="top:28%;font-size:15cqw">Marin Lazic</p><svg viewBox="0 0 640 360" aria-hidden="true">${art('rack',320,188,.62,C.pencil,C.mint)}</svg><p class="tg">Substack</p>`,
 ytwatch:()=>`<svg viewBox="0 0 640 360" aria-hidden="true"><rect width="640" height="360" fill="${C.char}"/><rect width="150" height="360" fill="${C.sky}"/></svg><p class="w" style="top:12%;left:28%;right:4%;text-align:left;color:${C.chalk};font-size:11cqw">Fresh,<br>not fried.</p><svg viewBox="0 0 640 360" aria-hidden="true">${art('watch',470,190,.62,C.chalk,C.char)}</svg><p class="tg" style="color:${C.chalk};left:27%">YouTube</p>`,
};
$$('[data-card]').forEach(el=>el.innerHTML=CARD[el.dataset.card]());

/* ---------- charts, drawn to the Chart component ---------- */
const smooth=p=>{const k=1/6;let d='M'+p[0][0].toFixed(1)+' '+p[0][1].toFixed(1);for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=' C'+(b[0]+(c[0]-a[0])*k).toFixed(1)+' '+(b[1]+(c[1]-a[1])*k).toFixed(1)+','+(c[0]-(e[0]-b[0])*k).toFixed(1)+' '+(c[1]-(e[1]-b[1])*k).toFixed(1)+','+c[0].toFixed(1)+' '+c[1].toFixed(1)}return d};
function seasonSVG(svg,W=1220,Hh=430,mini=false){
 const X0=40,X1=W-40,Y0=Hh-50,Y1=70,T0=2023,T1=2028.8,x=t=>X0+((t-T0)/(T1-T0))*(X1-X0),y=q=>Y0-q*(Y0-Y1);
 const past=[[2023.0,.34],[2023.3,.6],[2023.55,.96],[2023.72,.34],[2023.95,.62],[2024.12,.92],[2024.24,.5],[2024.42,.72],[2024.6,1],[2024.8,.24],[2025.1,.5],[2025.35,.74],[2025.55,.95],[2025.74,.3]];
 const future=[[2025.74,.3],[2026.15,.52],[2026.5,.42],[2027.0,.64],[2027.35,.5],[2027.9,.78],[2028.2,.7],[2028.55,1]];
 const peaks=[[2023.55,.96,'Fukuoka','2023'],[2024.12,.92,'Doha','2024'],[2024.6,1,'Paris','2024'],[2025.55,.95,'Singapore','2025'],[2028.55,1,'LA','2028']];
 const you=[];for(let i=0;i<=57;i++)you.push([T0+i*.1,.86+.022*Math.sin(i*1.7)+.014*Math.sin(i*4.1)]);
 const px=a=>a.map(p=>[x(p[0]),y(p[1])]);
 let s='';
 if(!mini){[2023,2024,2025,2026,2027,2028].forEach(yr=>s+=`<line x1="${x(yr)}" x2="${x(yr)}" y1="${Y1-30}" y2="${Y0+14}" stroke="${C.line}"/><text x="${x(yr)+8}" y="${Y0+36}" font-family="Inter" font-size="13" fill="${C.mute}">${yr}</text>`);}
 s+=`<line x1="${X0}" x2="${X1}" y1="${Y0+14}" y2="${Y0+14}" stroke="${C.ink}"/>`;
 s+=`<path class="cl you" d="${smooth(px(you))}" fill="none" stroke="${C.sig}" stroke-width="3" stroke-linecap="round"/>`;
 s+=`<path class="fut" d="${smooth(px(future))}" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-dasharray="3 9" stroke-linecap="round"/>`;
 s+=`<path class="cl past" d="${smooth(px(past))}" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
 if(!mini)peaks.forEach((p,i)=>s+=`<g class="pk" data-t="${[.14,.4,.56,.86,1.2][i]}" opacity="0"><circle cx="${x(p[0])}" cy="${y(p[1])}" r="6.5" fill="${C.oat}" stroke="${C.ink}" stroke-width="3"/><text x="${x(p[0])+13}" y="${y(p[1])-9}" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">${p[2]}</text><text x="${x(p[0])+13}" y="${y(p[1])+8}" font-family="Inter" font-size="12" fill="${C.mute}">${p[3]}</text></g>`);
 svg.innerHTML=s;
}
if($('svg.season'))seasonSVG($('svg.season'));
{const lic=$('.lic');if(lic){seasonSVG(lic,573,300,true);lic.querySelectorAll('.cl').forEach(p=>p.classList.remove('cl'))}}
/* radar chart */
const AX=[['Sleep',58],['Stress and mental',44],['Training',82],['Injuries and health',70],['Nutrition and energy',63],['Recovery',39]];
const RR=190, rp=(i,v)=>{const a=(-90+i*60)*Math.PI/180;return[Math.cos(a)*RR*v/100,Math.sin(a)*RR*v/100]};
{
 let s='';for(const lv of[25,50,75,100])s+=`<polygon points="${AX.map((_,i)=>rp(i,lv).join(',')).join(' ')}" fill="none" stroke="${C.line}"/>`;
 AX.forEach((_,i)=>{const[x,y]=rp(i,100);s+=`<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="${C.line}"/>`});
 s+=`<polygon class="rs" points="${AX.map((_,i)=>rp(i,0).join(',')).join(' ')}" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`;
 AX.forEach(([n,v],i)=>{const[x,y]=rp(i,122),anc=Math.abs(x)<5?'middle':(x>0?'start':'end'),lo=v===39,[px,py]=rp(i,v);
  s+=`<g class="rl" data-i="${i}" opacity="0"><circle cx="${px}" cy="${py}" r="${lo?8:6.5}" fill="${lo?C.sig:C.oat}" stroke="${lo?C.sig:C.ink}" stroke-width="3"/><text x="${x}" y="${y-4}" text-anchor="${anc}" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">${n.split(' ')[0]}</text><text x="${x}" y="${y+14}" text-anchor="${anc}" font-family="Inter" font-size="13" fill="${C.mute}">${v}</text></g>`});
 $('svg.radar').innerHTML=s;
}
/* client three chart */
{
 const X0=60,X1=960,Y0=380,Y1=60,x=m=>X0+(m-1)/11*(X1-X0),y=kg=>Y0-kg/32*(Y0-Y1);
 let s='';[0,10,20,30].forEach(k=>s+=`<line x1="${X0}" x2="${X1}" y1="${y(k)}" y2="${y(k)}" stroke="${k?C.line:C.ink}"/><text x="${X0-14}" y="${y(k)+4}" text-anchor="end" font-family="Inter" font-size="13" fill="${C.mute}">${k}</text>`);
 for(let m=1;m<=12;m++)s+=`<text x="${x(m)}" y="${Y0+28}" text-anchor="middle" font-family="Inter" font-size="13" fill="${C.mute}">${m}</text>`;
 s+=`<text x="${X1}" y="${Y0+52}" text-anchor="end" font-family="Inter" font-size="13" fill="${C.mute}">Month</text>`;
 s+=`<rect class="bw" x="${x(1)}" y="${Y0-34}" width="0" height="30" rx="4" fill="${C.stone||'#e6e3da'}"/><text class="bwt" x="${x(1)+12}" y="${Y0-14}" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}" opacity="0">Bodyweight and TRX, 33 sessions</text>`;
 s+=`<path class="cl cyl" d="M${x(1)} ${y(0)} L${x(5)} ${y(0)} L${x(6)} ${y(18)} L${x(12)} ${y(28)}" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
 s+=`<g class="p6" opacity="0"><circle cx="${x(6)}" cy="${y(18)}" r="6.5" fill="${C.oat}" stroke="${C.ink}" stroke-width="3"/><text x="${x(6)+14}" y="${y(18)+24}" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">18 kg for 10</text><text x="${x(6)+14}" y="${y(18)+40}" font-family="Inter" font-size="12" fill="${C.mute}">Month 6</text></g>`;
 s+=`<g class="p12" opacity="0"><circle cx="${x(12)}" cy="${y(28)}" r="8" fill="${C.sig}"/><text x="${x(12)-12}" y="${y(28)-18}" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">28 kg for 5</text><text x="${x(12)-12}" y="${y(28)-2}" text-anchor="end" font-family="Inter" font-size="12" fill="${C.mute}">Month 12</text></g>`;
 $('svg.cychart').innerHTML=s;
}

/* ---------- line drawing: measure every stroke so it can draw itself ---------- */
function prepLines(root){
 root.querySelectorAll('.dl').forEach((el,i)=>{if(el.dataset.len)return;let n=0;try{n=el.getTotalLength()}catch(e){}if(!n)return;el.dataset.len=n;el.style.strokeDasharray=n;el.style.strokeDashoffset=RM?0:n;el.style.transitionDelay=Math.min(i*.04,1.2)+'s'});
 root.querySelectorAll('.cl').forEach(el=>{if(el.dataset.len)return;let n=0;try{n=el.getTotalLength()}catch(e){}if(!n)return;el.dataset.len=n;el.style.strokeDasharray=n;el.style.strokeDashoffset=RM?0:n});
}
const drawOn=el=>el.querySelectorAll('.dl').forEach(l=>l.style.strokeDashoffset=0);
const pio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){drawOn(e.target);e.target.querySelectorAll('.grow').forEach(g=>g.style.transform='scaleY(1)');pio.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
$$('.grow').forEach(g=>{g.style.transformBox='fill-box';g.style.transformOrigin='50% 100%';g.style.transition='transform 1.2s cubic-bezier(.2,.7,.2,1) .4s';if(!RM)g.style.transform='scaleY(.02)'});
const setDraw=(el,d)=>{const n=+el.dataset.len;if(n)el.style.strokeDashoffset=n*(1-clamp(d))};

/* ---------- scenes ---------- */
const depth=(root,p)=>root.querySelectorAll('[data-z]').forEach(g=>{const z=parseFloat(g.dataset.z);T(g,`translate(0px,${(p-.5)*z*60}px)${z<0?' scale(1.08)':''}`)});
const S={};
S.s1=(p,st)=>{ // after it assembles, scrolling pulls the layers apart in depth
 const pic=$('.s1-pic',st); if(!pic.dataset.ready)return;
 pic.querySelectorAll('[data-z]').forEach(g=>{const z=parseFloat(g.dataset.z);T(g,`translate(0px,${p*z*-140}px)${z<0?` scale(${1+p*.06})`:''}`)});
};
function assemble(){ // the strip builds itself on load: blocks slide in from different sides, drawings draw
 const pic=$('[data-view=home] .s1-pic'); if(!pic)return; pic.dataset.ready='';
 const off={a:[-320,0],b:[0,-380],c:[320,0],d:[0,300]};
 pic.querySelectorAll('[data-k]').forEach(g=>{g.style.transition='none';if(!RM)g.style.transform=`translate(${off[g.dataset.k][0]}px,${off[g.dataset.k][1]}px)`});
 requestAnimationFrame(()=>requestAnimationFrame(()=>{pic.querySelectorAll('[data-k]').forEach((g,i)=>{g.style.transition=`transform 1.3s cubic-bezier(.2,.8,.2,1) ${i*.12}s`;g.style.transform='translate(0px,0px)'});setTimeout(()=>drawOn(pic),500);setTimeout(()=>{pic.querySelectorAll('[data-k]').forEach(g=>g.style.transition='');pic.dataset.ready=1},1900)}));
}
S.season=(p,st)=>{
 const k=p<.42?0:p<.7?1:2;
 $$('.beat',st).forEach((b,i)=>b.classList.toggle('on',i===k));
 const d=seg(p,.04,.62); setDraw($('.past',st),d);
 $('.fut',st).style.opacity=seg(p,.6,.66);
 setDraw($('.you',st),seg(p,.7,.96));
 $$('.pk',st).forEach(g=>g.setAttribute('opacity',(d>=+g.dataset.t)||(+g.dataset.t>1&&p>.64)?1:0));
};
S.s2=(p,st)=>{
 const k=p<.36?0:p<.68?1:2, bl=$$('.bl',st);
 bl.forEach((b,i)=>b.classList.toggle('on',i===k));
 $$('.s2-dots span',st).forEach((s,i)=>s.classList.toggle('on',i===k));
 const a=seg(p,0,.34), b=seg(p,.36,.66), c=seg(p,.68,1);
 if(!RM){
  const bar=bl[0].querySelector('.barbell'); if(bar)bar.style.transform=`translate(0px,${220-ez(a)*330}px)`;
  T(bl[0].querySelector('h1'),`translateY(calc(-50% + ${(.5-a)*40}px))`);
  const moon=bl[1].querySelector('.moon'); if(moon)moon.style.transform=`translate(${-ez(b)*120}px,${(1-ez(b))*300}px)`;
  T(bl[1].querySelector('h2'),`translateY(calc(-50% + ${(.5-b)*40}px))`);
  const wv=bl[2].querySelector('.wv'); if(wv)wv.style.transform=`translate(${(1-ez(c))*-200}px,${520-ez(c)*350}px)`;
  T(bl[2].querySelector('h2'),`translateY(calc(-50% + ${(.5-c)*30}px))`);
 }
 bl.forEach((b,i)=>{if(i===k&&!b.dataset.drawn){b.dataset.drawn=1;drawOn(b)}});
};
S.year=(p,st)=>{
 const tr=$('.yr-track',st), max=Math.max(0,tr.scrollWidth-innerWidth), x=ez(seg(p,.03,.97))*max;
 tr.style.transform=`translate3d(${-x}px,0,0)`;
 const path=$('.strip path.cl',st); if(path){const n=+path.dataset.len; const f=clamp((x+innerWidth*.62)/tr.scrollWidth); path.style.strokeDashoffset=n*(1-f);
  const pt=path.getPointAtLength(n*f), svg=path.ownerSVGElement, sx=svg.clientWidth/svg.viewBox.baseVal.width, sy=svg.clientHeight/svg.viewBox.baseVal.height, sr=svg.getBoundingClientRect(), stR=st.getBoundingClientRect();
  const dot=$('.ydot',st); dot.style.left=(sr.left-stR.left+pt.x*sx)+'px'; dot.style.top=(sr.top-stR.top+pt.y*sy)+'px';}
 $$('.yp',st).forEach(pn=>{const r=pn.getBoundingClientRect(), dd=(r.left)/innerWidth; const pw=pn.querySelector('.pic-wrap'); T(pw,`translate3d(${dd*-90}px,${Math.abs(dd)*40}px,0)`); if(Math.abs(dd)<.6&&!pn.dataset.drawn){pn.dataset.drawn=1;drawOn(pn)}; const svg=pn.querySelector('.pic'); if(svg)depth(svg,clamp(.5+dd))});
};
S.report=(p,st)=>{
 const k=p<.45?0:p<.72?1:2, g=ez(seg(p,.04,.6));
 $$('.beat',st).forEach((b,i)=>b.classList.toggle('on',i===k));
 $$('.cat p',st).forEach((c,i)=>c.classList.toggle('on',k===2?i===5:(k===1?true:g*6.2>i)));
 $('.rs',st).setAttribute('points',AX.map(([,v],i)=>rp(i,v*g).join(',')).join(' '));
 $$('.rl',st).forEach(e=>{const i=+e.dataset.i;e.setAttribute('opacity',seg(g,i/7,i/7+.22)*(k===2&&i!==5?.3:1))});
};
S.cy=(p,st)=>{
 const k=p<.34?0:p<.66?1:2;
 $$('.beat',st).forEach((b,i)=>b.classList.toggle('on',i===k));
 const L=$('.cyl',st); setDraw(L,p<.34?seg(p,.04,.3)*.34:p<.66?.34+seg(p,.36,.56)*.2:.54+seg(p,.68,.9)*.46);
 $('.bw',st).setAttribute('width',(900/11*4)*seg(p,.04,.3)); $('.bwt',st).setAttribute('opacity',seg(p,.12,.24));
 $('.p6',st).setAttribute('opacity',seg(p,.5,.56)); $('.p12',st).setAttribute('opacity',seg(p,.86,.9));
};
S.wave=(p,st)=>{
 const a=ez(seg(p,0,.9));
 $('.wk-meta',st).style.opacity=1-seg(p,.3,.5);
 if(RM)return;
 $('.wv-b',st).style.transform=`translate(-50%,-50%) scale(${1.08-a*.06})`;
 T($('.wv-f img',st),`translate3d(0,${(1-a)*18-a*26}%,0)`);
 T($('.wk-word',st),`translate3d(0,${a*10}vh,0) scale(${1-a*.08})`);
 T($('.wk-sub',st),`translate3d(0,${-a*30}px,0)`);
 const rd=$('.ride',st); if(rd){T(rd,`translate3d(0,${(1-a)*18-a*26}%,0)`);$$('.rd',st).forEach((r,i)=>{const e=ez(seg(p,.08+i*.14,.26+i*.14));r.style.opacity=e;r.style.transform=`translate(-50%,${(1-e)*50}px)`;if(e>.5&&!r.dataset.drawn){r.dataset.drawn=1;drawOn(r)}});T($('.wk-def',st),`translate3d(0,${a*10}vh,0)`)}
};
S.soc=(p,st)=>{
 const tr=$('.soc-track',st), max=Math.max(0,tr.scrollWidth-innerWidth);
 tr.style.transform=`translate3d(${-ez(seg(p,.04,.96))*max}px,0,0)`;
 $$('.sc',st).forEach(c=>{const r=c.getBoundingClientRect(), e=clamp((innerWidth-r.left)/(innerWidth*.7));T(c.querySelector('.w'),`translate3d(0,${(1-e)*-35}%,0)`); if(e>.4&&!c.dataset.drawn){c.dataset.drawn=1;drawOn(c)}});
};

/* sideways strip under the year: one load line across every panel */
function yearStrip(){
 const v=$('[data-view=year]'); if(!v||v.hidden)return;
 const tr=$('.yr-track',v), W=tr.scrollWidth, svg=$('.strip svg',v), H=$('.strip',v).clientHeight, vw=innerWidth;
 $('.strip',v).style.width=W+'px'; svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const pts=[[0,.78],[vw*.3,.72],[vw*.7,.5],[vw*.95,.6],[vw*1.2,.36],[vw*1.45,.14],[vw*1.62,.24],[vw*1.9,.74],[vw*2.3,.66],[vw*2.75,.56],[vw*3.2,.6],[vw*3.6,.42],[vw*4.1,.46],[vw*4.6,.3],[W-60,.18]].map(([x,q])=>[x,24+q*(H-60)]);
 const id='ys'+W;
 svg.innerHTML=`<defs><pattern id="${id}" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="${C.grid}" stroke-width="1.1"/></pattern></defs><rect width="${W}" height="${H}" fill="${C.graph}"/><rect width="${W}" height="${H}" fill="url(#${id})"/><line x1="0" y1="0.5" x2="${W}" y2="0.5" stroke="${C.ink}"/>`+
  ['Build','Peak','Recover','Travel','Your week','Your turn'].map((n,i)=>`<text x="${i*vw+64}" y="${H-14}" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">${n}</text>`).join('')+
  `<path class="cl" d="${smooth(pts)}" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`;
 prepLines(svg);
}
function railSize(){
 const v=$('[data-view]:not([hidden])'); if(!v)return;
 $$('.hr',v).forEach(sec=>{const tr=$('.yr-track,.soc-track',sec);sec.style.height=(Math.max(0,tr.scrollWidth-innerWidth)+innerHeight*1.25)+'px'});
 $$('.bxp',v).forEach(b=>{const st=b.closest('.stage');b.style.width=Math.max(st.clientWidth,st.clientHeight*(+b.dataset.ar))+'px'});
}

/* ---------- quiz led pages ---------- */
/* one place every click is counted: Vercel Web Analytics (va) when it is on, and a dataLayer for anything else */
function track(name,data={}){try{opts.track(name.toLowerCase().replace(/ /g,'_'),data)}catch(err){}}
const ROLES=['CEO, C suite or founder','Business owner or self employed','Senior leader or director','Professional or manager','Athlete (competitive)','Other'];
const PK=['burn','energy','stoke','fat','time'];
const PROB={
 burn:{n:'Burnt out.',lab:'Burnout',pic:'clock2',t:'',fix:"Fewer, better sessions. A set wake time. Recovery that fits your week."},
 energy:{n:'Running on empty.',lab:'Energy',pic:'heart',t:'',fix:"A set wake time. No late caffeine. Short aerobic work."},
 stoke:{n:'Lost your stoke.',lab:'Stoke',pic:'spark',t:'',fix:"A clear goal. Numbers that go up."},
 fat:{n:'Carrying a bit extra.',lab:'A bit extra',pic:'kb2',t:'',fix:"Lift heavy 3 times a week. Walk more. Eat enough protein."},
 time:{n:'Short on time.',lab:'Time',pic:'watch',t:'',fix:"3 sessions a week. No junk volume."},
};
/* the offer menu, word for word from marinlazic.com/pricing */
const TIER={
 free:{n:'Free',p:'$0',per:'',l:'The Performance Assessment, The Recovery Guide and my weekly email.',b:'Take the assessment',u:'/assessment',x:'No card. Unsubscribe any time.'},
 basic:{n:'Basic',p:'$39',per:'a month',l:'A 4 week program built from your goals, as a PDF. A new one every 4 weeks.',b:'Join the list',u:'/pricing#list',x:'Or $390 a year. 14 day money back guarantee.'},
 app:{n:'Programs in the app',p:'$69',per:'a month',l:'My programs in the Bridge app. A video for every exercise, your loads logged, a new block every 4 weeks.',b:'Start, $69 a month',u:'/app/start',x:'Monthly. Cancel any time. <b data-seats></b>'},
 coach:{n:'1:1 coaching',p:'$1,500',per:'a month',l:'I write your program, read your log and write the next block. Training, recovery, sleep and aerobic work in one plan.',b:'Apply for coaching',u:'/apply',x:'3 month minimum. For founders and executives.'},
 team:{n:'Teams',p:'By quote',per:'',l:'One program for your leadership or sports team. Everyone takes the assessment, and you get a report on the team.',b:'Talk to me',u:'/?enquiry=corporate#contact',x:'12 weeks or a season. Starts with a call.'},
};
const TK=['free','basic','app','coach','team'];
$$('[data-menu]').forEach(el=>{
 el.innerHTML='<div class="menu">'+TK.map(k=>{const t=TIER[k];return `<div class="mrow" data-t="${k}"><div class="mn"><p class="mk">Your match</p><h3>${t.n}</h3><p class="ld">${t.l}</p></div><div class="mp"><b>${t.p}</b><span>${t.per||'&nbsp;'}</span></div><div class="mb"><a class="btn l" href="${t.u}">${t.b} <i class="ar">${ARW}</i></a><p class="small">${t.x}</p></div></div>`}).join('')+
 `<div class="one"><p class="ld"><b>Just want one program?</b> Buy it once in the Bridge app, from $81. No subscription.</p><a class="tl" href="/library">See the programs <i class="ar">${ARW}</i></a></div></div>`;
});
function markMenu(view,tier){
 $$('.mrow',view).forEach(r=>{const on=r.dataset.t===tier;r.classList.toggle('on',on);const b=$('.btn',r);if(b&&!r.classList.contains('freeb'))b.classList.toggle('l',!on)});
}
/* forms: name, role, email. On the live site these go to Kit with the role and the quiz result. */
const FORMS={
 plan:{btn:'Send me my plan',done:sec=>{const t=TIER[sec.dataset.tier||'free'];return['Check your inbox.','The Recovery Guide is on its way. You also get my weekly email.',t.b,t.u]}},
 news:{btn:'Join the weekly email',done:()=>['You are in.','The Recovery Guide is on its way. Your first weekly email comes next.','Find your program','/library']},
};
let fid=0;
$$('[data-form]').forEach(el=>{const f=FORMS[el.dataset.form], i=++fid;
 el.innerHTML=`<form class="lf" novalidate><div class="row3"><div><label class="lb" for="fn${i}">First name</label><input class="fld" id="fn${i}" type="text" autocomplete="given-name"></div></div>
 <div class="row4"><div><label class="lb" for="em${i}">Email</label><input class="fld" id="em${i}" type="email" placeholder="your@email.com" autocomplete="email"></div><button class="btn" type="submit" style="align-self:end">${f.btn}</button></div>
 <p class="m">Unsubscribe any time. <a href="/privacy" style="color:var(--mute)">Privacy</a></p></form>`;
 el.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const _em=el.querySelector('input[type=email]').value.trim(),_fn=el.querySelector('input[type=text]').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(_em)){el.querySelector('input[type=email]').focus();return}const _b=el.querySelector('button[type=submit]');_b.disabled=true;try{await opts.subscribe({email:_em,firstName:_fn||undefined,placement:'burnout_'+el.dataset.form})}catch(err){_b.disabled=false;alertBox(el,'Something went wrong. Try again, or email marin@marinlazic.coach.');return}track('Email signup',{form:el.dataset.form,match:(el.closest('[data-quiz]')||{dataset:{}}).dataset.tier||''});const d=f.done(el.closest('[data-quiz]')||el);
  el.innerHTML=`<div class="done"><h3>${d[0]}</h3><p>${d[1]}</p><a class="btn" href="${d[3]}">${d[2]} <i class="ar">${ARW}</i></a></div>`});
});
/* client results, drawn to scale, from their own logs */
const PROOF=[
 {who:'Client one. 4 years, 676 sessions.',d:['plane','phone','rack'],c:['sky','butter','mint'],p:'Life kept getting in the way. Hotel gyms with 14 kg dumbbells. Two months with no squat racks.',f:'I changed the plan every time, so she never had to stop. No rack? A new session that week.',r:'Trap bar deadlift. 85 kg to 130 kg.'},
 {who:'Client two. 4 years, 410 sessions.',d:['rack','week','rise'],c:['butter','sky','mint'],p:'Back squat with the empty 20 kg bar.',f:'Built it week by week, for four years. Two to three sessions a week.',r:'Back squat. 20 kg to 70 kg. Trap bar deadlift 160 kg.'},
 {who:'Client three. First year, 119 sessions.',d:['battery','roll','kb'],c:['sky','butter','mint'],p:'Starting with no weights at all.',f:'Five months of bodyweight and TRX first. Then kettlebells. She did 109 of 117 sessions.',r:'Kettlebell deadlift. 18 kg to 28 kg. Hip thrust 30 kg to 45 kg.'}];
const tile=(d,c)=>`<svg class="stile" viewBox="-290 -230 580 460" aria-hidden="true"><rect x="-290" y="-230" width="580" height="460" rx="40" fill="${C[c]}"/>${D[d](C.pencil,C[c])}</svg>`;
$$('[data-proof]').forEach(el=>{el.innerHTML='<div class="proof">'+PROOF.map(c=>`<div class="win story"><p class="who">${c.who}</p><ol class="sflow">${['The problem','How I fixed it','The result'].map((h,k)=>`<li><div class="sp">${tile(c.d[k],c.c[k])}</div><div><p class="sh">${h}</p><p class="${k===2?'sr':'st2'}">${[c.p,c.f,c.r][k]}</p></div></li>`).join('')}</ol></div>`).join('')+'</div>'});
requestAnimationFrame(()=>$$('.sflow li').forEach(li=>pio.observe(li)));
/* the five problems as cards */
$$('[data-five]').forEach(el=>{el.innerHTML=PK.map((k,i)=>`<div class="card rv" style="--dl:${i*.06}s"><div class="pp">${PIC[PROB[k].pic](800,800)}</div><h3>${PROB[k].n}</h3><p>${PROB[k].fix}</p></div>`).join('')});

/* chart: where your answers point, the top one in signal */
function barsSVG(sc,top){
 const mx=Math.max(1,...PK.map(k=>sc[k]));let s='',y=24;
 PK.forEach(k=>{const w=Math.max(16,sc[k]/mx*380),on=k===top;
  s+=`<text x="0" y="${y+5}" font-family="Inter" font-size="16" font-weight="600" fill="${C.ink}">${PROB[k].lab}</text><line x1="170" y1="${y}" x2="570" y2="${y}" stroke="${C.line}" stroke-width="2"/><rect class="hb" x="170" y="${y-8}" width="${w}" height="16" rx="8" fill="${on?C.sig:C.ink}"/>`;y+=56});
 return `<svg class="res-bars" viewBox="0 -4 600 ${y-24}" role="img" aria-label="Your answers point most to ${PROB[top].lab.toLowerCase()}">${s}</svg>`;
}
/* chart: score radar, the lowest area in signal */
function radarSVG(A){
 const R=180,p=(i,v)=>{const a=(-90+i*60)*Math.PI/180;return[(Math.cos(a)*R*v/100).toFixed(1),(Math.sin(a)*R*v/100).toFixed(1)]};
 const lo=A.reduce((m,a,i)=>a[1]<A[m][1]?i:m,0);let s='';
 for(const lv of[25,50,75,100])s+=`<polygon points="${A.map((_,i)=>p(i,lv).join(',')).join(' ')}" fill="none" stroke="${C.line}"/>`;
 A.forEach((_,i)=>{const[x,y]=p(i,100);s+=`<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="${C.line}"/>`});
 s+=`<path class="dl" d="M${A.map((a,i)=>p(i,a[1]).join(' ')).join(' L')} Z" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`;
 A.forEach(([n,v],i)=>{const[x,y]=p(i,v),[lx,ly]=p(i,124),anc=Math.abs(lx)<5?'middle':(lx>0?'start':'end'),l=i===lo;
  s+=`<circle cx="${x}" cy="${y}" r="${l?8:6.5}" fill="${l?C.sig:C.oat}" stroke="${l?C.sig:C.ink}" stroke-width="3"/><text x="${lx}" y="${+ly-2}" text-anchor="${anc}" font-family="Inter" font-size="15" font-weight="600" fill="${C.ink}">${n}</text><text x="${lx}" y="${+ly+16}" text-anchor="${anc}" font-family="Inter" font-size="14" fill="${C.mute}">${v}</text>`});
 return `<svg viewBox="-330 -260 660 520" role="img" aria-label="Your six scores. Lowest is ${A[lo][0].toLowerCase()}.">${s}</svg>`;
}
const topOf=(sc,ans)=>{const mx=Math.max(...PK.map(k=>sc[k]));const c=PK.filter(k=>sc[k]===mx);const first=ans.map(a=>Object.keys(a).find(k=>c.includes(k))).find(Boolean);return first||c[0]};

const QP={'q-junk':['weekg','watch','spark','phone3'],'q-score':['bed2','clock2','heart','kb2','fall','watch'],'q-feel':['rise2','roll3','phone3'],'q-fit':['radarg','rackg','battery','kb2','phoneg']};
/* the quiz: questions, then a result, then the menu lights up your match */
function quiz(sec,Q,done){
 const box=$('.qz',sec),res=$('.res',sec),view=sec.closest('[data-view]');let i=0,ans=[];
 const draw=()=>{
  $('.qz-n',box).textContent=`Question ${i+1} of ${Q.length}`;
  $('.bar i',box).style.width=(i/Q.length*100)+'%';
  $('.qz-q',box).textContent=Q[i].q;
  const qp=$('.qz-pic',box); const qk=Q[i].pic||(QP[sec.id]||[])[i%((QP[sec.id]||[1]).length)]; if(qp){qp.innerHTML=qk&&PIC[qk]?PIC[qk](800,520):'';prepLines(qp);requestAnimationFrame(()=>requestAnimationFrame(()=>drawOn(qp)))}
  $('.qz-h',box).textContent=Q[i].h||'';
  const o=$('.qz-o',box);o.innerHTML=Q[i].o.map(t=>`<button class="opt" type="button">${t[0]}</button>`).join('');
  o.querySelectorAll('.opt').forEach((b,j)=>{setTimeout(()=>b.classList.add('in'),RM?0:60+j*70);b.addEventListener('click',()=>{if(i===0)track('Quiz started',{quiz:sec.id});track('Quiz answer',{quiz:sec.id,question:i+1,answer:Q[i].o[j][0]});ans.push(Q[i].o[j][1]||{});i++;if(i<Q.length)draw();else finish()})});
 };
 const finish=()=>{
  const sc={burn:0,energy:0,stoke:0,fat:0,time:0},cx={};
  ans.forEach(a=>Object.entries(a).forEach(([k,v])=>{if(k in sc)sc[k]+=v;else cx[k]=v}));
  const r=done(sc,cx,ans),P=PROB[r.k],t=TIER[r.tier];
  sec.dataset.tier=r.tier;
  track('Quiz result',{quiz:sec.id,result:r.k,match:r.tier});
  $('.res-pic',res).innerHTML=PIC[r.pic||P.pic](1000,800);
  $('.res-k',res).textContent=r.kicker||'Your result';
  $('.res-name',res).textContent=r.name||P.n;
  $('.res-t',res).textContent=r.t||P.t;
  $('.res-fix',res).textContent=r.fix||P.fix;
  $('.res-extra',res).innerHTML=r.extra||'';
  $('.res-chart',res).innerHTML=r.chart||`<div class="leg"><span><i></i>Your answers</span><span><i class="s"></i>Fix first</span></div>${barsSVG(sc,r.k)}`;
  $('.res-tier',res).textContent=t.n;
  $('.res-why',res).textContent='';
  $('.res-p',res).textContent=t.p+(t.per?' '+t.per:'');
  const fm=$('[data-form] .done',res); if(fm)fm.querySelector('.btn').setAttribute('href',t.u);
  box.hidden=true;res.hidden=false;markMenu(view,r.tier);
  prepLines(res);requestAnimationFrame(()=>requestAnimationFrame(()=>{drawOn(res);$$('.hb',res).forEach(b=>b.classList.add('on'))}));
  res.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});
 };
 $('.res-go',res).addEventListener('click',e=>{e.preventDefault();openOffer(sec.dataset.tier||'free')});
 $('.again',res).addEventListener('click',()=>{i=0;ans=[];res.hidden=true;box.hidden=false;markMenu(view,'');draw();box.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})});
 draw();
}
const HELP={q:'How much help do you want?',h:'This picks your match on the menu below.',o:[['Just tell me what to do',{tier:'basic'}],['Programs I can follow in an app',{tier:'app'}],['You in my corner every week',{tier:'coach'}],['Start with something free',{tier:'free'}],['This is for my whole team',{tier:'team'}]]};
const FIX={q:'What would you fix first?',h:'Pick the one that bugs you most.',o:[["Burnout. I'm cooked.",{burn:3}],["I'm tired all the time",{energy:3}],["I've lost my stoke",{stoke:3}],["I'm carrying a bit extra",{fat:3}],["I can't find the time",{time:3}]]};

/* 1. Burnt out? Problem first */
if($('#q-burn'))quiz($('#q-burn'),[{...FIX,pic:'battery'},
 {q:'How did you sleep last night?',pic:'clock2',o:[['Fine, like most nights',{}],['Woke at 2am, mind racing',{burn:2}],['Heavy, and still woke tired',{energy:2}],['Not enough. Too late, too much screen',{energy:1,time:1}]]},
 {q:'How much do you train right now?',pic:'kb2',o:[['Not at all',{stoke:1,fat:1}],['On and off',{stoke:2}],['2 to 3 times a week',{time:1}],['A lot, and I feel worse',{burn:2}]]},
 {...HELP,pic:'phone3'}],(sc,cx,ans)=>({k:topOf(sc,ans),tier:cx.tier||'free'}));

/* 2. No junk. Time first */
if($('#q-junk'))quiz($('#q-junk'),[
 {q:'How many sessions a week can you really do?',h:'Be honest. The plan is built around this.',o:[['One or two',{time:3,wk:'Two sessions'}],['Three',{time:1,wk:'Three sessions'}],['Four or more',{wk:'Three to four sessions'}],['It depends. My week changes all the time',{time:2,burn:1,wk:'Three sessions, moved around your week'}]]},
 {q:'How long can a session be?',o:[['30 minutes',{time:2,ln:'30 minutes each'}],['45 minutes',{time:1,ln:'45 minutes each'}],['An hour',{ln:'An hour each'}],["Whatever's left after work",{burn:1,energy:1,ln:'Planned before your week starts'}]]},
 {q:'What do you want out of it?',o:[['More energy',{energy:3}],['Burnout gone',{burn:3}],['My stoke back',{stoke:3}],['Lose a bit around the middle',{fat:3}]]},
 HELP],(sc,cx,ans)=>{const k=topOf(sc,ans);return{k,tier:cx.tier||'free',pic:'week',kicker:'Your week',name:cx.wk+'.',t:`${cx.ln}. Every set has a job.`,fix:PROB[k].fix}});

/* 3. Score. Six areas, one number */
const AREA=[['Sleep','energy'],['Stress','burn'],['Energy','energy'],['Training','stoke'],['Body','fat'],['Time','time']];
if($('#q-score'))quiz($('#q-score'),[
 {q:'How many hours do you sleep most nights?',h:'Sleep. 1 of 6 areas.',o:[['Under 6',{a0:25}],['6 to 7',{a0:55}],['7 to 8',{a0:80}],['8 or more, and I wake fresh',{a0:95}]]},
 {q:"How's your week?",h:'Stress. 2 of 6 areas.',o:[["Calm. I'm on top of it",{a1:90}],['Busy, but fine',{a1:65}],['Back to back, every day',{a1:40}],["Cooked. I'm running on fumes",{a1:20}]]},
 {q:'How do you feel at 3pm?',h:'Energy. 3 of 6 areas.',o:[['Sharp',{a2:90}],['OK with a coffee',{a2:60}],['Flat. I need sugar or caffeine',{a2:35}],['Done for the day',{a2:15}]]},
 {q:'How do you train right now?',h:'Training. 4 of 6 areas.',o:[['3 or more sessions a week, with a plan',{a3:90}],['A few sessions, no real plan',{a3:60}],['On and off',{a3:35}],['Not at all',{a3:10}]]},
 {q:'How do you feel in your clothes?',h:'Body. 5 of 6 areas.',o:[['Good. Strong and lean',{a4:90}],['Fine, could be better',{a4:65}],["Tighter than I'd like",{a4:40}],['Carrying a bit extra, and I know it',{a4:25}]]},
 {q:'How much time can you give training each week?',h:'Time. 6 of 6 areas.',o:[['Under 1 hour',{a5:20}],['1 to 2 hours',{a5:55}],['2 to 3 hours',{a5:80}],['More than 3 hours',{a5:95}]]},
],(sc,cx)=>{const A=AREA.map(([n],i)=>[n,cx['a'+i]]),lo=A.reduce((m,a,i)=>a[1]<A[m][1]?i:m,0),s=Math.round(A.reduce((t,a)=>t+a[1],0)/6),k=AREA[lo][1];
 const tier=s<45?'coach':s<62?'app':s<78?'basic':'free';
 const good=s>=78;
 return{k,tier,kicker:'Your score',name:s+' out of 100.',t:good?`You're in good shape. Your lowest area is ${A[lo][0].toLowerCase()}, at ${A[lo][1]}.`:'Fix first: '+A[lo][0].toLowerCase()+'.',fix:good?'Keep it there.':'',chart:`<div class="leg"><span><i></i>Your six scores</span><span><i class="s"></i>Lowest, fix first</span></div>${radarSVG(A)}<p class="small" style="margin-top:8px">A coaching tool, not a medical assessment.</p>`,}});

/* 4. Feel great. Outcome first, then your next 12 weeks */
const WEEKS={
 free:[['This week','Your score','Take the full Performance Assessment and see where you stand.'],['Every week','One email','Training, sleep and recovery, for people who run things.'],['When you are ready','A program','Pick one from the menu. Your score tells you which.']],
 basic:[['Weeks 1 to 4','Program one','Built from your goals form. A PDF you can follow.'],['Weeks 5 to 8','Program two','A new program. Updated once a month.'],['Weeks 9 to 12','Program three','Another new program, built for your goals.']],
 app:[['Weeks 1 to 4','Block one','In the Bridge app. A video for every exercise.'],['Weeks 5 to 8','Block two','Your loads are logged, so you see them go up.'],['Weeks 9 to 12','Block three','A new block every 4 weeks.']],
 coach:[['Week 1','Testing','We test the main lifts. I write your program.'],['Weeks 1 to 4','Your plan','Training, recovery, sleep and aerobic work. One plan.'],['Weeks 5 to 8','Next block','I read your log and numbers and write the next block.'],['Weeks 9 to 12','Your week changes','So does the plan. Then we test again.']],
 team:[['Week 0','By email','We agree the goal for the group.'],['Week 1','Assessment','Each person takes the Performance Assessment.'],['Weeks 1 to 12','One program','For the whole group, 12 weeks or a season.'],['The end','Team report','Where the group started and where it finished.']],
};
if($('#q-feel'))quiz($('#q-feel'),[
 {q:'In 12 weeks, what do you want?',h:'Pick the one you would pay for.',o:[['Energy all day',{energy:3}],['Burnout gone',{burn:3}],['My stoke back',{stoke:3}],['A bit less around the middle',{fat:3}],['Train without losing hours',{time:3}]]},
 {q:"What's stopped you before?",o:[['No time',{time:2}],["Didn't know what to do",{stoke:1}],['Started strong, then stopped',{stoke:2}],['Niggles and old injuries',{burn:1}]]},
 HELP],(sc,cx,ans)=>{const tier=cx.tier||'free';return{k:topOf(sc,ans),tier,extra:`<p class="m" style="margin-top:56px">${tier==='free'?'How you start':'Your next 12 weeks on '+TIER[tier].n}</p><div class="tl12">${WEEKS[tier].map(w=>`<div><b>${w[0]}</b><h3>${w[1]}</h3><p>${w[2]}</p></div>`).join('')}</div>`}});

/* 5. Can I help? Find out who they are, then say so straight */
const RL=['a founder or CEO','running your own business','a senior leader','a professional or manager','a competitive athlete','busy'];
const WANT={burn:'the burnout gone',energy:'your energy back',stoke:'your stoke back',fat:'to lose a bit around the middle',time:'to train without losing hours'};
const HAND={basic:"You want the plan, and you'll do the work.",app:'You want programs in an app you can follow.',coach:'You want me in your corner every week.',free:'You want to look around first.'};
if($('#q-fit'))quiz($('#q-fit'),[
 {q:'What best describes your role?',h:'The same first question as the full assessment.',o:ROLES.map((r,i)=>[r,{role:i}])},
 {q:'Who is this for?',o:[['Just me',{}],['My leadership team',{team:1}],['My sports team',{team:1}]]},
 FIX,
 {q:'How do you train right now?',o:[['Not at all',{stoke:1}],['On and off',{stoke:1}],['2 to 3 times a week',{}],['Hard, and I want more out of it',{burn:1}]]},
 {q:'How hands on do you want me?',h:'This picks your match on the menu below.',o:[['Send me the plan',{want:'basic'}],['Programs in an app',{want:'app'}],['In my corner every week',{want:'coach'}],['Not sure yet',{want:'free'}]]},
],(sc,cx,ans)=>{const k=topOf(sc,ans);
 if(cx.team)return{k,tier:'team',kicker:'My answer',name:"Yes. Let's talk about your team.",t:'One program. Everyone assessed. A team report.'};
 const w=cx.want||'free',yes=w!=='free';
 return{k,tier:w,kicker:'My answer',name:yes?'Yes, I can help.':'Start free.',t:yes?`You're ${RL[cx.role??5]}. You want ${WANT[k]}.`:'Take the free assessment first.'}});

/* ---------- round two of Burnt out?: dictionary, more drawings, research ---------- */
/* the offers: the free assessment first, then four cards you tap to open, 1:1 coaching as the hero, then a drawn comparison */
const OFF={
 coach:{pic:'rackg',face:'You get me.',what:'Everything in the app, plus me. Your program is updated whenever you need it, not once a month.',who:'Founders and executives who want it done properly, and done for them.',why:'What people get the most value out of. One person who knows your training, your food and your week.',inn:['Everything in Programs in the app','Updated whenever you need it: travel, sickness, stress, whatever is happening in your life','As many tweaks to your program as you want','Bonus programs when you travel','Change ups on the fly','No junk volume','Your nutrition','Daily WhatsApp access to me','Frequent check ins','Testing of the main lifts'],price:'$1,500 a month',note:'3 month minimum.',b:'Apply for coaching',u:'/apply'},
 basic:{pic:'weekg',face:'A plan for your goal.',what:'Fill in a short questionnaire and I build your program.',who:'You want a plan, and you will do the work.',why:'The simplest way to train with a program built for your goals.',inn:['A questionnaire when you join','A 4 week program built for your goals, as a PDF','Updated once a month'],price:'$39 a month',note:'Or $390 a year. 14 day money back guarantee.',b:'Join the list',u:'/pricing#list'},
 app:{pic:'phoneg',face:'Your program, with video.',what:'A questionnaire, then your program in the Bridge Athletic app.',who:'You want to follow along, set by set, on your phone.',why:'A video for every exercise, and your loads logged so you see them go up.',inn:['A questionnaire when you join','Your program, built for your goals','The Bridge Athletic app','A video for every exercise','Your loads logged and tracked','Updated once a month'],price:'$69 a month',note:'Monthly. Cancel any time. Or buy one program once, from $81.',b:'Start, $69 a month',u:'/app/start'},
 team:{pic:'radarg',face:'For your whole team.',what:'One program for your leadership or sports team.',who:'Leadership teams and sports teams.',why:'Everyone assessed, one plan, and a report on how the team is going.',inn:['One program for the group','Each person takes the assessment','A report on the team','12 weeks or a season','Starts by email'],price:'By quote',note:'',b:'Talk to me',u:'/?enquiry=corporate#contact'},
};
const CMP=[['The Performance Assessment',[1,1,1,1,1,1]],['Written by me',[0,1,1,1,1,1]],['For your sport or activity',[0,1,0,0,0,0]],['Built for your goals',[0,0,1,1,1,1]],['Video for every exercise, in Bridge',[0,1,0,1,1,0]],['Your loads logged',[0,1,0,1,1,0]],['Updated once a month',[0,0,1,1,0,0]],['Updated whenever you need it',[0,0,0,0,1,0]],['As many tweaks as you want',[0,0,0,0,1,0]],['Bonus programs when you travel',[0,0,0,0,1,0]],['Change ups on the fly',[0,0,0,0,1,0]],['Your nutrition',[0,0,0,0,1,0]],['Daily WhatsApp with me',[0,0,0,0,1,0]],['Frequent check ins',[0,0,0,0,1,0]],['A team report',[0,0,0,0,0,1]]];
const CK=['free','one','basic','app','coach','team'],CN={free:'Free',one:'One',basic:'Basic',app:'App',coach:'1:1',team:'Teams'},CP={free:'$0',one:'$81+',basic:'$39',app:'$69',coach:'$1,500',team:'Quote'};
OFF.free={pic:'waveg',face:'See where you stand.',what:'The Performance Assessment. 23 questions, about 5 minutes.',who:'Anyone who wants to know where they stand before they spend a cent.',why:'Your score tells you which option fits you.',inn:['Your score out of 100','A breakdown by category','A personal report','The Recovery Guide','The weekly email'],price:'Free',note:'No card needed.',b:'Take the assessment',u:'/assessment'};
TIER.one={n:'One program',p:'From $81',per:'',u:'/library'};
OFF.one={pic:'kb2',face:'Just the program. Pick yours.',what:'One program for your sport or activity, bought once and done in the Bridge Athletic app.',who:'You want a program for your sport or activity, and you do not need to talk to me.',why:'One payment, no subscription, and a program written by me for what you do.',inn:['Strength for Runners','Strength for Golfers','Strength for Tennis Players','Strength for Swimmers','Strength for Boxing','Ski and Snowboard Pre Season','Perimenopause and Menopause Strength','Travel Week Training, and more'],price:'From $81',note:'Buy once. No subscription. $81 to $204.',b:'See the programs',u:'/library'};
const LADDER=['free','one','basic','app','coach','team'];
function svgImg(s){s=s.replace(/<svg(?![^>]*xmlns=)/,'<svg xmlns="http://www.w3.org/2000/svg"');return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)}
/* the offering page: opens over the page, with Compare the programs inside it */
const modal=document.createElement('div');modal.className='omodal';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Offer');
document.body.appendChild(modal);
function cmpHTML(){return `<div class="cmp"><div class="cg">
  <span class="ch"></span>${CK.map(k=>`<span class="ch${k==='coach'?' hc':''}">${k==='coach'?'<em>Best value</em>':''}${CN[k]}</span>`).join('')}
  ${CMP.map(([n,v])=>`<span class="cl">${n}</span>${v.map((y,i)=>`<span class="cd${CK[i]==='coach'?' hc':''}"><i class="${y?'y':'n'}"></i></span>`).join('')}`).join('')}
  <span class="cl"><b>Price</b></span>${CK.map(k=>`<span class="cd cp${k==='coach'?' hc':''}">${CP[k]}</span>`).join('')}
 </div><p class="small" style="margin-top:12px">Prices in Australian dollars, a month. One program is paid once. Teams by quote.</p></div>`}
function openOffer(k){const o=OFF[k];track('Offer opened',{offer:k});
 modal.innerHTML=`<div class="obox${k==='coach'?' hero':''}"><button type="button" class="ox" aria-label="Close">Close</button>
  <div class="dg"><div><div class="opic2">${PIC[o.pic](1000,600)}</div>${k==='coach'?'<p class="best2">Best value</p>':''}<h3 class="h2">${TIER[k].n}</h3><p class="st">${o.what}</p><dl><dt>Who it's for</dt><dd>${o.who}</dd><dt>Why pick it</dt><dd>${o.why}</dd></dl></div>
  <div><p class="m">What's in it</p><ul class="inn">${o.inn.map(t=>`<li>${t}</li>`).join('')}</ul><p class="dp">${o.price}</p>${k==='app'?'<p class="small"><b data-seats></b></p>':''}${o.note?`<p class="small">${o.note}</p>`:''}<div class="obtn"><a class="btn" data-cta="${k}" href="${o.u}">${o.b} <i class="ar">${ARW}</i></a><button type="button" class="btn l ocmp" aria-expanded="false">Compare the programs</button></div></div></div>
  <div class="cmpw" hidden><p class="m">Compare the programs</p>${cmpHTML()}</div></div>`;
 modal.hidden=false;document.body.classList.add('noscroll');$('.ox',modal).focus();
 $('.ocmp',modal).addEventListener('click',e=>{const w=$('.cmpw',modal),open=w.hidden;w.hidden=!open;e.currentTarget.setAttribute('aria-expanded',open);if(open){track('Compare opened',{offer:k});w.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}});
 $('.ox',modal).addEventListener('click',closeOffer);
}
function closeOffer(){modal.hidden=true;document.body.classList.remove('noscroll')}
modal.addEventListener('click',e=>{if(e.target===modal)closeOffer();const a=e.target.closest('[data-cta]');if(a)track('Offer button',{offer:a.dataset.cta})});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)closeOffer()});
/* the offers on the page: scroll down, then the row moves across and builds up to 1:1 coaching */
$$('[data-menu2]').forEach(el=>{
 const sec=el.closest('section');sec.className='offers';
 sec.innerHTML=`<div class="pg soc-hd"><div><p class="m">Work with me</p><h2 class="h2">Start free. Build up to me.</h2></div><div class="oarr"><button type="button" class="oa" data-d="-1" aria-label="Back">${ARW}</button><button type="button" class="oa" data-d="1" aria-label="Next">${ARW}</button></div></div>
  <div class="otrack" tabindex="0" aria-label="Ways to work with me, swipe across">${LADDER.map((k,i)=>`<button type="button" class="lcard mrow${k==='coach'?' hero':''}${k==='team'?' side':''}" data-t="${k}">${k==='coach'?'<span class="best">Best value</span>':''}<span class="lpic"><img alt="" width="900" height="${[420,480,540,620,780,520][i]}" src="${svgImg(PIC[OFF[k].pic](900,[420,480,540,620,780,520][i]))}"></span><span class="mk">Your match</span><span class="lstep">${k==='team'?'For teams':'Step '+(i+1)}</span><span class="on2">${TIER[k].n}</span><span class="of">${OFF[k].face}</span>${k==='coach'?'<span class="ov">What people get the most value out of</span>':''}<span class="tap">See what's in it <i class="ar">${ARW}</i></span></button>`).join('')}</div>
  <div class="pg"><div class="lrail"><i></i>${LADDER.map((k,i)=>`<b style="left:${i/5*100}%"${k==='coach'?' class="c"':''}></b>`).join('')}</div><p class="m oswipe">Swipe across</p></div>`;
 const tr=$('.otrack',sec),cards=$$('.lcard',sec),rail=$('.lrail i',sec),dots=$$('.lrail b',sec);
 cards.forEach(c=>c.addEventListener('click',()=>{if(c.dataset.t==='one'){track('Offer opened',{offer:'one'});location.href='/library'}else openOffer(c.dataset.t)}));
 let raf=0;
 const upd=()=>{raf=0;const m=Math.max(1,tr.scrollWidth-tr.clientWidth),e=tr.scrollLeft/m;rail.style.width=(e*100)+'%';dots.forEach((d,i)=>d.classList.toggle('on',e>=i/5-.02));
  if(tr.closest('[data-view]').hidden)return;const box=tr.getBoundingClientRect();cards.forEach(c=>{const r=c.getBoundingClientRect();if(r.left<box.right-40&&r.right>box.left+40&&!c.dataset.seen){c.dataset.seen=1;track('Offer seen',{offer:c.dataset.t})}})};
 tr.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(upd)},{passive:true});
 $$('.oa',sec).forEach(b=>b.addEventListener('click',()=>{const w=cards[0].getBoundingClientRect().width+16;tr.scrollBy({left:+b.dataset.d*w,behavior:RM?'auto':'smooth'})}));
 sec.addEventListener('click',e=>{const a=e.target.closest('[data-cta]');if(a)track('Offer button',{offer:a.dataset.cta})});
 requestAnimationFrame(upd);
});
/* horizontal bar charts that fill when they come into view; the top bar in signal */
function hbars(rows,unit){
 const mx=Math.max(...rows.map(r=>r[1]));let s='',y=0;
 rows.forEach((r,i)=>{const w=Math.max(10,r[1]/mx*560);
  s+=`<text x="0" y="${y+18}" font-family="Inter" font-size="17" font-weight="600" fill="${C.ink}">${r[0]}</text><rect class="hb" style="transform-origin:0 0" x="0" y="${y+32}" width="${w}" height="18" rx="9" fill="${i===0?C.sig:C.ink}"/><text x="${w+12}" y="${y+47}" font-family="Inter" font-size="16" font-weight="600" fill="${C.mute}">${r[2]}</text>`;y+=78});
 return `<svg viewBox="0 0 720 ${y-14}" role="img" aria-label="${unit}">${s}</svg>`;
}
const YT=[['Burnout recovery',122221,'122K'],['Signs of burnout',59160,'59K'],['How to recover from burnout',50065,'50K'],['Burnout symptoms',38769,'39K'],['How to deal with burnout',30676,'31K'],['How to avoid burnout as a startup founder',5322,'5K']];
const IG=[["Nobody is more dangerous than a dad in his late 30s",405,'405x'],['No time for exercise? I cannot accept',113,'113x'],["Stop doing these 10 things if you're burnt out",103,'103x'],['Skinny fat to this, in my 40s',71,'71x'],['The real cost of being a high achiever',46,'46x'],['The art of getting back to your prime',35,'35x'],['How I got jacked at 51',13,'13x']];
$$('[data-chart="yt"]').forEach(el=>el.innerHTML=hbars(YT,'YouTube searches a month, worldwide. Burnout recovery is highest at about 122 thousand.'));
$$('[data-chart="ig"]').forEach(el=>el.innerHTML=hbars(IG,'Times their usual views. The top post did 405 times its creator usual.'));
const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.querySelectorAll('.hb').forEach(b=>b.classList.add('on'));e.target.classList.add('on');io2.unobserve(e.target)}}),{rootMargin:'0px 0px -12% 0px'});
$$('[data-chart],.stats').forEach(el=>io2.observe(el));
/* the three signs that ride on the wave */
$$('.rd[data-d]').forEach(el=>{el.querySelector('.rs').innerHTML=`<svg viewBox="-290 -230 580 460" aria-hidden="true"><rect x="-290" y="-230" width="580" height="460" rx="40" fill="${C[el.dataset.c]}"/>${D[el.dataset.d](C.pencil,C[el.dataset.c])}</svg>`;prepLines(el)});

/* all programs on one page, grouped by what you do */
const PG=[
 ['work','Work and travel','weekg'],['health','Strength and health','kb2'],['sport','Your sport','rise2'],['polo','Water polo','waveg'],['team','Teams','radarg']];
const PROGS=[
 ['work','Leader Performance Program','6 weeks','Gym','Strength, energy and sleep habits for leaders.','/library/leader-performance-program'],
 ['work','The Corporate Athlete','8 weeks','Gym','Train, recover and perform at work like an athlete.','/library/the-corporate-athlete'],
 ['work','Women Leaders Performance','6 weeks','Gym or home','Strength, energy and stress control for women who lead.','/library/women-leaders-performance'],
 ['work','Travel Week Training','4 weeks','Hotel or gym','30 minute sessions for the road.','/library/travel-week-training'],
 ['health','Perimenopause Strength','8 weeks','Gym','Heavy, progressive lifting through hormonal change.',''],
 ['health','Menopause Strength','8 weeks','Gym','Heavier lifting for life after periods stop.',''],
 ['health','Strength for Bone Health','8 weeks','Gym','Heavy, progressive loading for bone strength. Check with your doctor first.',''],
 ['sport','Strength for Runners','6 weeks','Gym','Legs, hips and calves, for 5k to marathon.',''],
 ['sport','Strength for Golfers','4 weeks','Gym','Rotational power, hips and back.',''],
 ['sport','Strength for Tennis Players','6 weeks','Gym','Legs, shoulders and trunk.',''],
 ['sport','Strength for Boxing','4 weeks','Gym','Ground force, trunk and shoulders.',''],
 ['sport','Strength for Swimmers','6 weeks','Gym','Dryland lat, shoulder and trunk strength.',''],
 ['sport','Ski and Snowboard Pre Season','8 weeks','Gym','Legs, glutes and knees.',''],
 ['polo','Water Polo Hypertrophy','4 weeks','Gym','Muscle building for the pool.',''],
 ['polo','Water Polo Max Strength and Power','4 weeks','Gym','Strength and power in 4 weeks.',''],
 ['team','Team Program, 6 Weeks','6 weeks','Gym or home','One program for 10 or more people, with a team check in at week 3.','/?enquiry=corporate#contact'],
];
$$('[data-progs]').forEach(el=>{
 const pics={};PG.forEach(([g,,pic])=>pics[g]=svgImg(PIC[pic](800,500)));
 el.innerHTML=`<div class="pchips" role="tablist">${[['all','All']].concat(PG.map(g=>[g[0],g[1]])).map(([k,n],i)=>`<button type="button" class="pchip" data-g="${k}" aria-pressed="${i===0}">${n}</button>`).join('')}</div>
  ${PG.map(([g,n])=>`<section class="pgrp" data-g="${g}"><h2 class="h2">${n}</h2><div class="pgrid">${PROGS.filter(p=>p[0]===g).map(p=>`<a class="pcard" href="${p[5]||'/library/'+p[1].toLowerCase().replace(/ /g,'-')}" data-prog="${p[1]}"><img alt="" width="800" height="500" src="${pics[g]}"><h3>${p[1]}</h3><p class="ptags"><span>${p[2]}</span><span>3 a week</span><span>${p[3]}</span></p><p>${p[4]}</p><span class="tl">${g==='team'?'Enquire':'Buy in Bridge'} <i class="ar">${ARW}</i></span></a>`).join('')}</div></section>`).join('')}`;
 $$('.pchip',el).forEach(c=>c.addEventListener('click',()=>{const g=c.dataset.g;$$('.pchip',el).forEach(x=>x.setAttribute('aria-pressed',x===c));$$('.pgrp',el).forEach(s=>s.hidden=g!=='all'&&s.dataset.g!==g);track('Program filter',{group:g})}));
 el.addEventListener('click',e=>{const a=e.target.closest('.pcard');if(a)track('Program chosen',{program:a.dataset.prog})});
});

/* insights: every article gets its own drawing, in the Burnout page style */
const IC=[['perf','Performance'],['rec','Recovery'],['meth','Methodology'],['mind','Mindset and energy'],['nut','Nutrition and lifestyle']];
const INS=[
 ['mind','18 Jan 2026','4 min','CEO Burnout Recovery Protocol: A Practical, Evidence Aware Starting Point','Cut the load first. Then sleep. Then training.','battery','butter','A','/insights/ceo-burnout-recovery-protocol'],
 ['nut','14 Mar 2026','','Creatine for Executives: A Practical, Evidence Based Guide','What it does, how to take it, what it does for your brain.','spark','sky','B','/insights/creatine-complete-guide-for-executives'],
 ['rec','10 Mar 2026','','How to Improve Sleep Quality: Practical Steps That Help','Same wake time. Dark room. Morning light. Less late caffeine.','bed','mint','C','/insights/how-to-improve-sleep-quality'],
 ['rec','7 Mar 2026','','How to Boost Your HRV: A Practical, Evidence Aware Guide','Read the trend, not the daily score.','heart','butter','B','/insights/how-to-boost-your-hrv'],
 ['nut','3 Mar 2026','','How to Lose Fat Without Losing Performance','Lose the fat. Keep the strength.','fall','sky','A','/insights/how-to-lose-fat-without-losing-performance'],
 ['perf','28 Feb 2026','','How to Do a Chin Up: A Practical Progression From Your First Rep to More Reps','From hangs and rows to your first full rep.','rack','mint','A','/insights/how-to-do-a-chin-up'],
 ['meth','25 Feb 2026','','Periodisation for Non Athletes: A Practical Guide to Training Phases','Plan your training in phases, like an athlete.','week','butter','C','/insights/periodisation-for-non-athletes-training-phases'],
 ['nut','20 Feb 2026','','Alcohol and Performance: What the Data Says','What a drink does to your sleep and recovery.','plug','sky','C','/insights/alcohol-and-performance-what-data-says'],
 ['rec','10 Feb 2026','','WHOOP for Business: A Practical Guide to Performance Data','Use your wearable to plan, not to worry.','watch','mint','B','/insights/whoop-for-business-performance-data-guide'],
 ['meth','30 Jan 2026','','Olympic Training Principles for Sustainable Business Performance','How Olympians manage load, for your work week.','wave','butter','A','/insights/olympic-training-principles-business-performance'],
 ['perf','5 Jan 2026','','Executive Fitness After 40: A Practical Strength, Cardio and Recovery Plan','Strength, cardio and recovery after 40.','kb','sky','B','/insights/executive-fitness-program-strength-cardio-recovery'],
 ['mind','22 Dec 2025','','Morning Routines for Executives: Use Data, Not Podcasts','Protect sleep. Get light. Track what helps.','clock','mint','A','/insights/morning-routine-executives-data-not-podcasts'],
 ['perf','10 Dec 2025','','Zone 2 Training for Busy Professionals: A Practical Guide','Easy cardio that fits a busy week.','rise','butter','C','/insights/zone-2-training-busy-professionals'],
 ['mind','28 Nov 2025','','A Founder’s Guide to a Practical Stress Management System','A weekly check on load, recovery and stress.','phone','sky','A','/insights/founder-guide-stress-management-system'],
 ['perf','15 Nov 2025','','VO2 Max for Executives: A Useful Fitness and Longevity Metric','What it shows, how to test it, how to raise it.','radar','mint','C','/insights/vo2-max-for-executives-longevity-metric']];
const icName=k=>(IC.find(c=>c[0]===k)||[,''])[1];
const insPic=(r,w,h)=>{try{return svgImg(collage({W:w,H:h,lay:r[7],draw:r[5],col:r[6],alt:''}))}catch(e){return ''}};
$$('[data-ins]').forEach(el=>{
 const card=(r,big)=>`<a class="icard${big?' ibig':''}" href="${r[8]}" data-g="${r[0]}" data-ins-t="${r[3]}"><img alt="" width="${big?1200:800}" height="${big?620:500}" src="${insPic(r,big?1200:800,big?620:500)}"><div class="ibody"><p class="imeta"><span>${icName(r[0])}</span><span>${r[1]}</span></p><h3>${r[3]}</h3><p>${r[4]}</p><span class="tl">Read <i class="ar">${ARW}</i></span></div></a>`;
 el.innerHTML=`<div class="pchips">${[['all','All']].concat(IC).map(([k,n],i)=>`<button type="button" class="pchip" data-g="${k}" aria-pressed="${i===0}">${n}</button>`).join('')}</div>
  <div class="ifeat">${card(INS[0],true)}</div><div class="igrid">${INS.slice(1).map(r=>card(r)).join('')}</div>`;
 $$('.pchip',el).forEach(c=>c.addEventListener('click',()=>{const g=c.dataset.g;$$('.pchip',el).forEach(x=>x.setAttribute('aria-pressed',x===c));$$('.icard',el).forEach(a=>a.hidden=g!=='all'&&a.dataset.g!==g);track('Insight filter',{category:g})}));
 el.addEventListener('click',e=>{const a=e.target.closest('.icard');if(a)track('Insight opened',{title:a.dataset.insT})});
});
/* one article page, built the same way */
$$('[data-art-pic]').forEach(el=>{el.innerHTML=`<img alt="A flat battery drawn on butter yellow" width="1600" height="760" src="${insPic(INS[0],1600,760)}">`});
$$('.astep[data-d]').forEach(el=>{el.querySelector('.rs').innerHTML=`<svg viewBox="-290 -230 580 460" aria-hidden="true"><rect x="-290" y="-230" width="580" height="460" rx="40" fill="${C[el.dataset.c]}"/>${D[el.dataset.d](C.pencil,C[el.dataset.c])}</svg>`});

requestAnimationFrame(()=>$$('.astep').forEach(li=>pio.observe(li)));

/* about: the story in four drawn chapters */
const ATL=[
 ['wave','sky','The player','Played water polo in Serbia, home of the three time Olympic champions, and in New Zealand.'],
 ['kb','butter','The coach of coaches','TRX Master Trainer for 15 years. TriggerPoint Master Trainer for 9. Taught courses to fitness coaches.'],
 ['plane','mint','Olympic sport','National Lead since 2021. Four international campaigns, Paris 2024 included.'],
 ['watch','sky','Your week','Founded Otion in 2023. Now I coach 30+ executives to train like athletes, in the time they have.']];
$$('[data-atl]').forEach(el=>{el.innerHTML=ATL.map(([d,c,h,p],i)=>`<li><div class="sp">${tile(d,c)}</div><p class="sh">${i+1}</p><h3>${h}</h3><p>${p}</p></li>`).join('');requestAnimationFrame(()=>$$('li',el).forEach(li=>pio.observe(li)))});

$$('.cut').forEach(c=>new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){c.classList.add('on');o.disconnect()}}),{rootMargin:'0px 0px -15% 0px'}).observe(c));
/* ---------- loop ---------- */
let view='start',ticking=false;
const views=$$('[data-view]').map(v=>v.dataset.view);
const NAMES={burn:'Burnout',junk:'No junk',score:'Score',feel:'Feel great',fit:'Can I help?'};
function tick(){
 ticking=false;
 const v=$(`[data-view="${view}"]`), vh=innerHeight, nav=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav'))||64;
 $$('[data-scene]',v).forEach(sec=>{const r=sec.getBoundingClientRect();if(r.bottom<-vh||r.top>vh*1.5)return;
  const tb=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tabs'))||0;const p=clamp((nav+tb-r.top)/Math.max(1,r.height-(vh-nav-tb)));S[sec.dataset.scene]&&S[sec.dataset.scene](p,$('.stage',sec),sec)});
 $$('.card .pic,.win .pic,.guide .pic,.s4-hero .pic',v).forEach(svg=>{const r=svg.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;depth(svg,clamp((vh-r.top)/(vh+r.height)))});
}
const req=()=>{if(!ticking){ticking=true;requestAnimationFrame(tick)}};
addEventListener('scroll',req,{passive:true});
addEventListener('resize',()=>{railSize();yearStrip();req()});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}}),{rootMargin:'0px 0px -10% 0px'});
$$('.rv:not(.on)').forEach(e=>io.observe(e));
function show(){
 let h=views[0];
 view=h; $$('[data-view]').forEach(v=>v.hidden=v.dataset.view!==h);
 const v=$(`[data-view="${h}"]`), i=views.indexOf(h);
 $$('.tabs a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+h?'page':'false'));
 scrollTo(0,0); prepLines(v); railSize(); yearStrip(); if(h==='home')assemble();
 $$('.pic',v).forEach(s=>{if(!s.closest('.s1-pic')&&!s.closest('.yp'))pio.observe(s.parentElement)});
 $$('.sc',v).forEach(()=>{});
 requestAnimationFrame(tick);
}

$$('.sw [data-go]').forEach(b=>b.addEventListener('click',()=>{let i=views.indexOf(view)+ +b.dataset.go;if(i<0)i=4;if(i>4)i=0;location.hash=views[i]}));
$$('[data-to]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();document.getElementById(a.dataset.to).scrollIntoView({behavior:RM?'auto':'smooth'})}));
if(document.fonts)document.fonts.ready.then(()=>{railSize();yearStrip();req()});
addEventListener('load',()=>{railSize();yearStrip();req()});
show();
if(opts&&opts.seatsLine){
 opts.seatsLine().then(line=>{
  if(!line)return;
  const fill=()=>$$('[data-seats]').forEach(e=>{if(e.textContent!==line)e.textContent=line});
  fill(); new MutationObserver(fill).observe(document.body,{childList:true,subtree:true});
 }).catch(()=>{});
}
}

}
