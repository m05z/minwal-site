/* محرك منوال للمعاينة — يفسّر «صيغة منوال» (styles/FORMAT.md). النظير في Swift: ios/Minwal/Engine. */
const W=1080,H=1920,SAFE={top:200,bottom:1560,left:64,right:1016};
/* هامش Meta المعلن لإعلانات Reels: 14% أعلى و35% أسفل و6% لكل جانب */
const ADS={top:269,bottom:1248,left:65,right:1015};
const EASE={linear:p=>p,in:p=>p*p*p,out:p=>1-(1-p)**3,inout:p=>p<.5?4*p*p*p:1-(-2*p+2)**3/2,expo:p=>p>=1?1:1-2**(-10*p),back:p=>1+2.2*(p-1)**3+1.2*(p-1)**2,step:p=>p>=1?1:0};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const AR='٠١٢٣٤٥٦٧٨٩';
const digits=(s,m)=>m==='latn'?s.replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/٪/g,'%').replace(/٫/g,'.'):s.replace(/[0-9]/g,d=>AR[d]).replace(/%/g,'٪').replace(/([٠-٩])\.([٠-٩])/g,'$1٫$2');
/* موضع الكشيدة: بعد حرف يتصل بما بعده، مع منع «لا» وتفضيل السين والصاد وما قبل التاء المربوطة */
function autoKashida(s){if(s.includes('ـ')||/\s/.test(s.trim()))return s;const D='بتثجحخسشصضطظعغفقكلمنهيئ',isM=c=>/[\u064B-\u0652\u0670]/.test(c);let best=-1,sc=-1;
  for(let i=0;i<s.length-1;i++){if(!D.includes(s[i]))continue;let j=i+1;while(j<s.length&&isM(s[j]))j++;const n=s[j];if(!n||!/[\u0621-\u064A]/.test(n)||n==='ء')continue;if(s[i]==='ل'&&'اأإآ'.includes(n))continue;
    const v=('سشصض'.includes(s[i])?3:0)+('ةهدذ'.includes(n)&&j===s.length-1?2:0)+i*.1;if(v>=sc){sc=v;best=j}}
  return best<0?s:s.slice(0,best)+'ـ'+s.slice(best)}
/* خطوط تنقصها حروف تركية: يحل محلها خط كامل من المجموعة نفسها */
const SUB={tr:{'IBM Plex Sans Arabic':'Readex Pro','Aref Ruqaa':'Reem Kufi'}};
/* مشهد السؤال يطول مع عدد كلماته حتى يُقرأ */
const questionTime=(q,s)=>Math.max(q.duration,.8+.22*Math.min(12,String(s||'').split(/\s+/).filter(Boolean).length));
const rnd=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
/* زمن الريل ← زمن النمط: المقدمة والخاتمة بسرعتهما، والوسط يتمدد */
function styleTime(st,rt,total){const D=st.duration,[a,b]=st.hold||[D/2,D/2];if(Math.abs(total-D)<.01)return rt;
  const tail=D-b;if(total<a+tail)return rt/total*D;if(rt<a)return rt;if(rt>total-tail)return D-(total-rt);return a+(rt-a)/(total-a-tail)*(b-a)}

