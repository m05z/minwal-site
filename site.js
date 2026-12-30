{const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,byId=Object.fromEntries(STYLES.map(s=>[s.id,s]));
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};let lang=/^ar/.test(navigator.language||'ar')||!new URLSearchParams(location.search).has('en')?'ar':'en';if(new URLSearchParams(location.search).has('en'))lang='en';
const T=k=>SITE[lang][k]??SITE.ar[k];
const say=(k,a)=>{let i=0;return CREWT[lang][k].replace(/%(?:(\d)\$)?(?:@|lld)/g,(_,n)=>{const v=String(a[n?n-1:i++]);return lang==='ar'?digits(v,'arab'):v})};

/* المصادر: مقطعا فيديو بقناعهما، وصور ثابتة */
const pod=$('vp');pod.packed=true;pod.play().catch(()=>{});
const SRC={pod:{v:pod,box:BOX.podcast}},WALL={phone:['#F39A2B','#D9731A'],glasses:['#E9BE3C','#C89312'],thobe:['#C9793C','#8E4A20'],smile:['#4A5146','#262B24']};
async function person(k){const p=PEOPLE[k],im=new Image();im.src=p.src;await im.decode();const c=el('canvas',{width:1440,height:1280}),x=c.getContext('2d'),g=x.createRadialGradient(360,480,60,360,640,900);g.addColorStop(0,WALL[k][0]);g.addColorStop(1,WALL[k][1]);x.fillStyle=g;x.fillRect(0,0,720,1280);const s=Math.min(700/(p.w*p.iw),930/(p.h*p.ih)),X=360-(p.x+p.w/2)*p.iw*s,Y=1280-(p.y+p.h)*p.ih*s;x.drawImage(im,X,Y,p.iw*s,p.ih*s);
  const m=new OffscreenCanvas(720,1280),q=m.getContext('2d');q.drawImage(im,X,Y,p.iw*s,p.ih*s);q.globalCompositeOperation='source-in';q.fillStyle='#fff';q.fillRect(0,0,720,1280);x.fillStyle='#000';x.fillRect(720,0,720,1280);x.drawImage(m,720,0);c.packed=true;SRC[k]={v:c,still:true,box:{x:.5-p.w*p.iw*s/1440,y:1-p.h*p.ih*s/1280,w:p.w*p.iw*s/720,h:p.h*p.ih*s/1280,crop:true}}}
async function snow(){const im=new Image();im.src='assets/snow.webp';await im.decode();const c=el('canvas',{width:1440,height:1280});c.getContext('2d').drawImage(im,0,0);c.packed=true;SRC.snow={v:c,still:true,box:BOX.snow}}

/* النسيج: كل وكيل يمرر خيطه، والقماش يكتمل مع الريل */
const loom=$('loom'),lx=loom.getContext('2d'),PAL=['#F6B21B','#EE5A36','#FBF1DD','#0B7F74','#F6A3C0','#C41E3A'];let woven=0,goal=0,cell=15,cols=0,rows=0,done=0;
const motif=(c,r)=>{const m=Math.floor(r/22),y=r%22,x=Math.abs(((c+(m%2?11:0))%22)-11);if(y<2)return PAL[m%6];if(y<4)return'#101E5C';const d=x+Math.abs(y-13);if(y===4||y===21)return PAL[(m+2)%6];return d<3?PAL[(m+1)%6]:d<5?'#101E5C':d<7?PAL[m%6]:d<8?PAL[2]:(c+r)%7===0?PAL[(m+3)%6]:'#2743B5'};
function size(){const b=loom.getBoundingClientRect(),k=Math.min(2,devicePixelRatio);loom.width=b.width*k;loom.height=b.height*k;lx.setTransform(k,0,0,k,0,0);cols=Math.ceil(b.width/cell);rows=Math.ceil(b.height/cell);done=0;lx.clearRect(0,0,b.width,b.height);for(let c=0;c<cols;c++){lx.fillStyle=c%2?'#3E59C8':'#5B74DC';lx.fillRect(c*cell+cell*.3,0,cell*.34,b.height)}}
function weave(dt){if(woven>goal){woven=goal;size()}woven=calm?goal:Math.min(goal,woven+dt*.42);const n=Math.floor(woven*rows*cols);for(;done<n;done++){const r=rows-1-Math.floor(done/cols),i=done%cols,c=(rows-1-r)%2?cols-1-i:i,over=(c+r)%2;lx.fillStyle=motif(c,r);lx.fillRect(c*cell-.5,r*cell+1,cell+1,cell-2);if(!over){lx.fillStyle='#0000001f';lx.fillRect(c*cell+cell*.25,r*cell+1,cell*.5,cell-2)}else{lx.fillStyle='#ffffff26';lx.fillRect(c*cell,r*cell+1,cell,2.5)}}}

/* الفريق في الواجهة الأولى */
const pin=$('pin'),live=new CrewLive({canvas:$('live'),byId,rules:RULES,shared:SHARED,i18n:I18N,say,
  note:(i,x)=>{$('note').textContent=x;$('empty').hidden=i>0},point:(x,y)=>{pin.style.left=clamp(x/W,.2,.8)*100+'%';pin.style.top=clamp(y/H,.04,.92)*100+'%'},
  agent:i=>{pin.hidden=i==null||i===0;if(i!=null){pin.textContent=T('team')[i];pin.style.background=AGENT_COL[i];goal=(i+1)/6}[...$('team').children].forEach((l,k)=>{l.className=k===i?'on':i==null||k<i?'past':'';l.style.background=k===i?AGENT_COL[k]:''})},
  finish:()=>{goal=1;$('again').hidden=live.choices<2}});
