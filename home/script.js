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

/* Nyota draws while she is on screen. Chrome can claim the Safari file but show it on black, so only Safari gets it */
const ny=$('.nyota video');if(!(/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent)||/iPhone|iPad/.test(navigator.userAgent))){ny.querySelector('source').remove();ny.load()}
/* her eyes, and the cat's, follow the cursor. Picture rows: open without pupils, all pupil, half shut, shut.
   The maps say where a point on each eye sits in the film. Nobody moving? Then both look at the drawing */
const EY={"boxes":[[255,246,531,374],[771,409,897,467]],"map":{"nL":[[473.1898,-3.5049,-0.5912,0.6436,49.5725,0.1823,-0.4686,-2.71,0.4201,-0.9004],[314.0341,-46.3216,-1.4225,1.593,-10.3214,1.0395,-0.0947,-2.836,0.2804,-0.3286]],"nR":[[304.6556,-0.834,1.2586,-1.516,43.8772,0.5668,-0.5116,4.4806,-0.508,-1.0866],[318.2551,-46.2038,-1.4464,1.6126,7.9453,-1.1397,0.1192,-2.989,0.2973,0.3732]],"cL":[[867.4292,0.6508,2.5207,0.0026,21.0181,0.0427,-0.0815,2.5542,0.0027,-0.0825],[447.1285,-20.05,-4.5393,0.0734,1.9365,-0.0294,-0.0159,-4.4964,0.0726,-0.016]],"cR":[[796.5051,0.5069,2.7794,0.0038,20.7824,0.0417,-0.0796,2.8126,0.0039,-0.0806],[440.5946,-19.9501,-4.4885,0.0727,1.9148,-0.0292,-0.0157,-4.4461,0.0719,-0.0157]]},"row":128};
if(!calm){const cv=$('.nyota canvas'),g=cv.getContext('2d'),tmp=document.createElement('canvas'),o=tmp.getContext('2d'),pic=new Image();tmp.width=1080;tmp.height=810;pic.src='home/img/nyota-eyes.webp';
  const who=[{b:EY.boxes[0],sx:0,at:[393,310],idle:[.12,-1],maps:['nL','nR'],r:[1.27,1.27],go:.82,lim:1.1,x:.12,y:-1},{b:EY.boxes[1],sx:EY.boxes[0][2]-EY.boxes[0][0],at:[834,438],idle:[-1,-.45],maps:['cL','cR'],r:[.435,.53],go:.36,lim:.86,x:-1,y:-.45}];
  const spot=(m,x,y)=>m.map(c=>{let s=0,k=0;for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)s+=c[k++]*x**i*y**j;return s});
  let mouse=null,seen=-1e9,on=false,blink=performance.now()+2500,raf=0;
  const see=e=>{const p=e.touches?e.touches[0]:e;if(p){mouse=[p.clientX,p.clientY];seen=performance.now()}};addEventListener('pointermove',see,{passive:true});addEventListener('touchmove',see,{passive:true});addEventListener('pointerdown',see,{passive:true});document.documentElement.addEventListener('pointerleave',()=>seen=-1e9);
  const tick=now=>{raf=on?requestAnimationFrame(tick):0;if(!pic.naturalWidth)return;const R=cv.getBoundingClientRect(),k=R.width/1080,live=mouse&&now-seen<5000;g.clearRect(0,0,1080,810);
    let lid=0;const d=now-blink;if(d>0){lid=d<50||d>150?2:3;if(d>200){lid=0;blink=now+2200+Math.random()*3600}}
    who.forEach((w,n)=>{let [tx,ty]=w.idle;if(live){const dx=mouse[0]-R.left-w.at[0]*k,dy=mouse[1]-R.top-w.at[1]*k,l=Math.hypot(dx,dy)+70*k;tx=dx/l;ty=-dy/l}w.x+=(tx-w.x)*.16;w.y+=(ty-w.y)*.16;
      const [x0,y0,x1,y1]=w.b,W=x1-x0,H=y1-y0,put=(c,row)=>c.drawImage(pic,w.sx,row*EY.row,W,H,x0,y0,W,H);if(!n&&lid)return put(g,lid);put(g,0);
      o.clearRect(x0,y0,W,H);o.globalCompositeOperation='source-over';o.beginPath();w.maps.forEach(m=>{for(let i=0;i<=56;i++){const a=i/56*2*Math.PI;let x=w.x*w.go+w.r[0]*Math.cos(a),y=w.y*w.go+w.r[1]*Math.sin(a);const l=Math.hypot(x,y);if(l>w.lim){x*=w.lim/l;y*=w.lim/l}const p=spot(EY.map[m],x,y);i?o.lineTo(...p):o.moveTo(...p)}o.closePath()});o.fillStyle='#000';o.fill();o.globalCompositeOperation='source-in';put(o,1);g.drawImage(tmp,x0,y0,W,H,x0,y0,W,H)})};
  new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on){ny.play().catch(()=>{});raf||=requestAnimationFrame(tick)}else ny.pause()},{rootMargin:'200px'}).observe(ny)}