class Renderer{
  constructor(ctx){this.c=ctx;this.boxes=[];this.tmp=new Map()}
  num(v,d=0){if(v==null)return d;if(typeof v==='number')return v;
    if(v.k){const k=v.k,t=this.t;if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0]){const[a,x]=k[i-1],[b,y,e]=k[i];return x+(y-x)*EASE[e||'inout']((t-a)/(b-a))}return k[k.length-1][1]}
    if(v.wave){const[b,a,p,o=0]=v.wave;return b+a*Math.sin((this.rt/p+o)*2*Math.PI)}
    if(typeof v==='string'){const n=parseFloat(digits(String(this.str(v)),'latn'));return isNaN(n)?d:n}return d}
  col(s){if(!s)return'transparent';if(s[0]==='$')s=this.str(s);if(s[0]!=='@')return s;let[n,a]=s.slice(1).split('/');let h=this.pal[n]||'#f0f';if(!a)return h;
    const v=parseInt(h.slice(1),16);return`rgba(${v>>16},${v>>8&255},${v&255},${a/100})`}
  str(s){if(typeof s!=='string')return s;if(s==='$n')return String(this.i+1);
    if(s.startsWith('$.'))return this.item?.[s.slice(2)]??'';if(s[0]==='$')return this.content[s.slice(1)]??'';return s}
  /* نص ثابت داخل المشهد، مثل «المجموع»، يُترجم من جدول الأسماء */
  txt(L){let s=String(this.str(L.text)??'');if(!this.rtl&&L.text?.[0]!=='$')s=this.opt.labels?.[s]||s;if(L.count){const c=L.count;s=s.replace('{n}',this.num(c.v).toFixed(c.dp||0))}return digits(s,this.opt.digits)}
  font(L,size){const f=L.face||this.st.fonts[L.font||'main'];return`${(!L.face&&L.weight)||f.weight||400} ${size}px "${SUB[this.lang]?.[f.family]||f.family}"`}
  /* معرّف الحقل الذي يعرضه النص: يربط اللمس على المعاينة بالحقل نفسه */
  slot(L){const s=L.text;if(typeof s!=='string'||s==='$n')return null;if(s.startsWith('$.'))return this.list?`${this.pre}${this.list}.${this.i}.${s.slice(2)}`:null;return s[0]==='$'?this.pre+s.slice(1):null}
  uf(){if(this.flip)this.c.scale(-1,1)}
  look(id,w,h){const c=this.c,q=id&&(id==='subject'?this.opt.look?.subject:this.opt.look?.text?.[id]);if(!q)return;c.translate((q.dx||0)*(w||1),(q.dy||0)*(h||1));if(q.r)c.rotate((this.flip?-1:1)*q.r*Math.PI/180);if(q.s)c.scale(q.s,q.s)}
  /* تعديلات المستخدم على نص بعينه: لونه وخطه وحركته، من غير لمس ملف النمط */
  over(L,q){if(!(q.c||q.f||q.m||q.d))return L;const n={...L};if(q.c){n.color=q.c;delete n.gradient}if(q.f)n.face=this.opt.shared?.faces?.[q.f];if(L.type==='text'){const d=q.d||1;if(q.m){n.reveal={by:'word',fx:q.m,stagger:.12*d,dur:(q.m==='focus'?.7:.4)*d};if(q.m==='pop')n.reveal.ease='back';delete n.enter}else if(q.d){if(n.reveal)n.reveal={...n.reveal,dur:(n.reveal.dur||.4)*d,stagger:(n.reveal.stagger||.08)*d};if(n.enter)n.enter={...n.enter,dur:(n.enter.dur||.5)*d}}}return n}
  /* مجموعة كل نصوصها مخفية تختفي معها لوحتها، إلا إن حملت العنصر أو خلفية المشهد */
  gone(L){let m=GR.get(L);if(!m){m={ids:[],keep:false};const w=a=>{for(const x of a){if(['cut','video','fill','repeat','camera','captions'].includes(x.type))m.keep=true;else if(x.layers)w(x.layers);else if(TXT.has(x.type)&&x.text?.[0]==='$')m.ids.push(x.text.slice(1))}};w(L.layers);GR.set(L,m)}const T=this.opt.look?.text;return!!T&&!m.keep&&m.ids.length>0&&m.ids.every(k=>T[this.pre+k]?.hide)}
  hit(id,m0,x,y,w,h,o){const m=this.c.getTransform(),k=W/this.c.canvas.width,P=(a,b)=>[(m.a*a+m.c*b+m.e)*k,(m.b*a+m.d*b+m.f)*k];this.hits.push({id,m:m0,k,q:[P(x,y),P(x+w,y),P(x+w,y+h),P(x,y+h)],a:this.c.globalAlpha,...o})}
  paint(L,key='color'){const g=L.gradient;if(key==='color'&&g){const c=this.c;const q=g.type==='radial'?c.createRadialGradient(g.from[0],g.from[1],0,g.from[0],g.from[1],g.r):c.createLinearGradient(...g.from,...g.to);g.stops.forEach(([o,x])=>q.addColorStop(o,this.col(x)));return q}return this.col(L[key])}

  draw(st,content,opt,rt,total){Object.assign(this,{st,opt,rt,content:{...st.content,...content},boxes:[],hits:[],i:0,item:null,list:null,pre:''});this.lang=opt.lang||'ar';this.rtl=this.lang==='ar';this.flip=!this.rtl&&st.mirror!==false;this.pal=opt.look?.palette?{...st.palette,...opt.look.palette}:st.palette;
    const c=this.c;c.save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);c.direction=this.rtl?'rtl':'ltr';this.fillBg(st);if(this.flip){c.translate(W,0);c.scale(-1,1)}
    const op=opt.opening||'own';let r=rt,tot=total;
    if(op==='question'){const q=opt.shared.question,D=questionTime(q,this.content.question);if(rt<D){this.t=rt/D*q.duration;this.fillBg(st);this.layers(q.layers);c.restore();return}r-=D;tot-=D}
    const skip=op==='direct'?(st.directFrom||0):0;
    this.t=skip+styleTime({...st,duration:st.duration-skip,hold:[Math.max(0,(st.hold?.[0]??4)-skip),(st.hold?.[1]??4)-skip]},r,tot);
    if(st.mix)this.mix(st,r,tot);else this.layers(st.layers);
    if(op==='direct'){const f=1-clamp(r/.18);if(f>0){c.globalAlpha=f;c.fillStyle='#fff';c.fillRect(0,0,W,H)}}
    this.extras(rt,total);c.restore()}
  /* نص يضيفه المستخدم: طبقة عادية فوق المشهد، وزمنها نسبة من طول الريل */
  extras(rt,total){for(const e of this.opt.look?.extra||[]){const a=e.a*total,b=e.b*total;if(rt<a||rt>=b)continue;this.t=rt-a;this.layer({type:'text',text:'$'+e.id,x:540,y:980,size:120,maxW:860,maxLines:3,lineH:1.25,color:'#FFFFFF',...(e.box?{on:e.box,box:{color:e.box,px:40,py:16,r:24}}:{shadow:{color:'#000000A0',blur:26,y:8}}),reveal:{by:'word',fx:'pop',stagger:.1,dur:.35,ease:'back'}})}}
  /* الخلطة: الزمن يُقسم على المشاهد بالتساوي، وكل مشهد نافذة من نمط كامل */
  mix(st,r,tot){const c=this.c,ids0=this.opt.look?.scenes||st.mix,/* الريل الطويل يعيد الدورة بدل أن يجمد المشهد */n=ids0.length*Math.max(1,Math.ceil(tot/ids0.length/4.5)),ids=Array.from({length:n},(_,i)=>ids0[i%ids0.length]),d=tot/ids.length,i=Math.min(ids.length-1,Math.max(0,Math.floor(r/d))),s=this.opt.lib(ids[i]);if(!s)return;const q=r-i*d,from=this.opt.shared.windows?.[s.id]??Math.max(0,(s.hold?.[0]??4)-1.7),o=[this.st,this.pal,this.content,this.flip],pre=s.id+'/';
    this.st=s;this.pal=s.palette;this.pre=pre;this.content=Object.fromEntries(Object.entries(this.content).filter(([k])=>k.startsWith(pre)).map(([k,v])=>[k.slice(pre.length),v]));this.t=Math.min(from+q,s.duration-.02);
    const f=!this.rtl&&s.mirror!==false;c.save();if(f!==this.flip){c.translate(W,0);c.scale(-1,1);this.flip=f}this.fillBg(s);const z=1+.14*(1-EASE.out(clamp(q/.22)));c.translate(W/2,H/2);c.scale(z,z);c.translate(-W/2,-H/2);this.layers(s.layers);c.restore();
    const w=i?1-clamp(q/.12):0;if(w>0&&!this.measure){c.save();c.globalAlpha=w*.8;c.fillStyle='#fff';c.fillRect(0,0,W,H);c.restore()}[this.st,this.pal,this.content,this.flip]=o;this.pre=''}
  fillBg(st){this.c.fillStyle=this.col(this.pal.bg?'@bg':'#000');this.c.fillRect(0,0,W,H)}
  layers(a){for(const L of a)this.layer(L)}
  layer(L){if(this.measure&&MUTE.has(L.type))return;const K=this.opt.look;if(K){if(TXT.has(L.type)){const id=this.slot(L),q=id&&K.text?.[id];if(q){if(q.hide)return;L=this.over(L,q)}}else if(L.type==='cut'){if(K.subject?.hide)return}else if(L.type==='group'&&K.text&&this.gone(L))return}const t=this.t,a=L.in||0,b=L.out??1e9;if(t<a||t>=b)return;const c=this.c;c.save();
    let al=this.num(L.opacity,1),sx=1,dx=0,dy=0,wipe=null;
    const go=(f,p,s)=>{const d=f.dist;switch(f.fx){case'fade':al*=clamp(p);break;case'rise':al*=clamp(p*1.4);dy+=(1-p)*(d||90)*s;break;case'drop':al*=clamp(p*1.4);dy-=(1-p)*(d||90)*s;break;
      case'slideR':dx+=(1-p)*(d||1100);break;case'slideL':dx-=(1-p)*(d||1100);break;case'slideU':dy-=(1-p)*(d||1900);break;case'slideD':dy+=(1-p)*(d||1900);break;
      case'pop':al*=clamp(p*3);sx*=p;break;case'stamp':al*=clamp(p*4);sx*=1+(1-clamp(p))*1.1;break;case'wipe':wipe=clamp(p);break}};
    if(L.enter){const e=L.enter,p=clamp((t-a-(e.delay||0))/(e.dur||.5));if(p<=0&&e.fx!=='none'){c.restore();return}go(e,EASE[e.ease||(e.fx==='pop'?'back':'out')](p),1)}
    if(L.exit&&b<1e9){const e=L.exit,p=clamp((b-t)/(e.dur||.35));go(e,EASE[e.ease||'out'](p),-1)}
    if(L.flicker){const F=L.flicker,q=t-a;al*=q<F?(rnd(Math.floor(q*22)+(L.seed||1))>.45?1:.12):(rnd(Math.floor(this.rt*9)+(L.seed||1)*31)>.965?.55:1)}
    if(al<=0){c.restore();return}
    c.globalAlpha*=clamp(al);c.translate(this.num(L.x)+dx,this.num(L.y)+dy);
    const r=this.num(L.rot)+(L.spin?L.spin*this.rt:0);if(r)c.rotate(r*Math.PI/180);
    if(L.jitter){const[ja,jf]=L.jitter,q=Math.floor(this.rt*jf)+(L.seed||0)*17;c.translate((rnd(q)-.5)*ja,(rnd(q+50)-.5)*ja);c.rotate((rnd(q+90)-.5)*ja*.0016)}
    if(L.skew)c.transform(1,Math.tan(L.skew*Math.PI/180),0,1,0,0);if(L.sx!=null)c.scale(this.num(L.sx,1),1);
    const s=this.num(L.scale,1)*sx;if(s!==1)c.scale(s,s);
    if(L.keep)this.uf();
    if(L.blend)c.globalCompositeOperation=L.blend;
    this.wipe=wipe;if(wipe!=null&&L.type!=='text'){const w=this.num(L.w,W),h=this.num(L.h,H);c.beginPath();c.rect(w/2-w*wipe,-h/2-60,w*wipe,h+120);c.clip()}
    this['d_'+L.type](L);c.restore()}

  shape(L,w,h){const c=this.c;c.beginPath();const s=L.shape||'rect';
    if(s==='circle')c.ellipse(0,0,w/2,h/2,0,0,7);
    else if(s==='arch'){const x=w/2,y=h/2,k=w*.62;c.moveTo(-x,y);c.lineTo(-x,-y+k);c.bezierCurveTo(-x*1.02,-y+k*.42,-x*.42,-y+k*.2,0,-y);c.bezierCurveTo(x*.42,-y+k*.2,x*1.02,-y+k*.42,x,-y+k);c.lineTo(x,y);c.closePath()}
    else if(s==='receipt'){const n=L.teeth||27,d=w/n;c.moveTo(-w/2,-h/2);c.lineTo(w/2,-h/2);c.lineTo(w/2,h/2);for(let i=0;i<n;i++){c.lineTo(w/2-d*(i+.5),h/2+16);c.lineTo(w/2-d*(i+1),h/2)}c.closePath()}
    else if(s==='torn'){const q=L.rough||16,sd=L.seed||1,e=[[-w/2,-h/2,w/2,-h/2],[w/2,-h/2,w/2,h/2],[w/2,h/2,-w/2,h/2],[-w/2,h/2,-w/2,-h/2]];let n=0;for(const[a,b,x,y]of e){const l=Math.hypot(x-a,y-b),m=Math.max(2,Math.round(l/24)),nx=-(y-b)/l,ny=(x-a)/l;for(let i=0;i<m;i++){const j=(rnd(n+++sd*37)-.5)*q+(rnd(Math.floor(n/5)+sd*91)-.5)*q*1.4,p=i/m;const X=a+(x-a)*p+nx*j,Y=b+(y-b)*p+ny*j;n===1?c.moveTo(X,Y):c.lineTo(X,Y)}}c.closePath()}
    else if(s==='star'){const n=L.n||14,q=L.inner||.74,sd=L.seed||1;for(let i=0;i<2*n;i++){const a=i/n*Math.PI,k=(i%2?q:1)*(1-.14*rnd(i+sd*13));i?c.lineTo(w/2*k*Math.cos(a),h/2*k*Math.sin(a)):c.moveTo(w/2*k*Math.cos(a),h/2*k*Math.sin(a))}c.closePath()}
    else c.roundRect(-w/2,-h/2,w,h,this.num(L.r))}
  sty(L){const c=this.c;if(L.shadow){c.shadowColor=this.col(L.shadow.color);const k=c.canvas.width/W;c.shadowBlur=(L.shadow.blur||0)*k;c.shadowOffsetY=(L.shadow.y||0)*k;c.shadowOffsetX=(L.shadow.x||0)*k}
    if(L.glow){c.shadowColor=this.col(L.glow.color);c.shadowBlur=L.glow.blur*c.canvas.width/W;c.shadowOffsetX=c.shadowOffsetY=0}}
  strokeIt(L){const c=this.c;if(!L.stroke)return;c.strokeStyle=this.col(L.stroke);c.lineWidth=this.num(L.strokeW,4);c.lineCap=L.cap||'round';c.lineJoin='round';if(L.dash){c.setLineDash(L.dash);c.lineDashOffset=-(L.dashSpeed||0)*this.rt}c.stroke();if(L.glow){c.stroke()}}
  d_fill(L){this.c.fillStyle=this.paint(L);this.c.fillRect(-W,-H,3*W,3*H)}
  d_rect(L){const c=this.c,w=this.num(L.w),h=this.num(L.h);if(w<=0||h<=0)return;this.sty(L);this.shape(L,w,h);if(L.color||L.gradient){c.fillStyle=this.paint(L);c.fill()}this.strokeIt(L)}
  d_path(L){const c=this.c,p=this.p2d(L.d);this.sty(L);if(L.color||L.gradient){c.fillStyle=this.paint(L);c.fill(p,L.rule||'nonzero')}
    if(L.stroke){c.strokeStyle=this.col(L.stroke);c.lineWidth=this.num(L.strokeW,4);c.lineCap=L.cap||'round';c.lineJoin=L.join||'round';
      if(L.trim!=null){const n=this.num(L.trim);if(n<=0)return;const len=this.plen(L.d);if(n<1)c.setLineDash([len*n,len*2])}else if(L.dash){c.setLineDash(L.dash);c.lineDashOffset=-(L.dashSpeed||0)*this.rt}
      c.stroke(p);if(L.glow)c.stroke(p)}}
  p2d(d){let p=P2.get(d);if(!p)P2.set(d,p=new Path2D(d));return p}
  plen(d){let n=PL.get(d);if(n==null){const e=document.createElementNS('http://www.w3.org/2000/svg','path');e.setAttribute('d',d);PL.set(d,n=e.getTotalLength())}return n}
  /* كاميرا بمنظور: كل طبقة على بعد z، والأقرب يكبر ويخرج من الإطار */
  d_camera(L){const c=this.c,f=L.f||1000,cx=this.num(L.cx),cy=this.num(L.cy),cz=this.num(L.cz);for(const q of L.layers){const d=this.num(q.z,1000)-cz;if(d<50)continue;const s=f/d;c.save();c.globalAlpha*=clamp((d-50)/140);c.scale(s,s);c.translate(-cx,-cy);this.layer(q);c.restore()}}
  d_burst(L){const c=this.c,n=L.n||20,R=L.r||1700;c.fillStyle=this.col(L.color);c.beginPath();for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=(i+(L.duty||.5))/n*2*Math.PI;c.moveTo(0,0);c.lineTo(R*Math.cos(a),R*Math.sin(a));c.lineTo(R*Math.cos(b),R*Math.sin(b))}c.fill()}
  d_dust(L){const c=this.c,w=L.w||W,h=L.h||H,sd=L.seed||1,[a,b]=L.size||[2,6],v=L.speed??40;c.fillStyle=this.col(L.color);const g=c.globalAlpha;for(let i=0;i<L.n;i++){const p=rnd(i*3+sd),q=rnd(i*5+sd+.5),z=rnd(i*7+sd+.2),x=(p-.5)*w+Math.sin(this.rt*(.4+z)+i)*30,y=((((q*h-this.rt*v*(.4+z))%h)+h)%h)-h/2;c.globalAlpha=g*(.25+.75*Math.abs(Math.sin(this.rt*(1+2*z)+i*2.1)))*(.4+.6*z);c.beginPath();c.arc(x,y,a+(b-a)*z*z,0,7);c.fill()}c.globalAlpha=g}
  d_texture(L){const c=this.c,w=this.num(L.w,W),h=this.num(L.h,H),st=Math.floor(this.rt*(L.fps||0)),z=L.zoom||2,p=c.createPattern(TEX(L.kind||'grain'),'repeat'),m=new DOMMatrix().translate(rnd(st+1)*512,rnd(st+9)*512).scale(z);p.setTransform(m);c.globalAlpha*=L.amount??.3;c.fillStyle=p;c.fillRect(-w/2,-h/2,w,h)}
  /* شريط كلمات على أسطوانة: يُرسم النص متصلاً ثم يُلف شرائح، نصفه خلف العنصر ونصفه أمامه */
  d_orbit(L){const oid=this.slot(L),m0=this.c.getTransform();this.look(oid);this.uf();const c=this.c,R=this.num(L.r,460),hh=L.h||150,f=2,W0=Math.round(2*Math.PI*R),txt=this.txt(L),sep=L.sep||'  ✦  ',key=[txt,L.face?.family,R,hh,L.size,L.color,L.band,L.edge,this.st.id,this.lang,this.col(L.color),this.col(L.band),document.fonts.status].join('|');let o=OR.get(key);
    if(!o){o=new OffscreenCanvas(W0,hh);const q=o.getContext('2d');q.direction=this.rtl?'rtl':'ltr';if(L.band){q.fillStyle=this.col(L.band);q.fillRect(0,0,W0,hh)}if(L.edge){q.fillStyle=this.col(L.edge);q.fillRect(0,8,W0,6);q.fillRect(0,hh-14,W0,6)}
      q.font=this.font(L,L.size);const one=q.measureText(txt+sep).width,n=Math.max(1,Math.round(W0/one)),k=W0/(n*one);q.fillStyle=this.col(L.color);q.textAlign='right';q.scale(k,1);for(let i=0;i<n;i++)q.fillText(txt+sep,(n-i)*one,hh/2+L.size*(L.base??.32));if(OR.size>40)OR.clear();OR.set(key,o)}
    const front=L.part!=='back';if(front&&oid)this.hit(oid,m0,-R,-hh/2,2*R,hh+this.num(L.tilt,90),{color:L.color});const ang=this.num(L.a)*Math.PI/180,ty=this.num(L.tilt,90),pz=L.persp??.16,N=120;
    for(let i=0;i<N;i++){const a0=(front?-90:90)+i*180/N,a=a0*Math.PI/180,b=(a0+180/N)*Math.PI/180,x0=R*Math.sin(a)*(1+pz*Math.cos(a)),x1=R*Math.sin(b)*(1+pz*Math.cos(b)),m=(a+b)/2,s=1+pz*Math.cos(m),y=ty*Math.cos(m);let u=((m+ang)/(2*Math.PI)%1+1)%1*W0;const sw=W0/N/2;u=Math.min(u,W0-sw);
      const xa=Math.min(x0,x1),ww=Math.abs(x1-x0)+1;c.save();if(!front){c.translate(xa+ww,0);c.scale(-1,1);c.drawImage(o,u,0,sw,hh,0,y-hh*s/2,ww,hh*s)}else c.drawImage(o,u,0,sw,hh,xa,y-hh*s/2,ww,hh*s);
      const sh=front?.55*Math.abs(Math.sin(m))**3:.45;if(L.band){c.fillStyle=`rgba(0,0,0,${sh})`;c.fillRect(front?xa:0,y-hh*s/2,ww,hh*s)}c.restore()}}

  /* العنصر المقصوص: يُلائم صندوق w×h مهما كان مكانه في مقطع المستخدم */
  /* الجذع المقصوص أضيق من المنتج، فيأخذ مساحة أكبر حين لا يحدّه إطار ملصق */
  grow(L){return this.opt.subject?.crop&&!L.outline?1.28:1}
  d_cut(L){const c=this.c,v=this.opt.video,gw=this.grow(L),w=this.num(L.w,800)*gw,h=Math.min(L.tall||1e4,this.num(L.h,800)*gw),B=this.opt.subject,im=CUT.get(v,L.fx||{},this,B?.crop&&!L.outline&&L.fit!=='frame'?B:null),m0=c.getTransform();
    if(im&&B&&L.fit!=='frame')this.look('subject',w,h);
    if(L.fit==='frame'){this.uf();if(im)this.frame({...L,src:im},this.num(L.fw,W),this.num(L.fh,H));return}
    if(!im||!B){const s=Math.min(w,h*.8);this.d_video({...L,shape:'rect',r:44,w:s,h:Math.min(h,s*1.25),y:0,stroke:L.outline?.color,strokeW:L.outline?.w,grade:L.fx||{}});return}
    this.uf();const iw=im.width,ih=im.height,s=Math.min(w/(B.w*iw),h/(B.h*ih)),X=-(B.x+B.w/2)*iw*s,Y=L.anchor==='bottom'?-(B.y+B.h)*ih*s:-(B.y+B.h/2)*ih*s,dw=iw*s,dh=ih*s,K=c.canvas.width/W;
    this.hit('subject',m0,X+B.x*dw,Y+B.y*dh,B.w*dw,B.h*dh,{w,h});
    if(this.opt.still){const y0=Y+(B.y+B.h)*dh;c.translate(0,y0);c.rotate(Math.sin(this.rt*1.25)*.011);const z=1+.008*Math.sin(this.rt*2.1);c.scale(z,z);c.translate(0,-y0)}
    if(L.flip)c.scale(-1,1);
    const ring=(col,rad,n)=>{const q=CUT.tint(im,this.col(col));for(let i=0;i<n;i++){const a=i/n*2*Math.PI;c.drawImage(q,X+rad*Math.cos(a),Y+rad*Math.sin(a),dw,dh)}};
    if(L.rings)for(let i=L.rings.n;i>0;i--)ring(L.rings.colors[(i+(L.rings.speed?Math.floor(this.rt*L.rings.speed):0))%L.rings.colors.length],(L.outline?.w||0)+i*L.rings.gap,22+i*5);
    if(L.shadow){c.save();this.sty(L);c.drawImage(L.outline?CUT.tint(im,this.col(L.outline.color)):im,X,Y,dw,dh);c.restore()}
    if(L.glow){c.save();this.sty(L);c.drawImage(im,X,Y,dw,dh);c.drawImage(im,X,Y,dw,dh);c.restore()}
    if(L.outline)ring(L.outline.color,L.outline.w,24);
    if(L.solid){c.drawImage(CUT.tint(im,this.col(L.solid)),X,Y,dw,dh);return}
    c.drawImage(im,X,Y,dw,dh);
    if(L.reflect){const o=CUT.reflect(im,B);c.save();c.globalAlpha*=L.reflect;c.translate(0,2*((B.y+B.h)*ih*s+Y)-(L.sink||0));c.scale(1,-1);c.drawImage(o,X,Y,dw,dh);c.restore()}}
  d_group(L){const c=this.c;if(L.fps){const o=[this.t,this.rt];this.t=Math.floor(this.t*L.fps)/L.fps;this.rt=Math.floor(this.rt*L.fps)/L.fps;this.layers(L.layers);[this.t,this.rt]=o;return}if(L.clip){this.shape(L.clip,L.clip.w,L.clip.h);c.clip()}const t=this.t;if(L.local)this.t=t-(L.in||0);this.layers(L.layers);this.t=t}
  d_repeat(L){const a=typeof L.items==='string'?(this.content[L.items.slice(1)]||[]):Array.from({length:L.items},()=>({}));const t=this.t,o=[this.i,this.item,this.list];this.list=typeof L.items==='string'?L.items.slice(1):null;
    a.slice(0,L.max||99).forEach((it,i)=>{this.i=i;this.item=it;this.t=t-(L.stagger||0)*i;this.c.save();this.c.translate((L.dx||0)*i,(L.dy||0)*i);this.layers(L.layers);this.c.restore()});this.t=t;[this.i,this.item,this.list]=o}

  /* النص: لا يُقسَّم داخل الكلمة أبداً، والكلمات اللاتينية المتتابعة قطعة واحدة لحفظ الاتجاه */
  tokens(s){const o=[];for(const w of s.split(/\s+/).filter(Boolean)){const l=this.rtl&&/^[\x21-\x7e]+$/.test(w)&&/[A-Za-z]/.test(w);if(l&&o.length&&o[o.length-1].l)o[o.length-1].s+=' '+w;else o.push({s:w,l})}return o.map(x=>x.s)}
  layout(L,s){const key=JSON.stringify([s,L.face?.family,L.font,L.weight,L.size,L.maxW,L.maxLines,this.st.id,this.lang,document.fonts.status]);let r=LC.get(key);if(r)return r;
    const c=this.c,mw=L.maxW||940,ml=L.maxLines||1;let size=this.num(L.size,64);const paras=s.split('\n').map(p=>this.tokens(p));
    const wrap=(w)=>{const out=[];for(const tk of paras){let cur=[];for(const k of tk){if(cur.length&&c.measureText([...cur,k].join(' ')).width>w){out.push(cur);cur=[k]}else cur.push(k)}out.push(cur)}return out};
    let lines;for(let n=0;n<60;n++){c.font=this.font(L,size);lines=wrap(mw);if(lines.length<=ml&&lines.every(l=>c.measureText(l.join(' ')).width<=mw))break;size*=.95}
    if(lines.length>1){let lo=mw*.4,hi=mw;for(let n=0;n<9;n++){const m=(lo+hi)/2,q=wrap(m);if(q.length<=lines.length&&q.every(l=>c.measureText(l.join(' ')).width<=m))hi=m;else lo=m}lines=wrap(hi)}
    r={size,lines:lines.map(tk=>{const w=c.measureText(tk.join(' ')).width;return{w,tk:tk.map((k,i)=>({s:k,w:c.measureText(k).width,x:i?c.measureText(tk.slice(0,i).join(' ')+' ').width:0}))}}),shrunk:size<this.num(L.size,64)*.62};
    r.w=Math.max(...r.lines.map(l=>l.w));if(LC.size>900)LC.clear();LC.set(key,r);return r}
  d_text(L){let s=this.txt(L);if(!s)return;const c=this.c,id=this.slot(L),m0=c.getTransform();this.look(id);this.uf();let g=this.layout(L,s),typing=false;
    /* كتابة حية: المقاس من النص الكامل، والحروف تتشكّل وهي تُكتب */if(L.typed!=null){const a=[...s],n=Math.round(clamp(this.num(L.typed))*a.length);typing=n<a.length;if(typing){const sz=g.size;s=a.slice(0,n).join('');if(!s.trim()){if(L.caret&&this.rt%1<.6){c.fillStyle=this.col(L.caret);c.fillRect(-4,-sz*.5,8,sz)}return}g=this.layout({...L,size:sz},s)}}
    let al=L.align||'center';if(this.flip)al=al==='right'?'left':al==='left'?'right':al;const lh=g.size*(L.lineH||1.3),R=L.reveal,t=this.t-(L.in||0)-(L.enter?.delay||0);
    const h=lh*g.lines.length;c.font=this.font(L,g.size);c.textAlign='right';c.textBaseline='alphabetic';
    const bx=al==='center'?-g.w/2:al==='right'?-g.w:0;
    if(L.box){const b=L.box;c.save();c.fillStyle=this.col(b.color);c.beginPath();c.roundRect(bx-b.px,-h/2-b.py,g.w+2*b.px,h+2*b.py,b.r||0);if(this.wipe!=null){const w=g.w+2*b.px;const q=new Path2D();q.rect(bx-b.px+(this.rtl?w*(1-this.wipe):0),-h/2-b.py,w*this.wipe,h+2*b.py);c.clip(q)}c.fill();c.restore()}
    if(this.wipe!=null){c.beginPath();c.rect(bx-20+(this.rtl?(g.w+40)*(1-this.wipe):0),-h,(g.w+40)*this.wipe,2*h);c.clip()}
    c.fillStyle=this.col(L.color);this.sty(L);let n=0;
    g.lines.forEach((ln,li)=>{const y=-h/2+lh*(li+.5)+g.size*(L.base??.32),xr=al==='center'?ln.w/2:al==='right'?0:ln.w;
      const one=(str,x,k,w)=>{c.save();if(R){const p=clamp((t-k*(R.stagger||.08))/(R.dur||.4));if(p<=0){c.restore();return}const e=EASE[R.ease||'out'](p);
          if(R.fx==='mask'){c.beginPath();c.rect(x-w-20,y-lh*.98,w+40,lh*1.42);c.clip();c.translate(0,(1-e)*lh*1.2)}else if(R.fx==='rise'){c.globalAlpha*=clamp(p*1.6);c.translate(0,(1-e)*(R.dist||50))}else if(R.fx==='pop'){c.globalAlpha*=clamp(p*3);c.translate(x-w/2,y-g.size*.3);c.scale(e,e);c.translate(-(x-w/2),-(y-g.size*.3))}else if(R.fx==='slam'){c.globalAlpha*=clamp(p*4);const k=1+(1-e)*(R.from||1.6);c.translate(x-w/2,y-g.size*.3);c.scale(k,k);c.translate(-(x-w/2),-(y-g.size*.3))}else if(R.fx==='focus'){const q=c.canvas.width/W,bl=(1-e)*(R.blur||46);c.globalAlpha*=clamp(p*2);if(bl>.6){c.shadowColor=this.col(L.color);c.shadowBlur=bl*q;c.shadowOffsetX=6000*q;c.fillText(str,x-6000/Math.max(.01,Math.hypot(...(m=>[m.a,m.b])(c.getTransform()))/q),y);c.restore();return}}else c.globalAlpha*=e}
        if(L.extrude&&!this.measure){const q=L.extrude;c.save();c.shadowColor='transparent';c.fillStyle=this.col(q.color);for(let i=q.n;i>0;i--)c.fillText(str,x+q.dx*i,y+q.dy*i);if(q.outline){c.strokeStyle=this.col(q.outline);c.lineWidth=q.w||10;c.lineJoin='round';for(let i=q.n;i>=0;i-=3)c.strokeText(str,x+q.dx*i,y+q.dy*i)}c.restore()}
        if(L.gradient){const q=c.createLinearGradient(0,y-g.size*.85,0,y+g.size*.35);L.gradient.stops.forEach(([o,z])=>q.addColorStop(o,this.col(z)));c.fillStyle=q}
        if(L.outline){c.strokeStyle=this.col(L.outline.color);c.lineWidth=L.outline.w;c.lineJoin='round';c.strokeText(str,x,y)}
        c.fillText(str,x,y);if(L.glow){c.fillText(str,x,y)}c.restore()};
      if(R&&R.by==='word')ln.tk.forEach(k=>one(k.s,this.rtl?xr-k.x:xr-ln.w+k.x+k.w,n++,k.w));else one(ln.tk.map(k=>k.s).join(' '),xr,R?li:0,ln.w)});
    if(L.strike){const p=this.num(L.strike);if(p>0){c.fillRect(this.rtl?bx+g.w-g.w*p:bx,-6,g.w*p,10)}}
    if(L.caret&&this.rt%1<.6){const e=g.lines.length-1,w=g.lines[e].w,x=this.rtl?(al==='center'?-w/2:-w)-16:(al==='center'?w/2:w)+8;c.fillStyle=this.col(L.caret);c.fillRect(x,-h/2+lh*(e+.5)-g.size*.5,8,g.size)}
    if(!L.deco&&!typing)this.box(L,s,bx,-h/2,g.w,h,g);if(id&&!L.deco)this.hit(id,m0,bx,-h/2,g.w,h,{color:L.color})}
  box(L,s,x,y,w,h,g){const m=this.c.getTransform(),k=W/this.c.canvas.width,P=(a,b)=>[(m.a*a+m.c*b+m.e)*k,(m.b*a+m.d*b+m.f)*k];const q=[P(x,y),P(x+w,y),P(x,y+h),P(x+w,y+h)];const X=q.map(p=>p[0]),Y=q.map(p=>p[1]);
    this.boxes.push({s,id:L.id||L.text,color:L.color&&this.col(L.color),on:L.on&&this.col(L.on),x0:Math.min(...X),x1:Math.max(...X),y0:Math.min(...Y),y1:Math.max(...Y),size:(g?.size||L.size)*Math.hypot(m.a,m.b)*k,alpha:this.c.globalAlpha,shrunk:g?.shrunk,bleed:!!L.bleed})}

  /* الكشيدة: تمديد حقيقي بين حرفين متصلين حتى عرض مستهدف، والوصلة تبقى متصلة */
  d_kashida(L){const id=this.slot(L),m0=this.c.getTransform();if(!this.rtl){this.look(id);this.uf();return this.stretch(L,id,m0)}const s=autoKashida(this.txt(L)),c=this.c,i=s.indexOf('ـ');this.look(id);let size=this.num(L.size);c.font=this.font(L,size);c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=this.col(L.color);
    const a=i<0?s:s.slice(0,i),b=i<0?'':s.slice(i+1);const Z='\u200d';
    let wa=c.measureText(a+(i<0?'':Z)).width,wb=b?c.measureText(Z+b).width:0,nat=wa+wb;/* الحروف تبقى خارج عرض العنصر: تصغر حتى تسع الكشيدة المنتج */if(L.around&&b){const A=L.around,B=this.opt.subject,ww=B?this.grow({})*Math.min(A.w,A.h*(B.w*9)/(B.h*16)):A.w*.8,room=Math.max(200,this.num(A.full,1000)-ww*(A.share||.8));if(nat>room){const q=room/nat;size*=q;wa*=q;wb*=q;nat=room;c.font=this.font(L,size)}}let full=Math.max(nat,this.num(L.fillW,nat));
    let k=1;if(nat>this.num(L.maxW,W*2)){k=this.num(L.maxW)/nat;c.scale(k,k);full=nat}
    const gap=i<0?0:full-nat,x0=-full/2,y=size*(L.base??.32);
    const E=L.extrude,pass=(ox,oy)=>{if(L.part!=='bar'){if(b&&L.part!=='start')c.fillText(Z+b,x0+ox,y+oy);if(L.part!=='end')c.fillText(a+(i<0?'':Z),x0+wb+gap+ox,y+oy)}};
    c.save();
    if(gap>.5){const kb=KB(c,this.font(L,200));const top=kb.top*size/200,bot=kb.bot*size/200,ov=size*.03;const bar=(ox,oy)=>{if(!L.part||L.part==='bar')c.fillRect(x0+wb-ov+ox,y+top+oy,gap+2*ov,bot-top)};if(E&&!this.measure){c.fillStyle=this.col(E.color);for(let n=E.n;n>0;n--){pass(E.dx*n,E.dy*n);bar(E.dx*n,E.dy*n)}c.fillStyle=this.col(L.color)}pass(0,0);bar(0,0)}else pass(0,0);c.restore();
    if(L.part!=='bar'&&L.part!=='end'&&!L.deco){this.box(L,s,x0,-size*.55,full,size*1.1,{size:size*k});this.hit(id,m0,x0,-size*.55,full,size*1.1,{color:L.color})}}
  /* اللاتينية لا تُمدّ: تتباعد حروفها، أو تنقسم الكلمة حول العنصر */
  stretch(L,id,m0){if(L.part==='bar')return;const c=this.c,s=this.txt(L);if(!s)return;let z=this.num(L.size),f=this.font(L,z);c.font=f;c.textAlign='left';c.textBaseline='alphabetic';const ch=[...s],n=ch.length;let nat=c.measureText(s).width,full=this.num(L.fillW,nat),mw=Math.min(this.num(L.maxW,W*2),950);
    let parts;if(L.around&&n>2){const A=L.around,B=this.opt.subject,ww=B?this.grow({})*Math.min(A.w,A.h*(B.w*9)/(B.h*16)):A.w*.8,room=Math.max(240,this.num(A.full,1000)-ww*(A.share||.8)),h=Math.ceil(n/2),a=ch.slice(0,h).join(''),b=ch.slice(h).join('');if(nat>room){z*=room/nat;c.font=this.font(L,z)}const wb=c.measureText(b).width;full=Math.max(full,room);parts=[[a,-full/2],[b,full/2-wb]];c.letterSpacing='0px'}
    else{if(nat>mw){z*=mw/nat;nat=mw;c.font=this.font(L,z)}full=Math.min(Math.max(nat,full),nat*1.9);c.letterSpacing=n>1?`${(full-nat)/(n-1)}px`:'0px';parts=[[s,-full/2]]}
    const y=z*(L.base??.32),E=L.extrude;if(E){c.fillStyle=this.col(E.color);for(let i=E.n;i>0;i--)for(const[t,x]of parts)c.fillText(t,x+E.dx*i,y+E.dy*i)}c.fillStyle=this.col(L.color);for(const[t,x]of parts)c.fillText(t,x,y);c.letterSpacing='0px';
    if(!L.deco){this.box(L,s,-full/2,-z*.55,full,z*1.1,{size:z});this.hit(id,m0,-full/2,-z*.55,full,z*1.1,{color:L.color})}}

  frame(L,w,h){const v=L.src||this.opt.video;const c=this.c;if(!v||!(v.videoWidth||v.width)){c.fillStyle='#444';c.fillRect(-w/2,-h/2,w,h);return}
    const K=this.opt.look?.subject,vw=(v.videoWidth||v.width)/(v.packed?2:1),vh=v.videoHeight||v.height,z=this.num(L.zoom,1)*Math.max(1,K?.s||1),s=Math.max(w/vw,h/vh)*z;/* شخص نصفي: القص يبقي الوجه داخل الإطار */const B=this.opt.subject,face=B&&B.crop,fx0=typeof L.fx==='object'&&!L.fx.k&&!L.fx.wave?.5:this.num(L.fx,.5),fy0=this.num(L.fy,.5);const fx=(face?B.x+B.w/2+(fx0-.5)*.12:fx0)-(this.flip?-1:1)*(K?.dx||0)/z,fy=(face?Math.min(fy0,B.y+.42*h/s/vh):fy0)-(K?.dy||0)/z;
    const dw=w/s,dh=h/s;c.drawImage(v,clamp(vw*fx-dw/2,0,vw-dw),clamp(vh*fy-dh/2,0,vh-dh),dw,dh,-w/2,-h/2,w,h)}
  d_video(L){const c=this.c,w=this.num(L.w,W),h=this.num(L.h,H);if(w<=0||h<=0)return;const m0=c.getTransform();this.uf();this.hit('subject',m0,-w/2,-h/2,w,h,{w,h,video:true});const g=L.grade||{};
    if(L.shadow||L.frameColor){c.save();this.sty(L);this.shape(L,w,h);c.fillStyle=this.col(L.frameColor||'#000');c.fill();c.restore()}
    c.save();this.shape(L,w,h);c.clip();const f=[];const mono=g.mono==null?0:this.num(g.mono);if(mono)f.push(`grayscale(${mono})`);if(g.contrast)f.push(`contrast(${g.contrast})`);if(g.bright!=null)f.push(`brightness(${this.num(g.bright)})`);if(g.sat!=null)f.push(`saturate(${g.sat})`);if(g.blur)f.push(`blur(${g.blur*c.canvas.width/W}px)`);
    if(f.length)c.filter=f.join(' ');this.frame(L,w,h);c.filter='none';
    if(g.duo&&(mono||g.mono==null)){const a=c.globalAlpha;c.globalAlpha=a*(g.mono==null?1:mono);c.globalCompositeOperation='multiply';c.fillStyle=this.col(g.duo[1]);c.fillRect(-w/2,-h/2,w,h);c.globalCompositeOperation='screen';c.fillStyle=this.col(g.duo[0]);c.fillRect(-w/2,-h/2,w,h);c.globalAlpha=a;c.globalCompositeOperation='source-over'}
    if(g.tint){c.fillStyle=this.col(g.tint);c.fillRect(-w/2,-h/2,w,h)}
    if(g.fade){const q=c.createLinearGradient(0,-h/2,0,h/2);g.fade.forEach(([o,x])=>q.addColorStop(o,this.col(x)));c.fillStyle=q;c.fillRect(-w/2,-h/2,w,h)}
    c.restore();if(L.stroke){this.sty(L);this.shape(L,w,h);this.strokeIt(L)}}

  d_pattern(L){const c=this.c,w=this.num(L.w,W),h=this.num(L.h,H),s=L.cell||60;
    if(L.kind==='zellij')return this.zellij(L,w,h,s);
    c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
    if(L.kind==='grid'){for(const[m,op]of[[1,.45],[L.major||5,1]]){c.globalAlpha=(L.opacity??1)*op;c.strokeStyle=this.col(L.color);c.lineWidth=L.lineW||2;c.beginPath();for(let x=-w/2;x<=w/2;x+=s*m){c.moveTo(x,-h/2);c.lineTo(x,h/2)}for(let y=-h/2;y<=h/2;y+=s*m){c.moveTo(-w/2,y);c.lineTo(w/2,y)}c.stroke()}}
    else if(L.kind==='dots'){c.fillStyle=this.col(L.color);c.beginPath();const r=L.dot||s*.3;for(let y=-h/2+s/2;y<h/2;y+=s)for(let x=-w/2+s/2;x<w/2;x+=s){c.moveTo(x+r,y);c.arc(x,y,r,0,7)}c.fill()}
    else if(L.kind==='stripes'){L.colors.forEach((k,i)=>{c.fillStyle=this.col(k);for(let y=-h/2+i*s;y<h/2;y+=s*L.colors.length)c.fillRect(-w/2,y,w,(L.fill||1)*s)})}
    c.restore()}
  zellij(L,w,h,s){const c=this.c,R=s/2,r=R*.7654,p=this.num(L.progress,1),q=(ox,oy,a,rad)=>[ox+rad*Math.cos(a*Math.PI/8),oy+rad*Math.sin(a*Math.PI/8)];
    if(!ZP.has(s)){const st=[],cr=[];for(let i=0;i<16;i++)st.push(q(0,0,i,i%2?r:R));for(const[ox,oy,a]of[[-R,-R,0],[R,-R,4],[R,R,8],[-R,R,12]])for(let i=0;i<=4;i++)cr.push(q(ox,oy,a+(4-i),(4-i)%2?r:R));
      const mk=(P,k)=>{const o=new Path2D();P.forEach(([x,y],i)=>i?o.lineTo(x*k,y*k):o.moveTo(x*k,y*k));o.closePath();return o};ZP.set(s,[[mk(st,1.02),mk(st,.93),mk(st,.52)],[mk(cr,1.02),mk(cr,.92),mk(cr,.4)]])}
    const[A,B]=ZP.get(s),nx=Math.ceil(w/s/2)+1,ny=Math.ceil(h/s/2)+1,mx=Math.hypot(w,h)/2,hole=L.hole;
    const inH=(x,y)=>{if(!hole)return true;const hx=hole.w/2,hy=hole.h/2;return Math.abs(x-hole.x)<hx&&Math.abs(y-hole.y)<hy};
    const tile=(T,x,y,cols,ci)=>{let k=1;if(inH(x,y)){const d=Math.hypot(x,y-(L.oy||0))/mx;k=1-clamp((p*1.5-d)/.3);if(k<=0)return;k=EASE.inout(k)}
      c.save();c.translate(x,y);if(k<1){c.rotate((1-k)*Math.PI/4);c.scale(k,k)}c.fillStyle=this.col(L.grout);c.fill(T[0]);const a=cols[ci%cols.length];c.fillStyle=this.col(a);c.fill(T[1]);if(L.inlay){c.fillStyle=this.col(L.inlay[ci%L.inlay.length]);c.fill(T[2])}c.restore()};
    for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++)tile(B,i*s+R,j*s+R,L.crosses,Math.abs(i+j));
    for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++)tile(A,i*s,j*s,L.stars,Math.abs(i)+Math.abs(j)*2)}

  /* لوحة نقاط: النص يُنقَّط بعد تشكيله، فتبقى الحروف متصلة */
  d_led(L){const id=this.slot(L),m0=this.c.getTransform();this.look(id);this.uf();const c=this.c,s=L.cell,w=L.w,h=L.h,nx=Math.round(w/s),ny=Math.round(h/s),t=this.txt(L);const o=LED.c||(LED.c=new OffscreenCanvas(8,8)),k=3;o.width=nx*k;o.height=ny*k;const q=o.getContext('2d',{willReadFrequently:true});q.direction=this.rtl?'rtl':'ltr';q.fillStyle='#fff';q.textBaseline='alphabetic';
    let z=L.size/s*k;q.font=this.font(L,z);let tw=q.measureText(t).width;const mx=(nx-2)*k;if(!L.scroll&&tw>mx){z*=mx/tw;q.font=this.font(L,z);tw=mx}
    q.textAlign='center';let x=nx*k/2;if(L.scroll){const span=nx*k+tw;x=-tw/2+((this.t-(L.in||0))*L.scroll/s*k)%span;if(!this.rtl)x=nx*k-x}
    q.fillText(t,x,ny*k*(L.base??.68));const d=q.getImageData(0,0,nx*k,ny*k).data,on=new Path2D(),off=new Path2D(),r=s*(L.dot||.4),rv=L.revealRows!=null?this.num(L.revealRows)*ny:ny;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let a=0;for(let v=0;v<k;v++)for(let u=0;u<k;u++)a+=d[((j*k+v)*nx*k+i*k+u)*4+3];const X=-w/2+(i+.5)*s,Y=-h/2+(j+.5)*s,p=a/(255*k*k)>.42&&j<rv?on:off;p.moveTo(X+r,Y);p.arc(X,Y,r,0,7)}
    if(L.off){c.fillStyle=this.col(L.off);c.fill(off)}c.fillStyle=this.col(L.color);if(L.glow)this.sty(L);c.fill(on);
    const bw=Math.min(w,tw/k*s);if(!L.scroll)this.box(L,t,-bw/2,-h/2,bw,h,{size:z*s/k});if(id)this.hit(id,m0,-w/2,-h/2,w,h,{color:L.color})}

  d_wave(L){const c=this.c,n=L.bars,w=L.w,h=L.h,b=w/n,pr=clamp(this.rt/this.opt.total);c.beginPath();const a=new Path2D(),z=new Path2D();for(let i=0;i<n;i++){const e=.2+.8*rnd(i+3)*(.45+.55*Math.abs(Math.sin(i*.31)));const lv=h*e*(1+.12*Math.sin(this.rt*9+i));(i/n<pr?a:z).roundRect(w/2-(i+.78)*b,-lv/2,b*.56,lv,b*.28)}c.fillStyle=this.col(L.color);c.fill(a);c.fillStyle=this.col(L.idle);c.fill(z)}
  d_captions(L){const m0=this.c.getTransform();this.look('transcript');this.uf();const ws=this.opt.words||[];if(!ws.length)return;const per=L.per||4,t=this.rt;let cur=0;ws.forEach((w,i)=>{if(t>=w.t0)cur=i});/* الصفحة تنتهي عند علامة الترقيم أو عند الحد الأقصى */let pg=0,end=0;while(end<=cur){pg=end;do end++;while(end<ws.length&&end-pg<per&&!/[،,.:؛؟?!]$/.test(ws[end-1].s))}const part=ws.slice(pg,end).map(w=>({s:w.s.replace(/[،,.:؛]$/,'')}));const s=digits(part.map(w=>w.s).join(' '),this.opt.digits);
    const c=this.c,g=this.layout({...L,maxLines:L.maxLines||2},s),lh=g.size*(L.lineH||1.35),h=lh*g.lines.length;c.font=this.font(L,g.size);c.textAlign='right';let n=pg;
    if(L.box){c.fillStyle=this.col(L.box.color);c.beginPath();c.roundRect(-g.w/2-L.box.px,-h/2-L.box.py,g.w+2*L.box.px,h+2*L.box.py,L.box.r||0);c.fill()}
    g.lines.forEach((ln,li)=>{const y=-h/2+lh*(li+.5)+g.size*.32;ln.tk.forEach(k=>{const m=k.s.split(' ').length,on=cur>=n&&cur<n+m,done=cur>=n+m,x=this.rtl?ln.w/2-k.x:k.x+k.w-ln.w/2;n+=m;
      if(on&&L.hl){c.fillStyle=this.col(L.hl);c.beginPath();c.roundRect(x-k.w-14,y-g.size*.98,k.w+28,g.size*1.42,L.hlR??14);c.fill()}
      c.fillStyle=this.col(on?L.active:done?L.color:L.next||L.color);c.fillText(k.s,x,y)})});if(!L.deco){this.box(L,s,-g.w/2,-h/2,g.w,h,g);this.boxes[this.boxes.length-1].speech=true}this.hit('transcript',m0,-g.w/2,-h/2,g.w,h,{color:L.active})}
}
/* قص العنصر: المقطع التجريبي يحمل قناعه في نصفه الأيمن. في التطبيق يأتي القناع من Vision على الجهاز */
const CUT={tc:new WeakMap(),src:new WeakMap(),gl:null,n:0,
  init(){const o=this.o=new OffscreenCanvas(720,1280),g=o.getContext('webgl2',{premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g)return;const F=`#version 300 es
precision highp float;uniform sampler2D A;uniform vec4 g;uniform vec4 du;uniform vec3 d0,d1,d2;uniform vec4 dt;uniform vec3 rc;uniform vec3 rm;uniform float po;uniform vec2 fd;in vec2 u;out vec4 o;
float M(vec2 p){return smoothstep(.42,.8,texture(A,vec2(.5+clamp(p.x,.001,.999)*.5,p.y)).r);}
void main(){float a=M(u);if(fd.y>0.)a*=1.-smoothstep(fd.x-fd.y,fd.x-.004,u.y);vec3 c=texture(A,vec2(min(u.x*.5,.4993),u.y)).rgb;float l=dot(c,vec3(.299,.587,.114));c=mix(c,vec3(l),g.x);c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,g.w);c=(c-.5)*g.y+.5;c*=g.z;c=clamp(c,0.,1.);
 if(po>1.){c=floor(c*po+.5)/po;}
 l=dot(c,vec3(.299,.587,.114));if(du.x>.5)c=du.y>.5?(l<.5?mix(d0,d2,l*2.):mix(d2,d1,l*2.-1.)):mix(d0,d1,l);
 if(dt.x>0.){vec2 q=u*vec2(720.,1280.);float s=sin(dt.y),k=cos(dt.y);q=mat2(k,-s,s,k)*q/dt.x;vec2 f=fract(q)-.5;float r=length(f);float t=sqrt(clamp(1.-l,0.,1.))*.72;float e=.9/dt.x;float v=smoothstep(t+e,t-e,r);c=mix(dt.z>.5?c*1.12+.05:d1,dt.z>.5?c*.55:d0,v);}
 if(rm.z>0.){float b=0.;for(int i=1;i<=6;i++)b+=1.-M(u+rm.xy*float(i)/6.);b=b/6.;c+=rc*b*b*rm.z;}
 c=clamp(c,0.,1.);o=vec4(c*a,a);}`,Vx=`#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`;
    const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,Vx],[g.FRAGMENT_SHADER,F]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));g.attachShader(p,x)}g.linkProgram(p);g.useProgram(p);
    this.tex=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);return t};this.U=n=>g.getUniformLocation(p,n);this.gl=g},
  get(v,fx,R,fade){if(!v||!v.packed)return null;const ok=(v.readyState??4)>=2;let S=this.src.get(v);if(!S&&!ok)return null;if(!this.gl)this.init();const g=this.gl;if(!g)return null;if(!S)this.src.set(v,S={tex:this.tex(),cache:new Map(),live:new Set()});g.bindTexture(g.TEXTURE_2D,S.tex);const stamp=v.currentTime??0;if(ok&&stamp!==S.stamp){S.stamp=stamp;g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,v);S.live=new Set()}
    const D=fx.dots,key=JSON.stringify([fx,fx.duo?.map(x=>R.col(x)),R.num(fx.mono,0),R.num(fx.bright,1),D&&[R.col(D.ink),R.col(D.paper)],fx.rim&&R.col(fx.rim.color),!!fade]);let o=S.cache.get(key);if(o&&S.live.has(key))return o;
    if(!o){if(S.cache.size>10)S.cache.clear();o=new OffscreenCanvas(720,1280);S.cache.set(key,o)}S.live.add(key);o.ver=++this.n;
    const U=this.U,h=x=>{const n=parseInt(R.col(x).slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
    g.uniform4f(U('g'),R.num(fx.mono,0),fx.contrast||1,R.num(fx.bright,1),fx.sat??1);g.uniform1f(U('po'),fx.poster||0);
    const d=fx.duo;g.uniform4f(U('du'),d?1:0,d&&d.length>2?1:0,0,0);const lo=d?d[0]:D?.ink,hi=d?d[d.length-1]:D?.paper;g.uniform3fv(U('d0'),lo?h(D&&D.ink||lo):[0,0,0]);g.uniform3fv(U('d1'),hi?h(D&&D.paper||hi):[1,1,1]);g.uniform3fv(U('d2'),d&&d.length>2?h(d[1]):[.5,.5,.5]);
    g.uniform4f(U('dt'),D?D.cell:0,(D?.angle||22)*Math.PI/180,D?.keep?1:0,0);const r=fx.rim;g.uniform3fv(U('rc'),r?h(r.color):[0,0,0]);g.uniform3f(U('rm'),r?r.x/720:0,r?r.y/1280:0,r?r.gain||1:0);
    g.uniform2f(U('fd'),fade?fade.y+fade.h:0,fade?fade.h*.2:0);g.viewport(0,0,720,1280);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3);const c=o.getContext('2d');c.clearRect(0,0,720,1280);c.drawImage(this.o,0,0);return o},
  tint(im,col){let m=this.tc.get(im);if(!m)this.tc.set(im,m=new Map());let e=m.get(col);if(e&&e.s===im.ver)return e.o;if(!e)m.set(col,e={o:new OffscreenCanvas(360,640)});e.s=im.ver;const c=e.o.getContext('2d');c.globalCompositeOperation='source-over';c.clearRect(0,0,360,640);c.drawImage(im,0,0,360,640);c.globalCompositeOperation='source-in';c.fillStyle=col;c.fillRect(0,0,360,640);return e.o},
  reflect(im,B){const o=this.rf||(this.rf=new OffscreenCanvas(720,1280)),c=o.getContext('2d');c.globalCompositeOperation='source-over';c.clearRect(0,0,720,1280);c.drawImage(im,0,0);c.globalCompositeOperation='destination-in';const b=(B.y+B.h)*1280,q=c.createLinearGradient(0,b,0,b-B.h*1280*.6);q.addColorStop(0,'#000');q.addColorStop(1,'#0000');c.fillStyle=q;c.fillRect(0,0,720,1280);return o}};
