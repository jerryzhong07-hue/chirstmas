'use strict';
(() => {
const canvas=document.getElementById('scene'),ctx=canvas.getContext('2d',{alpha:false});
const greeting=document.getElementById('greeting'),controls=document.getElementById('controls');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=0,H=0,dpr=1,scale=1,baseY=0,tipY=0,yaw=0,start=null,last=0,elapsed=0,dragging=false,lastX=0,turn=0,shown=false;
const TAU=Math.PI*2,particles=[],sky=[],snow=[],sparks=[];
const METEOR=11.5,IMPACT=14.5,LIGHT_DURATION=2.2,GREETING_DELAY=2.5;
const fireworks=[];
let nextFirework=IMPACT+LIGHT_DURATION;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const colors=['#ffe7f2','#ffd1e5','#ffafd1','#ed92bf','#b9639a'];
for(let strand=0;strand<3;strand++)for(let i=0;i<620;i++){
 const f=i/619,r=164*(1-f)**1.05*(1+.075*Math.sin(f*31));
 const a=f*5.4*TAU+strand*TAU/3;
 particles.push({x:Math.cos(a)*r,y:f*420,z:Math.sin(a)*r,r,a,size:rand(.7,1.5),color:colors[Math.random()<.7?0:1],app:1.5+f*3+rand(0,.5),dur:rand(4,5.5),tree:true});
}
for(let i=0;i<2400;i++){
 const f=Math.random()**.8,r=164*(1-f)**1.05*rand(.45,1.02),a=rand(0,TAU);
 particles.push({x:Math.cos(a)*r,y:f*420,z:Math.sin(a)*r,r,a,size:rand(.45,1.25),color:colors[Math.floor(rand(0,4))],app:1.8+f*3.5+rand(0,.6),dur:rand(4,5.5),tree:true});
}
for(let ring=0;ring<13;ring++){
 const r=164*(.65+ring*.22),count=100+ring*23;
 for(let i=0;i<count;i++){
 const a=i/count*TAU+ring*.42,rr=r+rand(-1,1);
 particles.push({x:Math.cos(a)*rr,y:-2,z:Math.sin(a)*rr,r:rr,a,size:rand(.45,1),color:colors[Math.floor(rand(1,5))],app:.4+ring*.06,dur:4.2,tree:false});
 }
}
for(let i=0;i<140;i++)sky.push({x:Math.random(),y:Math.random(),r:rand(.35,1.25),a:rand(.15,.65),phase:rand(0,TAU)});
for(let i=0;i<40;i++)snow.push({x:Math.random(),y:Math.random(),r:rand(.4,1.3),speed:rand(.008,.022),phase:rand(0,TAU)});
for(let i=0;i<60;i++)sparks.push({a:rand(0,TAU),speed:rand(25,140),life:rand(.4,1.5)});
function resize(){
 W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 const landscape=H<550&&W>H;
 scale=Math.min(W/(landscape?720:410),H/(landscape?610:890));
 baseY=H*(landscape?.86:.82);tipY=baseY-444*scale;
}
addEventListener('resize',resize);resize();
function project(x,y,z){
 const a=yaw+turn,xx=x*Math.cos(a)+z*Math.sin(a),zz=-x*Math.sin(a)+z*Math.cos(a);
 const perspective=1100/(1100+zz);
 return [W/2+xx*scale*perspective,baseY-y*scale*perspective+zz*.20*scale,clamp(.65-zz/900,.2,1)];
}
function glow(x,y,r,power=1){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,225,244,${.65*power})`);g.addColorStop(.12,`rgba(255,175,215,${.2*power})`);g.addColorStop(.45,`rgba(230,102,170,${.07*power})`);g.addColorStop(1,'rgba(180,70,140,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function star(x,y,r,t){
 glow(x,y,r*5,.8);ctx.save();ctx.translate(x,y);ctx.beginPath();
 for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
 ctx.closePath();ctx.fillStyle='#ffeef8';ctx.shadowBlur=14;ctx.shadowColor='#ffb3d9';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=.7;ctx.stroke();ctx.restore();
 const shimmer=(Math.sin(t*2)+1)*.5;ctx.globalAlpha=.5+shimmer*.4;ctx.strokeStyle='#ffeef8';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(x-r*1.6,y);ctx.lineTo(x+r*1.6,y);ctx.moveTo(x,y-r*1.6);ctx.lineTo(x,y+r*1.6);ctx.stroke();ctx.globalAlpha=1;
}
function begin(){window.christmasMusic?.start();fireworks.length=0;nextFirework=IMPACT+LIGHT_DURATION;start=performance.now();elapsed=0;shown=false;greeting.classList.remove('visible');greeting.setAttribute('aria-hidden','true');controls.classList.remove('visible');controls.inert=true;document.getElementById('invitation').classList.add('hidden');if(reduced)start-=20000;}
document.getElementById('open').addEventListener('click',begin);
document.getElementById('replay').addEventListener('click',begin);
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(dragging){turn+=(e.clientX-lastX)*.008;lastX=e.clientX;}});
canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
let hiddenAt=null;document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=performance.now();else{if(start!==null&&hiddenAt!==null)start+=performance.now()-hiddenAt;hiddenAt=null;last=performance.now();}});
function launchFirework(t){
 const side=Math.random()<.5;
 const color=[330,345,285,40][Math.floor(Math.random()*4)];
 const dots=Array.from({length:64},(_,i)=>({a:i/64*TAU+rand(-.025,.025),v:rand(.5,1),size:rand(.7,1.5)}));
 fireworks.push({x:side?rand(.08,.3):rand(.7,.92),y:rand(.24,.48),start:t,hue:color,dots});
}
function drawFireworks(t){
 if(reduced||t<IMPACT+LIGHT_DURATION)return;
 if(t>=nextFirework){launchFirework(t);nextFirework=t+rand(.65,1.2);}
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=fireworks.length-1;i>=0;i--){
  const fw=fireworks[i],age=t-fw.start;
  if(age>3.4){fireworks.splice(i,1);continue;}
  const x=fw.x*W,y=fw.y*H,radius=Math.min(W*.26,H*.18,165);
  if(age<.8){
   const u=age/.8,ry=y+(1-u)**1.7*H*.48;
   const trail=ctx.createLinearGradient(x,ry,x,ry+28);trail.addColorStop(0,'#ffe1ec');trail.addColorStop(1,'#ffaccf00');
   ctx.fillStyle=trail;ctx.fillRect(x,ry,1.4,28);glow(x,ry,9,.55);continue;
  }
  const burst=age-.8,fade=Math.max(0,1-burst/2.6)**1.5;
  if(burst<.18)glow(x,y,34,(1-burst/.18)*.45);
  for(const d of fw.dots){
   const reach=radius*d.v*(1-Math.exp(-burst*1.65));
   const prev=radius*d.v*(1-Math.exp(-Math.max(0,burst-.055)*1.65));
   const gravity=burst*burst*13;
   ctx.globalAlpha=fade*(.6+.25*Math.sin(burst*18+d.a*9));
   ctx.strokeStyle=`hsl(${fw.hue+Math.sin(d.a)*12} 90% 80%)`;ctx.lineWidth=d.size;
   ctx.beginPath();ctx.moveTo(x+Math.cos(d.a)*prev,y+Math.sin(d.a)*prev+Math.max(0,burst-.055)**2*13);ctx.lineTo(x+Math.cos(d.a)*reach,y+Math.sin(d.a)*reach+gravity);ctx.stroke();
  }
 }
 ctx.restore();
}
function frame(now){
 const dt=clamp((now-last)/1000,0,.05);last=now;
 const t=start===null?0:(now-start)/1000;elapsed=t;if(!dragging&&!reduced)yaw+=dt*(start===null?.035:.16);
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#100710';ctx.fillRect(0,0,W,H);
 const haze=ctx.createRadialGradient(W*.5,H*.58,0,W*.5,H*.58,Math.max(W,H)*.65);haze.addColorStop(0,'#211022');haze.addColorStop(.55,'#150a17');haze.addColorStop(1,'#0c060f');ctx.fillStyle=haze;ctx.fillRect(0,0,W,H);
 for(const s of sky){ctx.globalAlpha=s.a*(.7+.3*Math.sin(now*.0006+s.phase));ctx.fillStyle='#ffe2f1';ctx.fillRect(s.x*W,s.y*H,s.r,s.r);}
 ctx.globalAlpha=1;
 if(start!==null)drawFireworks(t);
 if(start!==null){
  const p=project(0,444,0),tx=p[0],ty=p[1];
  glow(W/2,baseY,230*scale,Math.min(t/2,1)*.2);
  ctx.globalCompositeOperation='lighter';
  for(const p of particles){
   if(t<p.app)continue;
   const u=clamp((t-p.app)/p.dur,0,1),e=1-(1-u)**2.4;
   const r=20+(p.r-20)*e,a=p.a-(1-e)*2.8;
   const pp=project(Math.cos(a)*r,-4+(p.y+4)*e,Math.sin(a)*r);
   const waveHeight=(t-IMPACT)/LIGHT_DURATION*420;
   const lit=p.tree?clamp((waveHeight-p.y+18)/36,0,1):1;
   const pulse=t>IMPACT&&t<IMPACT+LIGHT_DURATION+.4?Math.exp(-(((waveHeight-p.y)/35)**2)):0;
   ctx.globalAlpha=clamp(pp[2]*(p.tree?(.2+.9*lit):.85)+pulse*.65,0,1);
   ctx.fillStyle=p.color;
   const sz=Math.max(.5,p.size*scale*(1.0+pp[2]*.65));ctx.fillRect(pp[0],pp[1],sz,sz);
  }
  ctx.globalAlpha=1;
  if(t>METEOR&&t<IMPACT){
   const v=((t-METEOR)/(IMPACT-METEOR))**1.35,sx=W*.05,sy=ty-H*.12;
   const destinationY=baseY;
   for(let j=35;j>=0;j--){const f=Math.max(0,v-j*.009),x=sx+(tx-sx)*f,y=sy+(destinationY-sy)*f;ctx.globalAlpha=(1-j/36)*.7;ctx.fillStyle='#ffd7ee';ctx.beginPath();ctx.arc(x,y,Math.max(.6,(1-j/36)*2.2*scale),0,TAU);ctx.fill();}ctx.globalAlpha=1;glow(sx+(tx-sx)*v,sy+(destinationY-sy)*v,55*scale,.8);
  }
  if(t>=IMPACT){
   const age=t-IMPACT;
   if(age<1.4){const r=(50+age*480),alpha=(1-age/1.4)**2;ctx.strokeStyle=`rgba(255,177,220,${alpha*.65})`;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(W/2,baseY,r*scale,r*.18*scale,0,0,TAU);ctx.stroke();
    for(const s of sparks){if(age>s.life)continue;const rr=age*s.speed;ctx.globalAlpha=(1-age/s.life)*.8;ctx.fillStyle='#ffe4f3';ctx.fillRect(tx+Math.cos(s.a)*rr*scale,baseY+Math.sin(s.a)*rr*scale+age*age*15,1.4,1.4);}ctx.globalAlpha=1;
   }
   if(age<LIGHT_DURATION){
    const light=project(0,age/LIGHT_DURATION*420,0);
    glow(light[0],light[1],85*scale,.55);
   }else{
    star(tx,ty,21*scale*(.92+.05*Math.sin(t*1.8))*Math.min(1,(age-LIGHT_DURATION)/.35),t);
   }
   if(age<.3){ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(255,232,247,${.15*(1-age/.3)**2})`;ctx.fillRect(0,0,W,H);}
   if(!shown&&age>GREETING_DELAY){shown=true;greeting.classList.add('visible');greeting.setAttribute('aria-hidden','false');controls.classList.add('visible');controls.inert=false;}
  }
  ctx.globalCompositeOperation='source-over';
 }
 for(const s of snow){const y=((s.y+(reduced?0:now*.001*s.speed))%1)*H,x=s.x*W+(reduced?0:Math.sin(now*.0003+s.phase)*14);ctx.globalAlpha=.18;ctx.fillStyle='#f9deed';ctx.beginPath();ctx.arc(x,y,s.r,0,TAU);ctx.fill();}ctx.globalAlpha=1;
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();

