// 定制动态星空背景：
// 1) 识别内嵌星空照片中的恒星/密集星尘并压暗静态白点（月亮与蓝色星云保留）；
// 2) 用“锐利钻芯 + 十字星芒 + 高次幂外圈衰减”的动态粒子替代；
// 3) 整张星空缓慢呼吸漂移，所有星粒独立闪烁/漂浮，并叠加缓缓流星。
// 纯 2D 画布，位于 WebGL 场景之下；不拦截指针，不影响原有 3D 交互。
import {wishSkyImage} from './sky-image.js';

const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};

// 原图弯月所在区域（归一化坐标）。月亮不是“白点星粒”，整体保留。
const MOON={u:.105,v:.225,ru:.075,rv:.135};
function nearMoon(u,v){
 const dx=(u-MOON.u)/MOON.ru,dy=(v-MOON.v)/MOON.rv;
 return dx*dx+dy*dy<1;
}

// 生成一颗星的精灵：菱形锐芯、十字星芒、按距离高次幂衰减的辉光。
function makeStarSprite(kind){
 const S=128,C=S/2;
 const cv=document.createElement('canvas');
 cv.width=cv.height=S;
 const g=cv.getContext('2d');
 if(!g)return cv;
 const image=g.createImageData(S,S),d=image.data;
 const tint=kind===1?[205,226,255]:kind===2?[255,238,208]:[255,255,255];
 for(let y=0;y<S;y++){
  for(let x=0;x<S;x++){
   const nx=(x-C)/C,ny=(y-C)/C;
   const r=Math.hypot(nx,ny);
   if(r>=1)continue;
   // 外圈辉光：(1-r)^5.2，距离稍远即快速衰减。
   const glow=.16*Math.pow(1-r,5.2);
   // 锐利菱形钻芯。
   const l1=Math.abs(nx)+Math.abs(ny);
   const core=1.08*Math.pow(Math.max(0,1-l1/.17),2.1);
   // 十字星芒：横向/纵向细射线，沿轴高次幂淡出。
   const rayX=Math.exp(-(ny*ny)/(2*.020*.020))*Math.pow(Math.max(0,1-Math.abs(nx)),2.35)*.82;
   const rayY=Math.exp(-(nx*nx)/(2*.020*.020))*Math.pow(Math.max(0,1-Math.abs(ny)),2.35)*.82;
   const tightX=Math.exp(-(ny*ny)/(2*.008*.008))*Math.pow(Math.max(0,1-Math.abs(nx)),5.5)*.55;
   const tightY=Math.exp(-(nx*nx)/(2*.008*.008))*Math.pow(Math.max(0,1-Math.abs(ny)),5.5)*.55;
   const a=clamp(glow+core+rayX+rayY+tightX+tightY,0,1);
   const i=(y*S+x)*4;
   d[i]=tint[0];d[i+1]=tint[1];d[i+2]=tint[2];d[i+3]=Math.round(a*255);
  }
 }
 g.putImageData(image,0,0);
 return cv;
}

function tintOf(r,g,b){
 return b>r+10?1:(r>b+12?2:0);
}