const OR=new Map(),TX={},GR=new WeakMap(),TXT=new Set(['text','kashida','led','orbit']);
/* خامات مولّدة بالكود نفسه في المحركين: حبيبات، وورق بليفة وبقع */
function TEX(k){if(TX[k])return TX[k];const n=256,o=new OffscreenCanvas(n,n),c=o.getContext('2d'),d=c.createImageData(n,n),L=[4,16,64].map((g,j)=>Array.from({length:g*g},(_,i)=>rnd(i+j*999+3))),
  sm=(x,y,j)=>{const g=[4,16,64][j],u=x/n*g,v=y/n*g,a=Math.floor(u),b=Math.floor(v),f=u-a,e=v-b,q=(i,m)=>L[j][(m%g)*g+i%g];return(q(a,b)*(1-f)+q(a+1,b)*f)*(1-e)+(q(a,b+1)*(1-f)+q(a+1,b+1)*f)*e};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,z=rnd(x+y*n+.5);let v;if(k==='paper'){v=.80+.10*sm(x,y,0)+.07*sm(x,y,1)+.08*sm(x,y,2)-.10*z*z}else v=z;v=Math.max(0,Math.min(255,v*255));d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}c.putImageData(d,0,0);return TX[k]=o}
const P2=new Map(),PL=new Map(),LC=new Map(),ZP=new Map(),LED={},KBc=new Map();
/* سماكة التطويل الحقيقية في الخط: تُقاس من الحرف نفسه */
function KB(c,font){const k=font+document.fonts.status;if(KBc.has(k))return KBc.get(k);c.save();c.font=font;c.textBaseline='alphabetic';const m=c.measureText('ـ');c.restore();const r={top:-m.actualBoundingBoxAscent,bot:m.actualBoundingBoxDescent};KBc.set(k,r);return r}