let turn=0,ex=0,custom=false;const srcFor=b=>custom?SRC.phone:SRC[T('ideas')[ex][2]]||SRC.phone;
const start=n=>{turn=n;goal=0;woven=0;size();$('again').hidden=true;$('empty').hidden=false;live.s=null;const c=$('live');c.getContext('2d').clearRect(0,0,c.width,c.height);live.pace=calm?.3:1;live.run($('brief').value.trim(),lang,srcFor(),n)};
$('ask').onsubmit=e=>{e.preventDefault();if($('brief').value.trim().length>3){start(0);if(innerWidth<900)document.querySelector('.stage').scrollIntoView({block:'center',behavior:calm?'auto':'smooth'})}};$('again').onclick=()=>start(turn+1);
$('brief').oninput=()=>{custom=true;chips()};
const chips=()=>$('chips').replaceChildren(...T('ideas').map(([n,b],i)=>{const x=el('button',{type:'button',textContent:n,onclick:()=>{custom=false;ex=i;$('brief').value=b;chips();start(0)}});x.setAttribute('aria-pressed',!custom&&i===ex);return x}));

/* الريلز الحية في الصفحة: نرسم الظاهر فقط */
const reels=[];const see=new IntersectionObserver(es=>es.forEach(e=>{const r=reels.find(r=>r.f===e.target);if(r)r.on=e.isIntersecting}),{rootMargin:'80px'});
function reel(box,src,id,over,cap){const c=el('canvas',{width:360,height:640}),f=el('figure',{},c,el('figcaption',{textContent:cap||(id?(lang==='ar'?byId[id].name.ar:byId[id].name.en):'')}));c.setAttribute('role','img');c.setAttribute('aria-label',f.textContent);box.append(f);const r={f,c,src,id,over,on:false,t:reels.length*.37};if(id){r.R=new CrewLive({canvas:c,byId,rules:RULES,shared:SHARED,i18n:I18N,agent(){}});r.R.s={style:byId[id],lang,src:SRC[src]||SRC.phone,look:{},content:over||{},t:0};r.R.live=true}else if(src==='pod'){c.width=720;c.height=587;c.style.aspectRatio='720/587'}reels.push(r);see.observe(f)}
const raw=r=>{const v=(SRC[r.src]||{}).v,x=r.c.getContext('2d');if(!v)return;const w=(v.videoWidth||v.width)/2,h=v.videoHeight||v.height;if(!w)return;if(r.src==='pod')x.drawImage(v,0,h-587,w,587,0,0,720,587);else x.drawImage(v,0,0,w,h,0,0,360,640)};
const CAST=['phone','glasses','thobe','smile'];
function page(){document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';document.title=T('title');$('lang').textContent=lang==='ar'?'English':'العربية';document.querySelectorAll('[data-t]').forEach(e=>e.textContent=T(e.dataset.t));document.querySelectorAll('[data-a]').forEach(e=>e.setAttribute('aria-label',T(e.dataset.a)));document.querySelectorAll('.logo').forEach(e=>e.textContent=lang==='ar'?'منوال':'Minwal');document.querySelectorAll('.shots img').forEach((i,k)=>i.alt=T('shots')[k]);
  $('team').replaceChildren(...T('team').map(n=>el('li',{textContent:n})));$('feats').replaceChildren(...T('feats').map(([b,x])=>el('li',{},el('b',{textContent:b}),x)));$('credits').textContent=T('credits');
  reels.length=0;see.disconnect();for(const k of['pod','film','rail'])$(k).replaceChildren();
  for(const k of['pod','film']){reel($(k),T(k)[0][0],null,null,T('before'));for(const[s,id,o]of T(k))reel($(k),s,id,o)}
  STYLES.filter(s=>!s.mix).forEach((s,i)=>reel($('rail'),{madar:'thobe',sada:'smile',iltifaf:'glasses'}[s.id]||CAST[i%4],s.id));$('brief').value=T('ideas')[ex][1];chips()}
$('lang').onclick=()=>{lang=lang==='ar'?'en':'ar';history.replaceState(null,'',lang==='en'?'?en':location.pathname);custom=false;page();start(0)};
let last=0,k=0,hero=true;new IntersectionObserver(e=>hero=e[0].isIntersecting).observe($('live'));
function loop(n){const dt=Math.min(.1,(n-last)/1000);last=n;if(!document.hidden){weave(dt);if(hero&&live.live)live.tick(dt);const v=reels.filter(r=>r.on);v.forEach(r=>r.t+=dt);for(let i=0;i<Math.min(2,v.length);i++){const r=v[k++%v.length];if(r.id){r.R.s.t=calm?r.R.s.style.duration*.7:r.t%r.R.s.style.duration;r.R.draw()}else raw(r)}}requestAnimationFrame(loop)}
page();size();let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{size()},200)});
Promise.all([...CAST.map(person),snow(),...[...new Set(STYLES.flatMap(s=>Object.values(s.fonts).map(f=>`${f.weight||400} 40px "${f.family}"`)))].map(f=>document.fonts.load(f,'قهوة 123 Ab'))]).then(()=>{page();window.READY=true;start(0);requestAnimationFrame(loop)});
window.SITE_API={live,reels,SRC,start,byId}}
