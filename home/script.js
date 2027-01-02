const P='projects/',HN=P+'creative-hanoi-concept-calendar/img/',MP=P+'miss-peregrine-home-for-perculiar-children/img/',MC=P+'mascot-hoi-rong-ha-long/img/',RC=P+'royal-city-he-dai-canh-vietlenscape/img/',AL=P+'alluvia-chocolate-packaging/img/',SE=P+'sun-elite-halong/img/';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)').matches,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const el=(h,p)=>{const t=document.createElement('template');t.innerHTML=h;const n=t.content.firstElementChild;p.append(n);return n};

/* the name always fills the full width */
const fit=()=>$$('.fit').forEach(w=>{const s=w.firstElementChild;w.style.fontSize='100px';s.style.display='inline-block';const k=w.clientWidth/s.getBoundingClientRect().width;w.style.fontSize=100*k*.985+'px'});

const size=()=>{fit();layoutBits()};

/* MY WORK: letters tumble down while the characters float up */
const letters=$$('.fall h2 b'),bits=[[HN+'o_moto.webp',6,16,1,.9],[MC+'o_long.webp',74,17,-8,1.35],[MP+'o_bird.webp',30,14,7,1.6],[RC+'o_camera.webp',50,19,5,1.1],[HN+'o_stool.webp',88,10,12,.8],[MP+'o_peregrine.webp',12,13,-6,2],[MC+'o_rua.webp',61,13,9,2.1],[MC+'o_sua.webp',35,13,-9,2.5]].map(([s,x,w,r,v])=>({n:el(`<img src="${s}" alt="" style="left:${x}%;width:${w}vw;min-width:84px">`,$('.bits')),r,v}));
const title=$('.fall h2'),fall=$('.fall'),foot=$('footer'),dock=$('.dock');
function layoutBits(){const r=fall.getBoundingClientRect(),p=clamp(-r.top/(r.height-innerHeight)),h=innerHeight;
  /* every letter lands inside the screen, above the menu, so none is ever cut */
  const room=clamp(h-title.offsetTop-title.offsetHeight-h*.17,0,Math.max(90,innerWidth*.13));
  letters.forEach((l,i)=>{const q=clamp((p-.08-i*.03)/.6),d=q<1?q*q*(3-2*q):1;l.style.transform=calm?'':`translate(${d*(i-2.5)*.7}vw,${d*room*[.35,.8,.2,1,.55,.9][i]}px) rotate(${d*[-8,10,-5,15,6,-16][i]}deg)`});
  bits.forEach((b,i)=>{const y=calm?h*(.62+(i%2)*.12):h*(1.05+b.v*.55-p*(1.55+b.v*.75));b.n.style.visibility=y>h*1.02?'hidden':'visible';b.n.style.transform=`translateY(${y}px) rotate(${b.r*(calm?1:1+p*2)}deg)`})}
const near=()=>{document.body.classList.toggle('past',scrollY>innerHeight*.45);dock.classList.toggle('off',document.documentElement.scrollHeight-scrollY-innerHeight<foot.offsetHeight*.55);layoutBits();if(!matchMedia('(hover:hover)').matches)pick(names.map(a=>[Math.abs(a.getBoundingClientRect().top+a.offsetHeight/2-innerHeight*.5),a]).sort((a,b)=>a[0]-b[0])[0][1])};

/* big words with pictures behind them */
const names=$$('.names a'),sets=[[MP+'book-flat-book.webp',MP+'o_house.webp',MP+'c_emma.webp'],[AL+'bar.webp',AL+'z_chuoi.webp',AL+'key.webp'],[SE+'b_peak.webp',SE+'layers.webp',SE+'dragon.webp'],[MC+'o_gorden.webp',MC+'o_so.webp',MC+'o_sua.webp']],spots=[['left:7%;top:16%',-7],['right:7%;top:12%',8],['right:13%;bottom:9%',-5]];
const pops=sets.map(s=>s.map((f,i)=>el(`<img src="${f}" alt="" loading="lazy" style="${spots[i][0]};--t:${spots[i][1]}deg;max-height:${i?36:52}%;max-width:${i?19:21}%">`,$('.pops'))));
const pick=a=>names.forEach((n,i)=>{const on=n===a;n.classList.toggle('on',on);pops[i].forEach(p=>p.classList.toggle('on',on))});
names.forEach(a=>{a.onpointerenter=a.onfocus=()=>pick(a)});pick(names[0]);

/* sketchbook: drag sideways */
const feed=$('.feed'),pill=$('.drag');
[[MP+'r6.webp','Time spiral, first rough paint',1.39,300],[HN+'k_skater.webp','Skater in the park',.9,430],[MC+'k_gorden.webp','Gorden Hải, line drawing',1,340],[SE+'line-2.webp','Ha Long peaks, outline',1.76,300],[MC+'s_long.webp','Long Long in clay, before paint',1.46,340],[RC+'9273.webp','Poses for the Royal City mascot',1.74,330],[MP+'k2.webp','Inside the house, planning the view',1.38,300],[HN+'k_may.webp','A rest on a motorbike, in line',.956,430],[SE+'pieces.webp','Every sheet of the sculpture, laid out to cut',1.76,320],[MC+'k_so.webp','Sò Mộc, line drawing',1,340],[RC+'8740.webp','The camera island, one pencil pass',1.37,340],[MP+'r4.webp','Cave of smoke, first rough paint',1.376,300]].forEach(([s,c,a,h])=>el(`<figure><div style="--h:clamp(${h*.68|0}px,${(h/14.4).toFixed(1)}vw,${h*1.2|0}px);--a:${a}"><img src="${s}" alt="${c}" loading="lazy" draggable="false"></div><figcaption>${c}</figcaption></figure>`,feed));
let held=false,lx=0,v=0;feed.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;held=true;lx=e.clientX;v=0;feed.classList.add('grab')});
addEventListener('pointermove',e=>{pill.style.transform=`translate(${e.clientX-46}px,${e.clientY-58}px)`;if(held){v=lx-e.clientX;feed.scrollLeft+=v;lx=e.clientX}});
const drop=()=>{if(!held)return;held=false;feed.classList.remove('grab');(function g(){if(held||Math.abs(v)<.4)return;feed.scrollLeft+=v;v*=.94;requestAnimationFrame(g)})()};addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
feed.onpointerenter=e=>pill.classList.toggle('on',e.pointerType==='mouse');feed.onpointerleave=()=>pill.classList.remove('on');

addEventListener('scroll',near,{passive:true});addEventListener('resize',()=>{size();near()});size();near();document.fonts.ready.then(size);

/* Nyota only runs while on screen. Chrome can claim the Safari file but show it on black, so only Safari gets it */
const ny=$('.nyota video');if(!(/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent)||/iPhone|iPad/.test(navigator.userAgent))){ny.querySelector('source').remove();ny.load()}
if(!calm)new IntersectionObserver(e=>e[0].isIntersecting?ny.play().catch(()=>{}):ny.pause(),{rootMargin:'200px'}).observe(ny);