/* فاحص الخطة: يقيس ما رُسم فعلاً على عينات زمنية */
const MUTE=new Set(['texture','dust','burst','pattern','cut','orbit','wave','fill','path','rect','video']);
const lum=h=>{const v=parseInt(h.slice(1),16);return[v>>16,v>>8&255,v&255].map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)};
const contrast=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
/* القياس لا يحتاج إلى تلوين الحروف، فنسكت الرسم ونبقي الحساب */
const hush=c=>{c.fillText=c.strokeText=c.fill=c.stroke=c.fillRect=c.drawImage=()=>{};return c};
function inspect(st,content,opt,total){const cv=new OffscreenCanvas(270,480),R=new Renderer(cv.getContext('2d'));R.measure=true;hush(R.c);const seen=new Map(),iss={safe:new Set(),small:new Set(),shrunk:new Set(),contrast:new Set(),read:new Set(),ads:new Set()};const step=.1;
  for(let t=0;t<total;t+=step){R.draw(st,content,{...opt,total},t,total);for(const b of R.boxes){if(b.alpha<.6)continue;const e=seen.get(b.s)||{n:0,b,z:0};e.z=Math.max(e.z,b.size);e.n+=step;seen.set(b.s,e);e.last=b;
    if(b.shrunk)iss.shrunk.add(b.s);if(b.on&&b.color){const x=R.col(b.color),y=R.col(b.on);if(x[0]==='#'&&y[0]==='#'&&contrast(x,y)<3)iss.contrast.add(`${b.s} (${contrast(x,y).toFixed(1)})`)}
    if(b.x1<=0||b.x0>=W||b.y1<=0||b.y0>=H)continue;if(b.y0>=ADS.top-1&&b.y1<=ADS.bottom+1&&b.x0>=ADS.left-2&&b.x1<=ADS.right+2)e.ad=(e.ad||0)+step;
    if(b.bleed||(b.x0>=SAFE.left-1&&b.x1<=SAFE.right+1&&b.y0>=SAFE.top-1&&b.y1<=SAFE.bottom+1))e.in=(e.in||0)+step;else{e.o=(e.o||0)+step;e.at=[b.x0,b.y0,b.x1,b.y1].map(Math.round)}}}
  /* النص المتحرك يُحسب له زمن بقائه داخل المنطقة الآمنة فقط */
  for(const[s,e]of seen){if(e.z<30)iss.small.add(s);const need=/[\d٠-٩]/.test(s)&&s.length<8?.4:Math.min(.35+s.split(/\s+/).length*.22,3);if((e.ad||0)+.05<Math.min(need,e.n))iss.ads.add(s);if((e.in||0)+.05>=need)continue;if((e.o||0)>=need)iss.safe.add(`${s} [${e.at}]`);else if(e.n>.25&&!e.b.speech)iss.read.add(`${s} (${(e.in||0).toFixed(1)}ث)`)}
  return Object.fromEntries(Object.entries(iss).map(([k,v])=>[k,[...v]]))}