// 识别照片里的点状恒星与可采样星尘，并生成压暗后的底图。
function extractStars(img,dustLimit){
 const W=img.naturalWidth,H=img.naturalHeight;
 const ac=document.createElement('canvas');
 ac.width=W;ac.height=H;
 const ax=ac.getContext('2d',{willReadFrequently:true});
 if(!ax)return {canvas:img,stars:[],dust:[]};
 ax.drawImage(img,0,0);
 let frame;
 try{frame=ax.getImageData(0,0,W,H);}
 catch(e){return {canvas:img,stars:[],dust:[]};}
 const data=frame.data,N=W*H;
 const score=new Float32Array(N);
 const mask=new Uint8Array(N);
 const dustCandidates=[];
 for(let p=0;p<N;p++){
  const i=p*4,r=data[i],g=data[i+1],b=data[i+2];
  const x=p%W,y=(p/W)|0;
  if(nearMoon(x/W,y/H))continue;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  const lum=(.2126*r+.7152*g+.0722*b)/255;
  const neutral=mn/(mx+1);
  const w=smooth(.34,.72,lum)*smooth(.46,.74,neutral)*(mx-mn<122?1:.48);
  score[p]=w;
  if(lum>.36&&neutral>.48&&(mx-mn)<122)mask[p]=1;
  if(w>.12&&Math.random()<w*.075&&dustCandidates.length<14000)dustCandidates.push(p);
 }

 // 连通域：提取较亮、边界清晰的恒星，用于大星芒粒子。
 const label=new Int32Array(N);
 const comps=[];
 const stack=[];
 for(let p=0;p<N;p++){
  if(!mask[p]||label[p])continue;
  const id=comps.length;
  const c={n:0,sx:0,sy:0,sr:0,sg:0,sb:0,peak:0,minX:W,minY:H,maxX:0,maxY:0};
  label[p]=id+1;stack.push(p);
  while(stack.length){
   const q=stack.pop();
   const x=q%W,y=(q/W)|0;
   const qi=q*4;
   c.n++;c.sx+=x;c.sy+=y;c.sr+=data[qi];c.sg+=data[qi+1];c.sb+=data[qi+2];
   c.peak=Math.max(c.peak,(.2126*data[qi]+.7152*data[qi+1]+.0722*data[qi+2])/255);
   if(x<c.minX)c.minX=x;if(x>c.maxX)c.maxX=x;
   if(y<c.minY)c.minY=y;if(y>c.maxY)c.maxY=y;
   if(x>0){const z=q-1;if(mask[z]&&!label[z]){label[z]=id+1;stack.push(z);}}
   if(x<W-1){const z=q+1;if(mask[z]&&!label[z]){label[z]=id+1;stack.push(z);}}
   if(y>0){
    let z=q-W;if(mask[z]&&!label[z]){label[z]=id+1;stack.push(z);}
    if(x>0){z=q-W-1;if(mask[z]&&!label[z]){label[z]=id+1;stack.push(z);}}
    if(x<W-1){z=q-W+1;if(mask[z]&&!label[z]){label[z]=id+1;stack.push(z);}}
   }
   if(y<H-1){
    let z=q+W;if(mask[z]&&!label[z]){label[z]=id+1;stack.push(z);}
    if(x>0){z=q+W-1;if(mask[z]&&!label[z]){label[z]=id+1;stack.push(z);}}
    if(x<W-1){z=q+W+1;if(mask[z]&&!label[z]){label[z]=id+1;stack.push(z);}}
   }
  }
  comps.push(c);
 }

 function ringColor(c){
  const cx=(c.minX+c.maxX)/2,cy=(c.minY+c.maxY)/2;
  const rad=Math.max(c.maxX-c.minX,c.maxY-c.minY)/2+3.5;
  let sr=0,sg=0,sb=0,n=0;
  const x0=Math.max(0,Math.floor(cx-rad-2)),x1=Math.min(W-1,Math.ceil(cx+rad+2));
  const y0=Math.max(0,Math.floor(cy-rad-2)),y1=Math.min(H-1,Math.ceil(cy+rad+2));
  for(let y=y0;y<=y1;y++){
   for(let x=x0;x<=x1;x++){
    const p=y*W+x;
    if(mask[p])continue;
    const d=Math.hypot(x-cx,y-cy);
    if(d>=rad-1.6&&d<=rad+2.6){
     const i=p*4;sr+=data[i];sg+=data[i+1];sb+=data[i+2];n++;
    }
   }
  }
  return n>=4?[sr/n,sg/n,sb/n]:[15,26,58];
 }

 const stars=[];
 for(const c of comps){
  const bw=c.maxX-c.minX+1,bh=c.maxY-c.minY+1;
  const longSide=Math.max(bw,bh),shortSide=Math.max(1,Math.min(bw,bh));
  // 大片银河亮核/超长轨迹不按单颗十字星处理，但仍会被全局压暗。
  if(c.n>260||bw>34||bh>34)continue;
  if(longSide>38&&longSide/shortSide>4.5)continue;
  const cx=(c.minX+c.maxX)/2,cy=(c.minY+c.maxY)/2;
  const [br,bg,bb]=ringColor(c);
  stars.push({
   u:(cx+.5)/W,v:(cy+.5)/H,
   px:cx,py:cy,
   radius:Math.sqrt(c.n/Math.PI),
   peak:clamp(c.peak,.38,1),
   tint:tintOf(c.sr/c.n,c.sg/c.n,c.sb/c.n),
   bg:[br,bg,bb],
   patchR:clamp(longSide*1.35+4,5,24)
  });
 }

 // 全局压暗静态星点；月亮区域 score 已置 0，蓝色星云因中性度低而保留。
 for(let p=0;p<N;p++){
  const w=score[p];
  if(w<=.01)continue;
  const k=1-.92*w;
  const i=p*4;
  data[i]*=k;data[i+1]*=k;data[i+2]*=k;
 }
 ax.putImageData(frame,0,0);

 // 对亮星光晕用邻近夜空色做小范围柔化覆盖，避免留下环形残辉。
 for(const s of stars){
  const [r,g,b]=s.bg,R=s.patchR;
  const rg=ax.createRadialGradient(s.px,s.py,0,s.px,s.py,R);
  rg.addColorStop(0,`rgba(${r|0},${g|0},${b|0},.92)`);
  rg.addColorStop(.55,`rgba(${r|0},${g|0},${b|0},.55)`);
  rg.addColorStop(1,`rgba(${r|0},${g|0},${b|0},0)`);
  ax.fillStyle=rg;
  ax.beginPath();ax.arc(s.px,s.py,R,0,TAU);ax.fill();
 }

 // 密集星尘：从原始亮像素中采样，交给微小粒子闪烁。
 for(let i=dustCandidates.length-1;i>0;i--){
  const j=(Math.random()*(i+1))|0;
  [dustCandidates[i],dustCandidates[j]]=[dustCandidates[j],dustCandidates[i]];
 }
 const dust=dustCandidates.slice(0,dustLimit).map(p=>{
  const i=p*4;
  return {
   u:((p%W)+.5)/W,
   v:(((p/W)|0)+.5)/H,
   peak:clamp(score[p],.18,.9),
   tint:tintOf(data[i],data[i+1],data[i+2]),
   dust:true
  };
 });

 const maxStars=4200;
 if(stars.length>maxStars){
  stars.sort((a,b)=>(b.peak*(b.radius+1))-(a.peak*(a.radius+1)));
  stars.length=maxStars;
 }
 return {canvas:ac,stars,dust};
}

