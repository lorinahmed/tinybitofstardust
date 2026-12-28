(() => {
'use strict';
const $=id=>document.getElementById(id), tau=2*Math.PI;
const gold='#ffce8a',blue='#8ed7ed',white='#f5f3ef',mute='#c1cbe1',grid='#344055';
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function context(id){
 const e=$(id),w=e.clientWidth,h=e.clientHeight,k=Math.min(devicePixelRatio,2);
 if(e.width!==Math.round(w*k)||e.height!==Math.round(h*k)){e.width=Math.round(w*k);e.height=Math.round(h*k)}
 const c=e.getContext('2d');c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);
 c.font='12px system-ui';c.textBaseline='middle';return {w,h,c}
}
function text(c,x,y,str,align='center',col=mute){c.textAlign=align;c.fillStyle=col;c.fillText(str,x,y)}
function line(c,x,y,u,v,col=grid,lw=1){
 c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function point(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function curve(c,start,length,fn,color,weight=2){
 c.strokeStyle=color;c.lineWidth=weight;c.beginPath();
 for(let i=0;i<=480;i++)c.lineTo(start+i/480*length,fn(i/480));
 c.stroke()
}
function axes(id,xs,ys,xLabel,yLabel){
 const {c,w,h}=context(id),left=43,right=w-20,top=32,bottom=h-49;
 const x=v=>left+(v-xs[0])/(xs.at(-1)-xs[0])*(right-left);
 const y=v=>bottom-(v-ys[0])/(ys.at(-1)-ys[0])*(bottom-top);
 for(const i of xs){line(c,x(i),top,x(i),bottom,i===0?'#768399':grid);text(c,x(i),bottom+15,i)}
 for(const i of ys){line(c,left,y(i),right,y(i),i===0?'#768399':grid);text(c,left-6,y(i),i,'right')}
 text(c,2,10,yLabel,'left');text(c,(left+right)/2,h-8,xLabel);
 return {c,x,y,left,right,top,bottom}
}
// Stationary granular texture on a sphere with a dimmer limb.
const surface=document.createElement('canvas');surface.width=surface.height=600;
const sc=surface.getContext('2d'),pixels=sc.createImageData(600,600),rand=rng(225);
const field=Float32Array.from({length:65536},rand);
function grain(x,y){
 const u=Math.floor(x),v=Math.floor(y),dx=x-u,dy=y-v;
 const f=(a,b)=>field[(a&255)+256*(b&255)];
 return ((1-dx)*f(u,v)+dx*f(u+1,v))*(1-dy)+((1-dx)*f(u,v+1)+dx*f(u+1,v+1))*dy
}
for(let j=0;j<600;j++)for(let i=0;i<600;i++){
 let x=(i-299.5)/300,y=(j-299.5)/300,z=Math.sqrt(1-x*x-y*y);if(!z)continue;
 let u=Math.atan2(x,z),v=Math.asin(y),p=4*(i+j*600);
 const m=.36*grain(u*9,v*9)+.33*grain(u*37,v*37)+.23*grain(u*130,v*130)+.08*rand();
 const b=.38+.39*z+.72*(m-.5);
 pixels.data.set([255,Math.min(249,80+196*b),Math.max(0,290*b-55),255],p)
}
sc.putImageData(pixels,0,0);
function star(c,x,y,r,q){
 const g=c.createRadialGradient(x,y,r*.85,x,y,r*2.6);
 g.addColorStop(0,'#ffbf6c');g.addColorStop(.13,'#ff943a77');g.addColorStop(.42,'#ff783021');g.addColorStop(1,'#ff773000');
 point(c,x,y,r*2.6,g);
 c.save();c.globalAlpha=.76+.24*q;
 c.drawImage(surface,x-r,y-r,2*r,2*r);c.restore();
}
let phase=.16,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,loop=0,last=0;
function pulse(){
 const {c,w,h}=context('pulse'),narrow=w<450;
 const wave=p=>(1-Math.cos(tau*p))/2,q=wave(phase);
 const x=narrow?16:w*.43,L=w-x-17,y=narrow?h-53:h*.75,H=narrow?82:h*.52;
 star(c,narrow?w/2:w*.20,narrow?97:h/2,(narrow?68:Math.min(h*.31,w*.138))*(1+.085*Math.cos(tau*(phase-.08))),q);
 for(let i=0;i<=4;i++)line(c,x,y-i*H/4,x+L,y-i*H/4);
 text(c,x,y-H-20,'Brighter ↑','left');text(c,x,y+23,'0 h','left');text(c,x+L/2,y+23,'6 h');text(c,x+L,y+23,'12 h','right');
 curve(c,x,L,v=>y-H*wave(v),gold,2.5);
 line(c,x+phase*L,y-H-4,x+phase*L,y+4,'#ffffff88');
 point(c,x+phase*L,y-q*H,5,white);
 $('phase').value=Math.round(phase*1000);
 $('phase').setAttribute('aria-valuetext',(phase*12).toFixed(1)+' hours, '+Math.round(q*100)+' percent of brightness range')
}
function animate(now){
 if(now-last>32){phase=(phase+Math.min(now-last,60)/8000)%1;last=now;pulse()}
 loop=requestAnimationFrame(animate)
}
function play(){
 cancelAnimationFrame(loop);$('play').textContent=playing?'Pause':'Play';
 if(visible&&playing&&!document.hidden){last=performance.now();loop=requestAnimationFrame(animate)}
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()}).observe($('pulse'));
document.addEventListener('visibilitychange',play);
$('play').onclick=()=>{playing=!playing;play()};
$('phase').oninput=()=>{playing=false;play();phase=+$('phase').value/1000;pulse()};
function val(id,u){
 const e=$(id),label=e.value+u;
 e.setAttribute('aria-valuetext',label);e.parentElement.querySelector('output').textContent=label;
 return +e.value
}
function mix(){
 const pa=val('pa',' h'),pb=val('pb',' h'),aa=val('aa','%'),ab=val('ab','%');
 const {c,y,left,right}=axes('mix',[0,12,24,36,48],[-30,-15,0,15,30],'Time (hours)','Light change (%)');
 const A=p=>aa*Math.sin(tau*p*48/pa),B=p=>ab*Math.sin(tau*p*48/pb);
 curve(c,left,right-left,p=>y(A(p)),gold,1.6);
 c.setLineDash([6,4]);curve(c,left,right-left,p=>y(B(p)),blue,1.8);c.setLineDash([]);
 curve(c,left,right-left,p=>y(A(p)+B(p)),white,2.4);
 $('mix').setAttribute('aria-label','Wave A '+aa+' percent every '+pa+' hours, wave B '+ab+' percent every '+pb+' hours. Combined range within plus or minus '+(aa+ab)+' percent.')
}
for(const id of ['pa','pb','aa','ab'])$(id).oninput=mix;
$('swap').onclick=()=>{const v=$('aa').value;$('aa').value=$('ab').value;$('ab').value=v;mix()};
$('reset').onclick=()=>{for(const id of ['pa','pb','aa','ab'])$(id).value=$(id).defaultValue;mix()};
function bars(strict){
 const [l,s]=strict?[421,42]:[668,82];
 $('all').setAttribute('aria-pressed',!strict);$('clean').setAttribute('aria-pressed',strict);
 $('bar').firstElementChild.style.width=100*l/(l+s)+'%';
 $('counts').innerHTML='<strong class="sun">Longer '+l+' ('+(100*l/(l+s)).toFixed(1)+'%)</strong> · <strong class="ice">Shorter '+s+'</strong><br>'+(strict?'Only sources with at least 60 clean Gaia G visits, no blending flag and reliable G photometry.':'Every Gaia DR4 aRRd68 entry.')
}
$('all').onclick=()=>bars(false);$('clean').onclick=()=>bars(true);
const random=rng(1234),deviates=Array.from({length:4000},()=>Math.sqrt(-2*Math.log(1-random()))*Math.cos(tau*random()));
function bias(){
 const noise=val('noise',' mmag'),limit=val('cut',' mmag');
 const values=deviates.map(z=>20+noise*z),kept=values.filter(v=>v>limit);
 const bins=new Uint16Array(120);
 values.forEach(v=>bins[Math.floor(v)+40]++);
 const top=Math.ceil(Math.max(...bins)/100)*100;
 const {c,x,y,bottom}=axes('bias',[-40,-10,20,50,80],[0,top/2,top],'Fitted coefficient (mmag)','Trials per 1 mmag');
 bins.forEach((n,j)=>{c.fillStyle=j-40>=limit?gold:'#718096';c.fillRect(x(j-40),y(n),x(1)-x(0),bottom-y(n))});
 line(c,x(limit),y(top),x(limit),bottom,white,1.5);
 text(c,x(limit)+(limit>25?-5:5),y(top)+10,'Cutoff',limit>25?'right':'left',white);
 $('biasText').textContent=kept.length?kept.length+' of 4,000 kept. Their mean is '+(kept.reduce((a,b)=>a+b)/kept.length).toFixed(1)+' mmag. True value 20 mmag.':'No measurements passed. Lower the cutoff to see a mean.'
}
$('noise').oninput=$('cut').oninput=bias;
let rows=[],dots=[],index=0;
function scatter(){
 const {c,x,y}=axes('scatter',[-400,-200,0,200,400],[-300,-150,0,150,300],'Gaia G · long − short (mmag)','OGLE I · long − short (mmag)');
 dots=rows.map(r=>{
  const X=x(r[4]-r[5]),Y=y(r[6]-r[7]);
  point(c,X,Y,3.4,(r[4]-r[5])*(r[6]-r[7])>0?'#88d7f1bd':gold);
  return [X,Y]
 });
 const [u,v]=dots[index];
 point(c,u,v,4,gold);c.strokeStyle=white;c.lineWidth=1.7;c.beginPath();c.arc(u,v,7,0,tau);c.stroke()
}
function inspect(i){
 index=i;const r=rows[i];$('pick').value=i;scatter();
 const long=r[4]>r[5],period=r[long?2:3],pts=r[8],mag=pts.map(p=>p[1]);
 const lo=Math.floor(Math.min(...mag)*10)/10,hi=Math.ceil(Math.max(...mag)*10)/10;
 const {c,x,y}=axes('fold',[0,.25,.5,.75,1],[hi,+((hi+lo)/2).toFixed(2),lo],'Phase (cycles)','Gaia G (mag) · brighter ↑');
 for(const p of pts)point(c,x(p[0]),y(p[1]),2.8,'#ffce8acf');
 $('fold').setAttribute('aria-label',pts.length+' Gaia observations spanning '+lo+' to '+hi+' magnitudes folded at '+period+' days');
 $('readout').innerHTML='<strong>'+r[1]+'</strong><br>Gaia DR4 '+r[0]+'<br>Long / short period · '+r[2].toFixed(5)+' / '+r[3].toFixed(5)+' days<br>Long / short amplitude (mmag)<br><span class="sun">Gaia G · '+r[4].toFixed(1)+' / '+r[5].toFixed(1)+'</span> &nbsp; <span class="ice">OGLE I · '+r[6].toFixed(1)+' / '+r[7].toFixed(1)+'</span><br>'+pts.length+' visits folded at the '+(long?'longer':'shorter')+' period.'+(r[1].endsWith('35159')?' Low-quality I fit.':'')
}
function nearest(e){
 if(!dots.length)return;
 const box=$('scatter').getBoundingClientRect();
 const dist=dots.map(([x,y])=>Math.hypot(e.clientX-box.x-x,e.clientY-box.y-y));
 const min=Math.min(...dist),i=dist.indexOf(min);
 if(min<23&&i!==index)inspect(i)
}
$('scatter').onpointermove=e=>{if(e.pointerType==='mouse')nearest(e)};
$('scatter').onclick=nearest;
$('pick').onchange=e=>inspect(+e.target.value);
$('odd').onclick=()=>{if(rows.length)inspect(rows.findIndex(r=>r[1].endsWith('35159')))};
fetch('stars.json').then(r=>r.json()).then(data=>{
 rows=data;rows.forEach((r,i)=>$('pick').add(new Option(r[1],i)));inspect(0)
}).catch(()=>{$('readout').textContent='The star measurements could not load. Please reload the page.'});
function draw(){pulse();mix();bias();if(rows.length)inspect(index)}
bars(false);draw();window.addEventListener('resize',draw)
})();