/* فريق منوال: ستة وكلاء يقرؤون فكرتك ويبنون الريل أمامك. القواعد في styles/_crew.json، والنظير في Swift: ios/Minwal/Engine/Crew.swift.
   كل خطوة حساب حقيقي على الجهاز؛ لا خادم ولا نموذج مدفوع. */
const Crew=(()=>{
  const norm=w=>w.toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%٪]+$/gu,'');
  const forms=w=>{const n=norm(w),o=[n];for(const p of['وال','بال','لل','ال','و','ب','ل'])if(n.startsWith(p)&&n.length-p.length>=3)o.push(n.slice(p.length));return o};
  const split=s=>s.trim().split(/\s+/).filter(Boolean),bare=w=>w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%٪]+$/gu,''),num=/^[\d٠-٩]/;
  const OFF={ar:'خصم {n}',en:'{n} off',fr:'-{n}',tr:'{n} indirim',es:'-{n}'};
  function read(brief,lang,R){
    const L=R.lang[lang]||R.lang.ar,stop=new Set(L.stop.map(norm)),call=new Set(L.call.map(norm));
    let clauses=brief.split(/[،؛;!?؟\n]+|[.,:](?!\d)/).map(c=>split(c).map(bare).filter(Boolean)).filter(c=>c.length);
    const all=clauses.flat(),isStop=w=>stop.has(norm(w));
    const hit=(it)=>{const W=new Set(it.words.map(norm));let n=0,at=1e9;all.forEach((w,i)=>{if(forms(w).some(f=>W.has(f))){n++;at=Math.min(at,i)}});return[n,at]};
    let intent=null,best=[0,1e9];for(const it of R.intents){const h=hit(it);if(h[0]>best[0]||h[0]&&h[0]===best[0]&&h[1]<best[1]){best=h;intent=it}}
    const id=intent?.id||'any',ci=clauses.findIndex(c=>c.length>1&&call.has(norm(c[0]))),C=ci>=0?clauses[ci].join(' '):L.cta[id];if(ci>=0&&clauses.length>1)clauses=clauses.filter((_,i)=>i!==ci);
    const pc=all.find(w=>num.test(w)&&/[%٪]/.test(w)),N=pc?OFF[lang in OFF?lang:'ar'].replace('{n}',pc):null;
    const fit=(ws,max)=>{let o=[];for(const w of ws){if([...o,w].join(' ').length>max)break;o.push(w)}while(o.length>1&&isStop(o.at(-1)))o.pop();return o};
    const h=fit(clauses[0]||[],14),rest=(clauses[0]||[]).slice(h.length),pool=[...(rest.length>1?[rest]:[]),...clauses.slice(1)];
    const seen=new Set(h.map(norm)),K=[];for(const w of all){const n=norm(w);if(n.length<3||isStop(w)||num.test(w)||seen.has(n)||call.has(n))continue;seen.add(n);K.push(w)}
    return{intent:id,styles:[...new Set([...(intent?.styles||[]),...R.any])],roles:{H:h.join(' '),S:pool[0]||null,T:pool[1]||null,C,N,K,ALL:all.length>=8?brief.trim():null},line:L.line[id],fit,words:all.length}}
  /* النمط الصالح: كل خانة في وصفته لها نص من فكرتك أو سطر مناسب */
  function fill(r,style,recipe){const o={},max=k=>style.slots.find(s=>s.key===k)?.max||200,R=r.roles;let lined=false;
    for(const{key:k}of style.slots){const role=recipe[k];if(!role)continue;let v;
      if(role==='H')v=R.H;else if(role==='N')v=R.N;else if(role==='ALL')v=R.ALL;else if(role==='C')v=r.fit(split(R.C),max(k)).join(' ');
      else if(role[0]==='K')v=R.K[+role[1]-1];
      else{const src=role==='S'?R.S:R.T;v=src?r.fit(src,max(k)).join(' '):null;if(!v&&!lined&&[...r.line].length<=max(k)){v=r.line;lined=true}if(!v&&R.K.length>1)v=r.fit(R.K.slice(0,3),max(k)).join(' ')}
      if(!v)return null;if([...v].length>max(k)){v=r.fit(split(v),max(k)).join(' ');if(!v||[...v].length>max(k))return null}o[k]=v}
    return o}
  function plan(brief,lang,R,byId){const r=read(brief,lang,R),picks=[];for(const id of r.styles){const s=byId[id],c=s&&R.recipes[id]&&fill(r,s,R.recipes[id]);if(c)picks.push({id,content:c})}
    return{intent:r.intent,keys:r.roles.K.slice(0,4),picks}}
  /* الملوّن: يدور الألوان حتى تبتعد الخلفية عن لون الشخص، ويفضّل ألوان النمط إن كانت كافية */
  const lab=h=>{const f=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,n=parseInt(h.slice(1),16),[r,g,b]=[n>>16,n>>8&255,n&255].map(x=>f(x/255)),l=Math.cbrt(.4122*r+.5363*g+.0514*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b);return[.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s]};
  function turn(bg,subject,rotate){if(!subject)return 0;const S=lab(subject),far=d=>{const B=lab(d?rotate(bg,d):bg);return Math.hypot(B[0]-S[0],(B[1]-S[1])*2,(B[2]-S[2])*2)},d0=far(0);let best=0,bv=Math.max(d0*1.25,.16);if(d0>.24)return 0;for(let d=40;d<360;d+=40){const v=far(d);if(v>bv){bv=v;best=d}}return best}
  return{read,plan,turn,norm}})();