export function startWishSky(){
 if(typeof window==='undefined'||typeof document==='undefined')return;
 if(document.getElementById('wish-sky'))return;
 const world=document.getElementById('world')||document.body;
 const canvas=document.createElement('canvas');
 canvas.id='wish-sky';
 canvas.setAttribute('aria-hidden','true');
 world.insertBefore(canvas,world.firstChild);
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 // 极光在低分辨率离屏层绘制后放大，天然柔焦且避免逐帧全屏 blur。
 const AURORA_SCALE=.34;
 const auroraCanvas=document.createElement('canvas');
 const actx=auroraCanvas.getContext('2d');

 const reduced=typeof window.matchMedia==='function'
  &&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const motion=reduced?.38:1;
 let vw=0,vh=0;
 function resize(){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  vw=world.clientWidth||window.innerWidth||0;
  vh=world.clientHeight||window.innerHeight||0;
  if(!vw||!vh)return;
  canvas.width=Math.round(vw*dpr);
  canvas.height=Math.round(vh*dpr);
  canvas.style.width=vw+'px';
  canvas.style.height=vh+'px';
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(actx){
   auroraCanvas.width=Math.max(2,Math.round(vw*AURORA_SCALE));
   auroraCanvas.height=Math.max(2,Math.round(vh*AURORA_SCALE));
  }
 }
 resize();
 window.addEventListener('resize',resize,{passive:true});

 const sprites=[makeStarSprite(0),makeStarSprite(1),makeStarSprite(2)];
 const img=new Image();
 let baseCanvas=null,particles=[];
 img.onload=()=>{
  try{
   const narrow=Math.min(vw,vh)<700;
   const extracted=extractStars(img,narrow?1800:4200);
   baseCanvas=extracted.canvas;
   const bright=(extracted.stars||[]).slice(0,narrow?1900:3600).map(s=>{
    const depth=.45+s.peak*.55;
    return {
     u:s.u,v:s.v,depth,tint:s.tint,
     phase:Math.random()*TAU,
     speed:(.55+Math.random()*1.75)*motion,
     amp:(.7+Math.random()*1.9)*depth*motion,
     size:4.2+s.peak*s.peak*12.5+s.radius*2.1,
     alpha:.42+.58*s.peak
    };
   });
   const dust=(extracted.dust||[]).map(s=>({
    u:s.u,v:s.v,depth:.25+Math.random()*.45,tint:s.tint,
    phase:Math.random()*TAU,
    speed:(.8+Math.random()*2.4)*motion,
    amp:(.35+Math.random()*1.0)*motion,
    size:2.0+s.peak*4.8,
    alpha:.14+.50*s.peak
   }));
   particles=bright.concat(dust);
  }catch(e){
   // 像素分析受限时退回原图，仍保留缓慢漂移与流星。
   baseCanvas=img;particles=[];
  }
 };
 img.src=wishSkyImage;

 // 原图中月亮与亮星集中在左侧，竖屏裁切时把焦距保留在这一带。
 const FX=.16,FY=.24,AX=.34,AY=.40;
 function fitPhoto(t){
  const iw=baseCanvas?.width||img.naturalWidth||1264;
  const ih=baseCanvas?.height||img.naturalHeight||650;
  const cover=Math.max(vw/iw,vh/ih);
  // 额外放大取景，把原照片底部林线/地平线裁到屏外，让星空占满画面。
  const bottomCrop=vw>=vh?1.20:1.12;
  // 整张星空持续缓慢呼吸推拉，而不是完全静止。
  const kb=(1.075+.035*(.5-.5*Math.cos(t*.052)))*bottomCrop;
  const dw=iw*cover*kb,dh=ih*cover*kb;
  const driftX=Math.sin(t*.020)*.014*dw;
  const driftY=Math.cos(t*.015)*.010*dh;
  let dx=AX*vw-FX*dw+driftX;
  let dy=AY*vh-FY*dh+driftY;
  dx=Math.min(0,Math.max(vw-dw,dx));
  dy=Math.min(0,Math.max(vh-dh,dy));
  return {dx,dy,dw,dh,scale:dh/ih};
 }

 function drawBackground(fit){
  if(!baseCanvas){
   const bg=ctx.createLinearGradient(0,0,0,vh);
   bg.addColorStop(0,'#0a1024');bg.addColorStop(1,'#101a30');
   ctx.fillStyle=bg;ctx.fillRect(0,0,vw,vh);
   return;
  }
  ctx.drawImage(baseCanvas,fit.dx,fit.dy,fit.dw,fit.dh);
 }

 function drawStarParticles(fit,t){
  if(!particles.length)return;
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<particles.length;i++){
   const p=particles[i];
   const wave=.5+.5*Math.sin(t*p.speed*1.28+p.phase);
   const sparkle=Math.pow(wave,p.dust?1.65:2.05);
   const ox=Math.sin(t*(.09+.07*p.depth)+p.phase)*p.amp*fit.scale;
   const oy=Math.cos(t*(.075+.05*p.depth)+p.phase*1.31)*p.amp*.82*fit.scale;
   const x=fit.dx+p.u*fit.dw+ox;
   const y=fit.dy+p.v*fit.dh+oy;
   if(x<-60||x>vw+60||y<-60||y>vh+60)continue;
   const size=clamp(p.size*fit.scale*(p.dust?(.72+.42*sparkle):(.76+.48*sparkle)),3,52);
   ctx.globalAlpha=clamp(p.alpha*(.16+.84*sparkle),0,1);
   ctx.drawImage(sprites[p.tint],x-size/2,y-size/2,size,size);
  }
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
 }

 function drawAurora(t){
  if(!actx)return;
  // 多层粉色极光绸带：大厚度、较高柔光，上下边缘都是缓慢流动的波浪。
  const ribbons=[
   {y:.04,amp:.060,thick:.36,freq:.0026,speed:.070,phase:.4,alpha:.225,hue:'255,128,214',mid:'255,92,198'},
   {y:.18,amp:.078,thick:.40,freq:.0021,speed:.052,phase:2.1,alpha:.205,hue:'255,142,220',mid:'236,96,214'},
   {y:.34,amp:.058,thick:.34,freq:.0030,speed:.064,phase:4.4,alpha:.170,hue:'255,116,206',mid:'214,92,246'},
   {y:.48,amp:.040,thick:.26,freq:.0036,speed:.082,phase:5.7,alpha:.115,hue:'255,132,216',mid:'178,96,238'}
  ];
  actx.setTransform(1,0,0,1,0,0);
  actx.clearRect(0,0,auroraCanvas.width,auroraCanvas.height);
  actx.setTransform(AURORA_SCALE,0,0,AURORA_SCALE,0,0);
  actx.globalCompositeOperation='source-over';
  for(const r of ribbons){
   const baseY=vh*r.y,amp=vh*r.amp,thick=vh*r.thick;
   const wave=(x,phaseOffset,freqScale=1)=>{
    const f=r.freq*freqScale;
    return Math.sin(x*f+t*r.speed+r.phase+phaseOffset)*amp
      +Math.sin(x*f*2.37-t*r.speed*1.35+r.phase*1.7+phaseOffset)*amp*.34;
   };
   actx.beginPath();
   const step=30;
   for(let x=-step;x<=vw+step;x+=step){
    const y=baseY+wave(x,0);
    if(x===-step)actx.moveTo(x,y);else actx.lineTo(x,y);
   }
   for(let x=vw+step;x>=-step;x-=step){
    const y=baseY+thick+wave(x,1.9,.86)*.82;
    actx.lineTo(x,y);
   }
   actx.closePath();
   const grad=actx.createLinearGradient(0,baseY-amp*1.8,0,baseY+thick+amp*1.8);
   grad.addColorStop(0,`rgba(${r.hue},0)`);
   grad.addColorStop(.26,`rgba(${r.hue},${r.alpha*.70})`);
   grad.addColorStop(.50,`rgba(${r.hue},${r.alpha})`);
   grad.addColorStop(.72,`rgba(${r.mid},${r.alpha*.62})`);
   grad.addColorStop(1,`rgba(${r.mid},0)`);
   actx.fillStyle=grad;
   actx.fill();
  }
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(auroraCanvas,0,0,vw,vh);
  ctx.restore();
 }

 // 固定循环的密集流星群：小尺寸、渐变尾迹，部分只有光点。
 const METEOR_POP=60;
 const meteorTints=['255,255,255','202,224,255','255,214,239','214,205,255'];
 const meteors=[];
 function resetMeteor(m,aged=false,anywhere=false){
  const angle=(18+Math.random()*20)*Math.PI/180;
  const speed=(reduced?95:125)+Math.random()*145;
  const scale=Math.min(vw,vh)||800;
  const fromLeft=Math.random()<.30;
  m.tint=meteorTints[(Math.random()*meteorTints.length)|0];
  m.trail=Math.random()>.30;
  m.x=anywhere?Math.random()*vw:(fromLeft?-80:vw*(-.06+Math.random()*1.12));
  m.y=anywhere?Math.random()*vh*.92:(fromLeft?vh*(-.03+Math.random()*.72):-70-Math.random()*70);
  m.vx=Math.cos(angle)*speed;
  m.vy=Math.sin(angle)*speed;
  m.len=scale*(.034+Math.random()*.078);
  m.width=.45+Math.random()*.78;
  m.glow=m.width*(3.2+Math.random()*2.4);
  m.life=5.4+Math.random()*3.4;
  m.age=0;
  if(aged){
   m.age=Math.random()*m.life*.72;
   m.x+=m.vx*m.age;
   m.y+=m.vy*m.age;
  }
  return m;
 }
 for(let i=0;i<METEOR_POP;i++)meteors.push(resetMeteor({},true,true));
 function drawMeteors(dt){
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<meteors.length;i++){
   const m=meteors[i];
   m.age+=dt;
   m.x+=m.vx*dt;m.y+=m.vy*dt;
   const p=m.age/m.life;
   if(p>=1||m.y>vh+110||m.x>vw+180||m.x<-220){resetMeteor(m);continue;}
   const fadeIn=Math.min(1,m.age/.55);
   const fadeOut=Math.min(1,(1-p)/.30);
   const a=Math.max(0,Math.min(fadeIn,fadeOut))*.90;
   if(a<=.01)continue;
   if(m.trail){
    const sp=Math.hypot(m.vx,m.vy)||1;
    const ux=m.vx/sp,uy=m.vy/sp;
    const tx=m.x-ux*m.len,ty=m.y-uy*m.len;
    const grad=ctx.createLinearGradient(m.x,m.y,tx,ty);
    grad.addColorStop(0,`rgba(${m.tint},${0.92*a})`);
    grad.addColorStop(.20,`rgba(${m.tint},${0.52*a})`);
    grad.addColorStop(.58,`rgba(${m.tint},${0.16*a})`);
    grad.addColorStop(1,`rgba(${m.tint},0)`);
    ctx.strokeStyle=grad;
    ctx.lineWidth=m.width;
    ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(m.x,m.y);ctx.stroke();
   }
   const halo=ctx.createRadialGradient(m.x,m.y,0,m.x,m.y,m.glow*3.2);
   halo.addColorStop(0,`rgba(${m.tint},${0.50*a})`);
   halo.addColorStop(.35,`rgba(${m.tint},${0.16*a})`);
   halo.addColorStop(1,`rgba(${m.tint},0)`);
   ctx.fillStyle=halo;
   ctx.beginPath();ctx.arc(m.x,m.y,m.glow*3.2,0,TAU);ctx.fill();
   ctx.fillStyle=`rgba(255,255,255,${0.95*a})`;
   ctx.beginPath();ctx.arc(m.x,m.y,m.width*1.05,0,TAU);ctx.fill();
  }
  ctx.globalCompositeOperation='source-over';
 }

 let last=performance.now();
 function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));
  last=now;
  if(!vw||!vh)resize();
  const t=now*.001;
  const fit=fitPhoto(t);
  drawBackground(fit);
  drawStarParticles(fit,t);
  drawMeteors(dt);
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