if(typeof module!=='undefined')module.exports=Crew;

/* تشغيل فريق منوال أمام المشاهد: كل خطوة تغيّر النسخة، واللوحة ترسم التغيير لحظة وقوعه. تستعمله المعاينة والموقع. يحتاج engine.js وcrew.js.
   النظير في Swift: CrewRun في ios/Minwal/UI/CrewView.swift. */
const AGENTS=['listener','director','writer','colourist','layout','checker'],AGENT_COL=['#2178E6','#CC3340','#1A40A8','#B84DBF','#D96B0D','#14804D'];
const crewHue=(h,d)=>{const f=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,g=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055,n=parseInt(h.slice(1),16),[r,G,b]=[n>>16,n>>8&255,n&255].map(x=>f(x/255)),l=Math.cbrt(.4122214708*r+.5363325363*G+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*G+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*G+.6299787005*b),L=.2104542553*l+.793617785*m-.0040720468*s,A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s,H=Math.atan2(B,A)+d*Math.PI/180;let C=Math.hypot(A,B);
  for(let i=0;i<24;i++,C*=.93){const a=C*Math.cos(H),q=C*Math.sin(H),x=(L+.3963377774*a+.2158037573*q)**3,y=(L-.1055613458*a-.0638541728*q)**3,z=(L-.0894841775*a-1.291485548*q)**3,o=[4.0767416621*x-3.3077115913*y+.2309699292*z,-1.2684380046*x+2.6097574011*y-.3413193965*z,-.0041960863*x-.7034186147*y+1.707614701*z];if(o.every(v=>v>-.002&&v<1.002)||i===23)return'#'+o.map(v=>Math.round(g(clamp(v))*255).toString(16).padStart(2,'0')).join('').toUpperCase()}};
class CrewLive{
  /* env: {canvas, byId, rules, shared, i18n, say(key,args)->نص, note(agent,text), agent(i|null), point(x,y), finish(state)} */
  constructor(env){this.env=env;this.R=new Renderer(env.canvas.getContext('2d'));this.P=new Renderer(new OffscreenCanvas(108,192).getContext('2d'));this.P.measure=true;hush(this.P.c);this.job=0;this.s=null;this.pace=1}
  opt(s=this.s){const q=s.src,total=s.style.duration;return{opening:'own',lang:s.lang,digits:s.lang==='ar'?'arab':'latn',shared:this.env.shared,video:q.v,subject:q.box,still:q.still,labels:this.env.i18n[s.lang].labels,look:s.look,lib:id=>this.env.byId[id],total,words:this.words(s,total)}}
  text(s=this.s){return{...s.style.content,...(this.env.i18n[s.lang].styles?.[s.style.id]?.content||{}),...s.content}}
  words(s,total){const tr=this.text(s).transcript;if(!tr)return[];const w=tr.split(/\s+/).filter(Boolean),n=w.reduce((x,k)=>x+k.length+2,0);let p=1;return w.map(k=>{const d=(total-1.4)*(k.length+2)/n,o={s:k,t0:p,t1:p+d};p+=d;return o})}
  draw(t=this.s?.t){const s=this.s;if(s)this.R.draw(s.style,this.text(),this.opt(),t,s.style.duration)}
  *scan(step){const s=this.s,o={...this.opt(),video:null},c=this.text();for(let t=.1;t<s.style.duration;t+=step){this.P.draw(s.style,c,o,t,s.style.duration);yield[t,this.P.hits]}}
  moments(){const seen={},out={};for(const[t,H]of this.scan(.2))for(const h of H)if(h.a>.6&&h.id!=='subject'&&!out[h.id]){seen[h.id]??=t;if(t-seen[h.id]>=.55)out[h.id]={t,p:[h.q.reduce((a,q)=>a+q[0],0)/4,h.q.reduce((a,q)=>a+q[1],0)/4]}}return out}
  /* نص يغطي الثلث الأعلى من الشخص، أي وجهه */
  clash(){if(!this.s.src.box?.crop)return null;const box=h=>{const X=h.q.map(p=>p[0]),Y=h.q.map(p=>p[1]);return[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]},run={};
    for(const[t,H]of this.scan(.2)){const body=H.filter(h=>h.id==='subject'&&!h.video&&h.a>.6).pop();if(!body)continue;const b=box(body),w=b[2]-b[0],h=b[3]-b[1],F=[b[0]+w*.25,b[1],b[0]+w*.75,b[1]+h*.33],A=w*.5*h*.33;
      for(const q of H){if(q.id==='subject'||q.a<=.6)continue;const r=box(q),x=Math.max(0,Math.min(r[2],F[2])-Math.max(r[0],F[0]))*Math.max(0,Math.min(r[3],F[3])-Math.max(r[1],F[1]));run[q.id]=x>A*.18?(run[q.id]||0)+.2:0;if(run[q.id]>=.8)return{t,p:[(F[0]+F[2])/2,(F[1]+F[3])/2]}}}return null}
  tone(){const{v,box:b}=this.s.src;if(!b)return null;try{const w=(v.videoWidth||v.width)/(v.packed?2:1),h=v.videoHeight||v.height,c=new OffscreenCanvas(1,1),x=c.getContext('2d');x.drawImage(v,w*(b.x+b.w*.3),h*b.y,w*b.w*.4,h*b.h,0,0,1,1);return'#'+[...x.getImageData(0,0,1,1).data].slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('')}catch{return null}}
  stop(){this.job++;this.env.agent(null)}
  async run(brief,lang,src,turn=0){const id=++this.job,E=this.env,T=(k,...a)=>E.say(k,a),rest=s=>new Promise((ok,no)=>setTimeout(()=>this.job===id?ok():no('stop'),s*1000*this.pace)),say=(i,x)=>{E.agent(i);E.note(i,x)};
    try{const plan=Crew.plan(brief,lang,E.rules,E.byId);this.s=null;this.live=false;if(!plan.picks.length){E.agent(null);E.fail?.();return}
      say(0,T('read',plan.keys.slice(0,3).join(lang==='ar'?'، ':', ')||brief));await rest(.9);
      const pick=plan.picks[turn%plan.picks.length],style=E.byId[pick.id],slots=style.slots.filter(s=>pick.content[s.key]!=null),s=this.s={style,lang,src,look:{},content:{...pick.content},t:0};this.choices=plan.picks.length;
      const M=this.moments();s.content=Object.fromEntries(slots.map(k=>[k.key,'']));s.t=Math.min(style.hold?.[0]||4,style.duration-.3);say(1,T('pick',lang==='ar'?style.name.ar:style.name.en,plan.picks.length));E.point(540,960);this.draw();await rest(1.1);
      for(const k of slots){const tx=[...pick.content[k.key]];if(k.kind==='transcript'){s.content[k.key]=tx.join('');continue}const m=M[k.key];if(m){s.t=m.t;E.point(...m.p)}say(2,tx.join(''));const st=Math.max(1,Math.ceil(tx.length/8));for(let n=st;n<tx.length+st;n+=st){s.content[k.key]=tx.slice(0,n).join('');this.draw();await rest(.06)}await rest(.4)}
      const tone=this.tone(),bg=style.palette.bg;E.point(860,420);if(tone&&bg){const d=Crew.turn(bg,tone,crewHue);if(d)s.look.palette=Object.fromEntries(Object.entries(style.palette).map(([k,v])=>[k,/^#\w{6}$/.test(v)?crewHue(v,d):v]));say(3,T(d?'hue':'hue0'));this.draw();await rest(.9)}
      let moved=0;for(let n=0,q;n<4&&(q=this.clash());n++){const u=s.look.subject??={s:1,dy:0,dx:0};u.s=Math.max(.6,u.s*.9);u.dy=Math.min(.2,u.dy+.04);moved++;s.t=q.t;E.point(...q.p);this.draw();await rest(.25)}say(4,T(moved?'move':'move0'));await rest(.7);
      const audit=()=>inspect(style,this.text(),{...this.opt(),video:null},style.duration),KS=['safe','small','shrunk','contrast','read'];let r=audit(),cut=0;for(let n=0;n<3;n++){const bad=[...r.read,...r.shrunk,...r.safe],k=slots.find(k=>s.content[k.key].includes(' ')&&bad.some(b=>b.includes(s.content[k.key])));if(!k)break;s.content[k.key]=s.content[k.key].split(' ').slice(0,-1).join(' ');cut++;r=audit()}
      E.point(540,1500);say(5,T(cut?'cut':'ok',KS.filter(k=>!r[k].length).length,KS.length));this.draw();await rest(.9);E.agent(null);this.live=true;s.t=0;E.finish?.(s)}catch(e){if(e!=='stop')throw e}}
  /* بعد انتهاء البناء يدور الريل وحده */
  tick(dt){if(!this.s)return;if(this.live)this.s.t=(this.s.t+dt)%this.s.style.duration;this.draw()}
}
