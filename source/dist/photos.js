const cards=[
 ['树下的第一盏灯','愿这盏树灯，','照着我们在来年再见。'],
 ['晚灯还亮着','愿你读到喜欢的故事时，','天色还早，茶还热。'],
 ['雪落在屋檐上','愿你的窗外有雪，','门一开就是暖意。'],
 ['一路灯光','愿冬天再长，','回家的路也一路有灯。'],
 ['烤箱里的香气','愿今年的好消息，','像刚出炉的姜饼一样多。'],
 ['冰面上的一圈','愿你偶尔忘了赶路，','只顾着笑。'],
 ['窗外下起雪','愿每场突如其来的落雪，','都有人陪你看。'],
 ['街角的花环','愿某个寻常的街角，','恰好遇见想念的人。'],
 ['树上的星星','愿你亲手挂起的那颗星，','照亮下一个心愿。'],
 ['留一块给你','愿所有甜的东西，','都有人记得给你留一块。'],
 ['最后一页','愿合上今年这一页时，','你对自己说一声做得好。'],
 ['湖边等月亮','愿有人陪你把话说完，','也陪你等月亮升起来。'],
 ['炉火的颜色','愿你在最冷的一天，','仍能找到让自己暖和的事。'],
 ['雪后的脚印','愿你的脚印里','多一些喜欢的方向。'],
 ['湖上的一轮月','愿被月光铺满的夜晚，','给你一个踏实的好梦。'],
 ['山脊的第一道光','愿天亮时，','你有一件小事值得期待。'],
 ['桥边的灯','愿你走过的桥，','通向想见的人和想去的地方。'],
 ['邮局的红门','愿你寄出的每一份惦念，','都收到温柔回音。'],
 ['雪松小径','愿你走得从容，','听得见脚下松软的雪。'],
 ['村庄的暖窗','愿远远望见的那扇暖窗，','永远有你的位置。']
];
export const memories=cards.map(([title,...lines])=>({title,caption:lines.join(''),lines}));
const blessings=[
 ...memories.map(memory=>memory.caption),
 '愿冬天替你把这一刻留得久一些。',
 '愿新的一年，有足够多的日子值得拍照。',
 '愿你想到今天时，还能想起当时的笑声。',
 '愿这张照片里的人，在来年也能站在一起。'
];
export function photoBlessing(title,index=0){
 const match=memories.find(memory=>memory.title===title);
 const slot=Number.isFinite(index)?Math.trunc(index):0;
 return match?.caption??blessings[(slot%blessings.length+blessings.length)%blessings.length];
}

const W=480,H=336,RESOLUTION=2,cache=[];
const CJK='"Kaiti SC",KaiTi,STKaiti,"Songti SC","Noto Serif CJK SC","Noto Serif SC",SimSun,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC","WenQuanYi Zen Hei",serif';
const palettes=[
 {light:'#fffdf4',shade:'#f0e3d0',ink:'#70263b',accent:'#a66e37',line:'#a7634f52',sprig:'#627865',berry:'#b44754',grain:'#ac79691c'},
 {light:'#ca455b',shade:'#94243d',ink:'#fff8e8',accent:'#ffdb9c',line:'#ffdfa56b',sprig:'#f9dfb3',berry:'#fff5d8',grain:'#ffedce25'},
 {light:'#fff0bf',shade:'#ebc469',ink:'#622d2b',accent:'#9d592b',line:'#b96b3954',sprig:'#947140',berry:'#ac4950',grain:'#ad603823'}
];
const paletteSequence=[0,1,0,2,2,0,1,2,1,0,2,0,1,0,0,2,2,1,0,2];
function seeded(s){return ()=>{s=Math.imul(1664525,s)+1013904223|0;return (s>>>0)/4294967296;}}
function rule(c,x,y,xx,yy){
 c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
}
function sealStar(c,x,y,size){
 c.beginPath();
 c.moveTo(x,y-size);c.quadraticCurveTo(x+size*.15,y-size*.15,x+size,y);
 c.quadraticCurveTo(x+size*.15,y+size*.15,x,y+size);
 c.quadraticCurveTo(x-size*.15,y+size*.15,x-size,y);
 c.quadraticCurveTo(x-size*.15,y-size*.15,x,y-size);c.fill();
}
function dot(c,x,y,r){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function evergreen(c,x,y,angle,palette){
 c.save();c.translate(x,y);c.rotate(angle);
 c.strokeStyle=palette.sprig;c.lineWidth=.95;c.lineCap='round';
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(17,3,48,28);c.stroke();
 for(let i=0;i<15;i++){
  const z=i/14,bx=z*48,by=z*z*28,reach=6+Math.sin(z*Math.PI)*8;
  rule(c,bx,by,bx+1+reach*.27,by-reach);
  rule(c,bx,by,bx-1-reach*.35,by+reach*.78);
 }
 c.fillStyle=palette.berry;
 dot(c,19,9,2.45);dot(c,24,10,2.05);dot(c,21,14,1.88);
 c.restore();
}
function drawCard(c,memory,palette,index){
 const background=c.createLinearGradient(0,12,W,H);
 background.addColorStop(0,palette.light);background.addColorStop(1,palette.shade);
 c.fillStyle=background;c.fillRect(0,0,W,H);
 const r=seeded(index*137+93);
 c.fillStyle=palette.grain;
 for(let i=0;i<250;i++)dot(c,r()*W,r()*H,.2+.56*r());

 c.strokeStyle=palette.line;c.lineWidth=.7;c.strokeRect(13,13,W-26,H-26);
 evergreen(c,22,27,-.44,palette);
 evergreen(c,W-22,H-25,Math.PI-.44,palette);

 c.fillStyle=palette.accent;
 sealStar(c,W/2,44,8.2);
 dot(c,W/2-15,44,1.05);dot(c,W/2+15,44,1.05);
 c.textAlign='center';c.textBaseline='middle';
 c.font='17px '+CJK;c.fillText(memory.title,W/2,80);
 c.strokeStyle=palette.line;c.lineWidth=.8;
 rule(c,W/2-32,104,W/2+32,104);

 const maxWidth=392;
 let fontSize=44;
 c.font='600 '+fontSize+'px '+CJK;
 const widest=Math.max(...memory.lines.map(line=>c.measureText(line).width));
 if(widest>maxWidth){
  fontSize=Math.floor(fontSize*maxWidth/widest);
  c.font='600 '+fontSize+'px '+CJK;
 }
 const baseline=177,gap=fontSize*1.32;
 c.fillStyle=palette.ink;
 memory.lines.forEach((line,i)=>c.fillText(line,W/2,baseline+(i-(memory.lines.length-1)/2)*gap));

 c.strokeStyle=palette.line;rule(c,W/2-29,265,W/2-10,265);rule(c,W/2+10,265,W/2+29,265);
 c.fillStyle=palette.accent;sealStar(c,W/2,265,4);
}
export function getPicture(index){
 const value=Number(index),numeric=Number.isFinite(value)?Math.trunc(value):0;
 const k=(numeric%memories.length+memories.length)%memories.length;
 if(cache[k])return cache[k];
 const canvas=document.createElement('canvas');
 canvas.width=W*RESOLUTION;canvas.height=H*RESOLUTION;
 const c=canvas.getContext('2d');c.scale(RESOLUTION,RESOLUTION);
 drawCard(c,memories[k],palettes[paletteSequence[k]],k);
 return (cache[k]=canvas);
}

// Only the printed image is mapped to the curved sheet; its original aspect
// ratio is preserved in both states. There is no border or backing rectangle.
const LIMIT=24;
const SCENE_PHOTO_EDGE=960;
const CLOSE_PHOTO_EDGE=1600;
const PHOTO_CAPTION_LIMIT=64;
const EASE=(v)=>{const t=Math.min(1,Math.max(0,v));return t*t*(3-2*t);};
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function sheet(THREE){
  const geom=new THREE.PlaneGeometry(1,1,8,8), pos=geom.attributes.position;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,.069*x*x+.023*y*y+.055*x*y);}
  geom.computeVertexNormals();return geom;
}
const HANG=[
  [-.24,3.92,.78,-.16],[.46,3.16,1.02,.21],[-.84,2.61,1.16,-.13],
  [.14,2.16,1.36,.07],[.93,1.53,1.04,.18],[-.42,1.21,1.67,-.08],
  [-.55,3.45,-.70,-.12],[.19,3.87,-.79,.19]
];
// Each print has its own two bobbing frequencies and one surface-depth
// perturbation. Turntable movement stays shared, so the swarm cannot bunch
// into a single knot by independent rotations accumulating indefinitely.
function coordinates(i,count){
  const r=seeded(8137+3719*i);
  const s=r(),rad=r(),v=r(),p=r()*Math.PI*2,q=r()*Math.PI*2,tilt=.28*(r()-.5);
  const k=i/Math.max(1,count-1),h=count===1?.44:.11+.78*k+(v-.5)*.092;
  const az=(i*(count<=6?Math.PI*2/count:2.39996323)+.49+(s-.5)*.22)% (Math.PI*2);
  // The mounted layout has five stratified staggered rings. 20 gives 5/5/4/3/3
  // prints bottom to top; the shorter upper tiers have fewer intersections.
  const slots=[5,5,4,3,3], rings=[0,0,0,0,0];
  for(let n=0;n<count;n++){
    let best=0;
    for(let j=1;j<5;j++)if((rings[j]+.5)/slots[j]<(rings[best]+.5)/slots[best])best=j;
    rings[best]++;
  }
  let tier=0, slot=i;
  while(tier<4&&slot>=rings[tier])slot-=rings[tier++];
  const yaw=.34+tier*.91+slot*Math.PI*2/Math.max(1,rings[tier])+(s-.5)*.11;
  const mountedY=.98+tier*.83+.11*Math.sin(yaw*1.22+tier)+.05*(v-.5);
  const mountedR=.52+1.67*Math.pow(Math.max(0,1-(mountedY-.45)/5.25),.84)+.055*Math.cos(3*yaw);
  const mount=count===8?HANG[i]:[mountedR*Math.sin(yaw),mountedY,mountedR*Math.cos(yaw),tilt];
  // The local canopy radius falls as y rises. Match its slope rather than
  // billboard the mounted prints; top edge sits inward, face catches skylight.
  const slope=1.67*.84/5.25*Math.pow(Math.max(.12,1-(mount[1]-.45)/5.25),-.16);
  const mountLean=-Math.atan(slope)*(.86+.18*rad);
  return {az,h,rad,p,q,tilt,mount,mountLean};
}

export function makePhotos(THREE,scene,{hasInitialPhotos=false,unadjustedPhotoSources=[]}={}){
  const unadjustedSources=new Set(unadjustedPhotoSources);
  const root=new THREE.Group();scene.add(root);
  const objects=[], faces=[], items=[];
  const artworks=new Map();
  let uploadSerial=0,loadQueue=Promise.resolve();
  const surface=sheet(THREE);
  const captionSurface=new THREE.PlaneGeometry(1,1);
  const eyeRing=new THREE.TorusGeometry(.024,.0052,6,14);
  const ropeGeometry=new THREE.CylinderGeometry(.009,.009,1,6);
  const eyeMetal=new THREE.MeshBasicMaterial({color:0xbd9266,toneMapped:false});
  const ropeMaterial=new THREE.MeshBasicMaterial({toneMapped:false});
  const flax=new THREE.Color(0xba9a70), wick=new THREE.Color(0x816445);
  const ropeMatrix=new THREE.Matrix4(),ropePose=new THREE.Quaternion(),ropePosition=new THREE.Vector3(),ropeScale=new THREE.Vector3();
  const ropeUp=new THREE.Vector3(0,1,0), ropeDelta=new THREE.Vector3(), branchEnd=new THREE.Vector3(),
    leadEnd=new THREE.Vector3(), twistPoint=new THREE.Vector3(), inverseMount=new THREE.Quaternion();
  const toUVX=.44;
  const fitMount=new THREE.Quaternion(),fitPoint=new THREE.Vector3(),fitEuler=new THREE.Euler(0,0,0,'YXZ');
  const stockTint={mounted:new THREE.Color(0xfafafa),free:new THREE.Color(0xe5e5e5)};
  const uploadTint={mounted:new THREE.Color(0xffffff),free:new THREE.Color(0xf1f1f1)};
  const viewPos=new THREE.Vector3(), projected=new THREE.Vector3(), closePos=new THREE.Vector3(), viewPoint=new THREE.Vector3();
  const closePose=new THREE.Quaternion(), scenePose=new THREE.Quaternion(), turn=new THREE.Quaternion();
  const bank=new THREE.Euler(0,0,0,'YXZ'),pickInverse=new THREE.Matrix4(),pickRay=new THREE.Ray();
  const windEuler=new THREE.Euler(0,0,0,'YXZ'),calmPose=new THREE.Quaternion(),windPose=new THREE.Quaternion();
  const calmAnchor=new THREE.Vector3(),windAnchor=new THREE.Vector3();
  let featuredFace=null,plan=null;
  let detail=null,detailEntry=null;
  let spinTime=null,liftTilt=0,liftRate=0,lagTilt=0,lagRate=0;
  const TAU=2*Math.PI,mod=(x)=>((x%TAU)+TAU)%TAU;
  const bound=(x,a,b)=>Math.max(a,Math.min(b,x));
  function removeCaptionStrip(entry){
    const strip=entry.captionStrip;
    if(!strip)return;
    entry.face.remove(strip);
    strip.material.map.dispose();
    strip.material.dispose();
    entry.captionStrip=null;
  }
  function updateCaptionStrip(entry,caption){
    if(caption===entry.printedCaption)return;
    removeCaptionStrip(entry);
    entry.printedCaption=caption;
    if(!caption)return;
    const stripWidth=.92,width=768;
    const maxHeight=Math.max(1,Math.min(width,Math.floor(width*.46*entry.h/(stripWidth*entry.w))));
    const canvas=document.createElement('canvas');canvas.width=width;
    const ctx=canvas.getContext('2d',{alpha:false});
    const value=caption.replace(/\s+/gu,' ');
    const typeface='px "Noto Serif SC","Songti SC","Microsoft YaHei","PingFang SC",serif';
    let fontSize=Math.min(64,Math.max(12,Math.floor(maxHeight*.60)));
    let lines,lineHeight,padding,height;
    for(;;){
      ctx.font='600 '+fontSize+typeface;
      lines=[];
      let line='';
      for(const character of value){
        if(line&&ctx.measureText(line+character).width>width*.88){
          lines.push(line.trimEnd());line='';
        }
        line+=character;
      }
      if(line.trim())lines.push(line.trim());
      lineHeight=Math.round(fontSize*1.25);
      padding=Math.round(fontSize*.25+3);
      height=lines.length*lineHeight+2*padding;
      if(height<=maxHeight||fontSize<=12)break;
      fontSize=Math.max(12,fontSize-4);
    }
    canvas.height=Math.min(height,maxHeight);
    ctx.fillStyle='#f7efdf';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.scale(1,canvas.height/height);
    ctx.fillStyle='#c69870';ctx.fillRect(0,0,width,2);
    ctx.font='600 '+fontSize+typeface;
    ctx.fillStyle='#563b32';ctx.textAlign='center';ctx.textBaseline='middle';
    lines.forEach((line,i)=>ctx.fillText(line,width/2,padding+(i+.5)*lineHeight));
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
    const material=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,toneMapped:false});
    const strip=new THREE.Mesh(captionSurface,material);
    strip.name='Photo blessing strip';
    const heightOnFace=canvas.height/width*stripWidth*entry.w/entry.h;
    strip.scale.set(stripWidth,heightOnFace,1);
    // Use the photo's local coordinates and sit just beyond its curved front.
    strip.position.set(0,-.48+heightOnFace*.5,.041);
    entry.face.add(strip);
    entry.captionStrip=strip;
  }
  function artworkTexture(image){
    const texture=new THREE.Texture(image);
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;texture.needsUpdate=true;
    return texture;
  }
  function create(m,index,asset=null,src=''){
    const g=new THREE.Group();root.add(g);
    const art=asset?.image||getPicture(index);
    const {width,height}=asset||art,max=Math.max(width,height);
    let tex=asset?.texture;
    if(!tex){
      tex=artworkTexture(art);
      if(asset)asset.texture=tex;
    }
    // Uploaded prints use neutral tints at or below white. This keeps their
    // original color and leaves room for existing highlights.
    const tint=src&&!unadjustedSources.has(src)?uploadTint:stockTint;
    const material=new THREE.MeshBasicMaterial({
      color:tint.free,map:tex,side:THREE.DoubleSide,toneMapped:false,blending:THREE.NormalBlending
    });
    const {title,caption}=m;
    let previewUrl;
    // Only the album needs a JPEG. The scene uses the full-resolution canvas directly.
    const item=src?{title,caption,url:src}:{
      title,caption,
      get url(){return previewUrl??=art.toDataURL('image/jpeg',.89);}
    };
    const face=new THREE.Mesh(surface,material);face.userData.photo=index;
    face.scale.set(width/max,height/max,1);
    g.add(face);
    const hitch=new THREE.Group();hitch.name='Threaded photo eyelet';g.add(hitch);
    const w=width/max,h=height/max,hardware=bound(Math.min(w,h)/.32,.025,1);
    const yEye=1-.038*hardware/h,x=(toUVX-.5)*w,y=(yEye-.5)*h;
    const z=.069*(toUVX-.5)**2+.023*(yEye-.5)**2+.055*(toUVX-.5)*(yEye-.5);
    hitch.position.set(x,y,z);
    const eyeState={value:0},eyeSize={value:new THREE.Vector4(w,h,yEye,.021*hardware)};
    // A true hole through the double-sided print, not an opaque pin on top.
    // Dispersed prints always render the complete texture without the hole.
    material.onBeforeCompile=shader=>{
      shader.uniforms.mountedEye=eyeState;shader.uniforms.eyeSize=eyeSize;
      shader.fragmentShader='uniform float mountedEye; uniform vec4 eyeSize;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\nif(mountedEye>.5 && length((vMapUv-vec2(.44,eyeSize.z))*eyeSize.xy)<eyeSize.w) discard;');
    };
    material.customProgramCacheKey=()=>'mounted-photo-threaded-eyelet';
    const eye=new THREE.Mesh(eyeRing,eyeMetal);
    eye.scale.set(hardware,hardware,1.42);hitch.add(eye);
    // Keep the legacy mechanical pivot separate from the rendered tie. That
    // leaves the approved breeze and hand-driven impulse exactly intact.
    const pivotMarker=new THREE.Object3D();
    pivotMarker.position.set(0,.057+.5*h-y,-.005-z);
    pivotMarker.rotation.x=-.29;hitch.add(pivotMarker);
    const mountAnchor=new THREE.Vector3(0,.064,0).applyQuaternion(pivotMarker.quaternion)
      .add(new THREE.Vector3(-.06*w,.5*h+.057,-.005));
    const rope=new THREE.InstancedMesh(ropeGeometry,ropeMaterial,5);
    rope.name='Tied cord with threaded loop';
    rope.frustumCulled=false;rope.userData.width=hardware;
    for(let i=0;i<5;i++)rope.setColorAt(i,i<3?flax:wick);
    rope.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    hitch.add(rope);
    const eyeDepth=.011;
    const front=new THREE.Vector3(.001*hardware,.004*hardware,eyeDepth);
    const back=new THREE.Vector3(-.006*hardware,-.010*hardware,-eyeDepth);
    const bridge=new THREE.Vector3(.015,.041,.013);
    return {g,material,hitch,mountAnchor,eyeState,rope,front,back,bridge,face,item,asset,src,tint,
      w,h,point:null,bough:null,mountNudge:new THREE.Vector3()};
  }
  function attach(entry,i,total){
    entry.bough=null;entry.mountNudge.set(0,0,0);delete entry.g.userData.branchTie;
    const point=entry.point=coordinates(i,total);
    const branches=scene.userData.photoBoughs;
    if(!branches?.length)return;
    const [x,y,z]=point.mount,r=Math.hypot(x,z), a=Math.atan2(x,z);
    const length=(total>16?.41:.53)+.11*(point.rad-.5);
    // Search above the actual print eye. Prefer a real, nearby end of a
    // branch in the same radial sector, with space below it for the print.
    const eyeY=y+(.5*entry.h+.020)*length;
    const eyeR=r-((.5*entry.h)*Math.sin(-point.mountLean))*length;
    let best=Infinity,anchor;
    for(const p of branches){
      const angle=angleDiff(Math.atan2(p.x,p.z),a), side=Math.abs(Math.sin(angle))*Math.hypot(p.x,p.z);
      const rise=p.y-eyeY,pr=Math.hypot(p.x,p.z);
      if(Math.abs(angle)>.53||rise<-.062||rise>.36||pr>eyeR+.02)continue;
      const score=2.8*side**2+2.3*(rise-.145)**2+1.25*(pr-(eyeR-.10))**2;
      if(score<best){best=score;anchor=p;}
    }
    if(!anchor)for(const p of branches){
      const rise=p.y-eyeY,pr=Math.hypot(p.x,p.z),angle=Math.abs(angleDiff(Math.atan2(p.x,p.z),a));
      if(rise<-.075||rise>.51||angle>.64)continue;
      const score=5*angle*angle+2.2*(rise-.13)**2+(pr-(eyeR-.17))**2;
      if(score<best){best=score;anchor=p;}
    }
    if(anchor){
      entry.bough=anchor;
      // Move closer only where the supporting limb leaves a radial margin.
      // The outward portrait inclination and the original orbit stay intact.
      const pr=Math.hypot(anchor.x,anchor.z);
      const rightX=Math.cos(a),rightZ=-Math.sin(a);
      const shiftSide=bound((anchor.x-x)*rightX+(anchor.z-z)*rightZ,-.13,.13);
      const shiftY=bound(anchor.y-eyeY-.104,-.066,.116);
      const desired=bound(eyeR-pr-.075,.078,r>1.35?.34:.29);
      const canopy=scene.userData.photoCanopy;
      let room=.105;
      if(canopy?.length===4096){
        room=Infinity;
        // A coarse maximum envelope from the actual fir mesh, checked over
        // the paper's face and the inward extreme of its passive breeze.
        const angle=2*Math.PI;
        fitEuler.set(point.mountLean+.092,a+.08*Math.sin(point.p),point.mount[3],'YXZ');
        fitMount.setFromEuler(fitEuler);
        for(const u of [-.49,-.24,0,.24,.49])for(const v of [-.49,-.24,0,.24,.49]){
          fitPoint.set(u*entry.w,v*entry.h,.069*u*u+.023*v*v+.055*u*v)
            .multiplyScalar(length).applyQuaternion(fitMount);
          fitPoint.x+=x+shiftSide*rightX;fitPoint.y+=y+shiftY;fitPoint.z+=z+shiftSide*rightZ;
          const theta=Math.floor(mod(Math.atan2(fitPoint.x,fitPoint.z))/angle*64);
          const level=Math.floor(fitPoint.y/5.8*64);
          let cover=0;
          for(let h=-1;h<=1;h++)for(let k=-1;k<=1;k++){
            if(level+h<0||level+h>=64)continue;
            cover=Math.max(cover,canopy[(level+h)*64+(theta+k+64)%64]);
          }
          room=Math.min(room,Math.hypot(fitPoint.x,fitPoint.z)-cover);
        }
      }
      const sideFactor=room>.047?1:.24;
      const inward=Math.min(desired,Math.max(0,room-.049));
      entry.mountNudge.set(shiftSide*rightX*sideFactor-inward*x/r,shiftY*sideFactor,shiftSide*rightZ*sideFactor-inward*z/r);
      entry.g.userData.branchTie=anchor;
    }
  }
  const ropeSegment=(rope,i,a,b)=>{
    ropeDelta.copy(b).sub(a);
    const len=Math.max(.001,ropeDelta.length()),w=rope.userData.width;
    ropePosition.copy(a).lerp(b,.5);
    ropePose.setFromUnitVectors(ropeUp,ropeDelta.divideScalar(len));
    ropeScale.set(w,len,w);
    rope.setMatrixAt(i,ropeMatrix.compose(ropePosition,ropePose,ropeScale));
  };
  function setObjects(next){
    if(next.length===objects.length&&next.every((entry,i)=>entry===objects[i]))return;
    featuredFace=null;plan=null;
    prepareDetail(null);
    const retained=new Set(next);
    for(const entry of objects){
      if(retained.has(entry))continue;
      removeCaptionStrip(entry);
      root.remove(entry.g);entry.rope.dispose();entry.material.dispose();
      if(!entry.src)entry.material.map.dispose();
    }
    const previousCount=objects.length;
    if(next.some((entry,i)=>root.children[i]!==entry.g)){
      for(const entry of next)root.add(entry.g);
    }
    for(const [i,entry] of next.entries()){
      if(previousCount!==next.length||entry!==objects[i])attach(entry,i,next.length);
      entry.face.userData.photo=i;
    }
    objects.splice(0,objects.length,...next);
    faces.splice(0,faces.length,...next.map(entry=>entry.face));
    items.splice(0,items.length,...next.map(entry=>entry.item));
  }
  function loadDefaults(){
    if(!objects.length||objects[0].src)setObjects(memories.slice(0,20).map((m,i)=>create(m,i)));
  }
  async function loadArtwork(src,edge=SCENE_PHOTO_EDGE){
    try{
      const img=new Image();img.src=src;await img.decode();
      const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height;
      if(!width||!height)return null;
      const scale=edge/Math.max(width,height);
      if(scale>=1)return {image:img,width,height};
      const thumbnail=document.createElement('canvas');
      thumbnail.width=Math.max(1,Math.round(width*scale));thumbnail.height=Math.max(1,Math.round(height*scale));
      const c=thumbnail.getContext('2d');c.imageSmoothingQuality='high';
      c.drawImage(img,0,0,thumbnail.width,thumbnail.height);
      return {image:thumbnail,width,height};
    }catch{return null;}
  }
  function showDetail(entry){
    if(detailEntry===entry)return;
    if(detailEntry)detailEntry.material.map=detailEntry.asset.texture;
    if(entry)entry.material.map=detail.texture;
    detailEntry=entry;
  }
  function prepareDetail(entry){
    const asset=entry?.asset;
    const candidate=asset&&Math.max(asset.width,asset.height)>SCENE_PHOTO_EDGE?asset:null;
    if((detail?.asset??null)===candidate)return;
    showDetail(null);
    detail?.texture?.dispose();
    detail=null;
    if(!candidate)return;
    // Prepare one likely close-up ahead of time. Keep the regular map in use
    // until the shot starts, and ignore decodes from an abandoned photo set.
    const requested={asset:candidate,texture:null};
    detail=requested;
    void loadArtwork(entry.src,CLOSE_PHOTO_EDGE).then(artwork=>{
      if(detail===requested&&artwork)requested.texture=artworkTexture(artwork.image);
    });
  }
  function releaseArtworks(keep){
    for(const [src,artwork] of artworks){
      if(keep.has(src))continue;
      artwork?.texture?.dispose();artworks.delete(src);
    }
  }
  async function updatePhotos(list,serial){
    if(serial!==uploadSerial)return 0;
    const needed=new Set(list.map(photo=>photo.src));
    releaseArtworks(new Set([...needed,...objects.map(entry=>entry.src)]));
    const missing=[...needed].filter(src=>!artworks.has(src));
    const batchSize=3;
    for(let i=0;i<missing.length;i+=batchSize){
      await Promise.all(missing.slice(i,i+batchSize).map(async src=>artworks.set(src,await loadArtwork(src))));
      if(serial!==uploadSerial)return 0;
    }
    const incoming=[];
    for(const {src,name,caption} of list){
      const asset=artworks.get(src);
      if(!asset)continue;
      const title=name||'照片';
      const text=typeof caption==='string'?Array.from(caption.trim()).slice(0,PHOTO_CAPTION_LIMIT).join(''):'';
      incoming.push({src,asset,title,text});
    }
    const unused=new Set(objects),matches=[];
    function reserveMatches(compare){
      incoming.forEach((photo,index)=>{
        if(matches[index])return;
        const entry=objects.find(p=>unused.has(p)&&p.src===photo.src&&compare(p,photo));
        if(!entry)return;
        matches[index]=entry;
        unused.delete(entry);
      });
    }
    // Reserve unchanged duplicates before assigning renamed photos to their meshes.
    // A matching blessing also identifies a renamed duplicate when titles coincide.
    reserveMatches((entry,photo)=>entry.item.title===photo.title&&entry.printedCaption===photo.text);
    reserveMatches((entry,photo)=>entry.item.title===photo.title);
    reserveMatches((entry,photo)=>entry.printedCaption===photo.text);
    reserveMatches(()=>true);
    const next=incoming.map(({src,asset,title,text},index)=>{
      const blessing=text||photoBlessing(title,index);
      const entry=matches[index]??create({title,caption:blessing},index,asset,src);
      entry.item.title=title;
      entry.item.caption=blessing;
      updateCaptionStrip(entry,text);
      return entry;
    });
    if(next.length)setObjects(next);else loadDefaults();
    releaseArtworks(needed);
    return items.length;
  }
  function replace(data){
    const serial=++uploadSerial;
    const list=(data||[]).slice(0,LIMIT).filter(photo=>typeof photo?.src==='string'&&photo.src);
    const load=loadQueue.then(()=>updatePhotos(list,serial));
    loadQueue=load.catch(()=>{});
    return load;
  }
  if(!hasInitialPhotos)loadDefaults();

  function update(t,open,formation,options={}){
    const {camera,portrait=camera?.aspect<1,orbitalScale=1,orbitPhase=t*.34,orbitTurn,orbitCycle=0,reduced=false,
      interactiveSpin=!reduced,spinVelocity=0,spinAcceleration=0,dt}=options;
    const elapsed=Number.isFinite(dt)?dt:(spinTime===null?1/60:t-spinTime);
    spinTime=t;
    if(!interactiveSpin||open>.24||elapsed<0){liftTilt=liftRate=lagTilt=lagRate=0;}
    else {
      const v=Number.isFinite(spinVelocity)?bound(spinVelocity,-12,12):0;
      const a=Number.isFinite(spinAcceleration)?bound(spinAcceleration,-38,38):0;
      const v2=v*v;
      // A deliberately squared response to angular force: undisturbed at
      // slow turns, then near-horizontal for a quick formed-tree flick.
      const targetLift=1.22*v2*v2/(282+v2*v2);
      // Positive tree yaw sweeps a front branch right. The print trails left.
      const targetLag=bound(-.145*Math.tanh(v/5)-.125*Math.tanh(a/24),-.25,.25);
      // Short damped substeps keep the response stable on a slower phone.
      const frame=bound(elapsed,0,.12),steps=Math.max(1,Math.ceil(frame/.010)),step=frame/steps;
      for(let j=0;j<steps;j++){
        liftRate+=step*(256*(targetLift-liftTilt)-21*liftRate);
        lagRate+=step*(154*(targetLag-lagTilt)-19*lagRate);
        liftTilt=bound(liftTilt+step*liftRate,-.03,1.23);
        lagTilt=bound(lagTilt+step*lagRate,-.28,.28);
      }
      if(targetLift===0&&Math.abs(liftTilt)+Math.abs(liftRate)<.00005)liftTilt=liftRate=0;
      if(targetLag===0&&Math.abs(lagTilt)+Math.abs(lagRate)<.00005)lagTilt=lagRate=0;
    }
    if(camera){camera.updateWorldMatrix(true,false);camera.getWorldPosition(viewPos);root.worldToLocal(viewPos);}
    else viewPos.set(0,2.6,10);
    const crowded=objects.length>16;
    featuredFace=null;
    const available=objects.length;
    const turn01=Number.isFinite(orbitTurn)?Math.max(0,Math.min(1,orbitTurn)):null;
    const active=camera&&available&&open>.001&&turn01!==null;
    const forward=Math.atan2(viewPos.x,viewPos.z);
    const positionInRoute=orbitCycle+(turn01??0);
    if(active&&(!plan||positionInRoute>plan.end||positionInRoute<plan.last-.10)){
      const sequence=plan&&positionInRoute>plan.end?plan.sequence+1:orbitCycle;
      const index=((sequence%available)+available)%available;
      const origin=orbitPhase-TAU*turn01;
      const object=objects[index];
      const cross=mod(forward-object.point.az-origin)/TAU;
      // A pass may cross the six-second boundary. Let it finish naturally
      // rather than squeezing the exit against the shared cycle clock.
      let center=Math.floor(positionInRoute)+cross;
      while(center<positionInRoute+.095)center++;
      // Select a print's own scheduled forward crossing; do not rephase the
      // orbit or make a previous hero catch up afterwards.
      plan={object,center,sequence,last:positionInRoute,start:Math.max(positionInRoute,center-.222),end:center+.222};
    }
    if(plan&&active)plan.last=positionInRoute;
    prepareDetail(active?plan.object:null);
    const show=plan&&active&&positionInRoute>plan.start&&positionInRoute<plan.end;
    const half=show?(positionInRoute<plan.center?plan.center-plan.start:plan.end-plan.center):1;
    const progress=show?.5+(positionInRoute-plan.center)/(2*half):-1;
    const shot=progress>0&&progress<1?progress:null;
    const swell=shot===null?0:Math.sin(Math.PI*shot)**2;
    // Smoothly slow only the featured card as it rounds the closest point,
    // then gather speed. Both endpoint tangents match the shared clock.
    // .279 < 1/pi keeps a perceptible forward crawl, never a hold.
    const shotCorrection=shot===null?0:.279*half*TAU*Math.sin(TAU*shot)*swell;
    let presented=false,detailed=null;
    objects.forEach((entry,i)=>{
      const {g,material,hitch,point,mountAnchor}=entry;
      const {az,h,rad,p,q,tilt,mountLean,mount:[hx,hy,hz,roll]}=point;
      const k=EASE((open-(i%6)*.018)*1.35);
      const appear=EASE((formation-.54-(i%7)*.026)*4);
      const start=(crowded?.41:.53)+.11*(rad-.5);
      const flutter=Math.sin(t*1.12+p), lift=Math.sin(t*.73+q);
      const attached=1-EASE(k/.14);
      const cx=hx,cy=hy+flutter*.025*(1-attached),cz=hz;
      const featured=show&&plan.object===entry;
      const angle=az+orbitPhase+(featured?shotCorrection:0);
      const expand=1+(orbitalScale-1)*(portrait?.69:1);
      const radial=(portrait?2.25:3.55)*expand*(1-.15*Math.abs(h-.52))*(.67+.51*rad)+.10*lift;
      const horizontal=Math.hypot(viewPos.x,viewPos.z)||1, vx=viewPos.x/horizontal,vz=viewPos.z/horizontal;
      const facing=Math.sin(angle)*vx+Math.cos(angle)*vz,sine=Math.sin(angle),cosine=Math.cos(angle);
      // A broad front sector (not a set of pinned cards) places several prints in
      // front of much of the light cloud. Angular travel remains uninterrupted.
      const front=EASE((facing-.03)/.73);
      const nearLimit=EASE((horizontal-(portrait?5.6:5.8))/4.4);
      let towardLens=front*nearLimit*((portrait?.83:1.18)+.34*Math.max(0,orbitalScale-1));
      let ty=1.20+7.00*(h-.5)+flutter*.23+lift*.08;
      const radius=radial*(1-(portrait?.17:.07)*(1-facing*facing));
      const bx=sine*radius,bz=cosine*radius;
      // Relinquish only the foreground offset if it would push the print outside
      // a safe frame. Mounts and the underlying orbit survive arbitrary camera use.
      if(k>0&&camera&&towardLens>.001){
        const fits=offset=>{
          projected.set(bx+offset*sine,ty,bz+offset*cosine).applyMatrix4(root.matrixWorld).project(camera);
          return Math.abs(projected.x)<(portrait?.92:.95)&&Math.abs(projected.y)<.95&&projected.z>-1&&projected.z<1;
        };
        if(!fits(towardLens)){
          let l=0,r=towardLens;
          for(let i=0;i<12;i++){const m=(l+r)/2;if(fits(m))l=m;else r=m;}
          towardLens=l;
        }
      }
      let scale=((crowded?(portrait?.54:.69):(portrait?.64:.79))+.18*(rad-.5))*.84;
      let focus=0;
      if(featured&&k>.85&&swell>.00001){
        const f=g.children[0],tan=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
        // Manual extreme zoom keeps its normal effect on the carousel,
        // but the featured card's own extra emphasis is gentler on phones.
        scale*=1+.10*swell-(portrait?.26:.10)*swell*EASE((camera.zoom-1.13)/.62);
        const safeDepth=Math.max(camera.near*6,scale*Math.max(f.scale.y/.42,f.scale.x/((portrait?.68:.56)*camera.aspect))/(2*tan));
        closePos.set(0,.025*safeDepth*tan,-safeDepth).applyMatrix4(camera.matrixWorld);
        root.worldToLocal(closePos);
        const pull=swell*EASE((k-.85)/.15);
        const base=radius+towardLens,goal=Math.max(base,Math.hypot(closePos.x,closePos.z));
        const ideal=base+(goal-base)*pull*(portrait?.90:.815);
        let lo=base,hi=goal+.62;
        ty=ty+(closePos.y-ty)*pull*.90;
        const fits=r=>{
          viewPoint.set(sine*r,ty,cosine*r).applyMatrix4(root.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
          const d=-viewPoint.z;if(d<=camera.near)return false;
          const edgeX=Math.abs(viewPoint.x)/(tan*d*camera.aspect)+scale*(f.scale.x+.08)/(2*tan*d*camera.aspect);
          const edgeY=Math.abs(viewPoint.y)/(tan*d)+scale*(f.scale.y+.08)/(2*tan*d);
          return edgeX<.97&&edgeY<.97;
        };
        if(fits(hi))lo=hi;
        else for(let j=0;j<12;j++){const mid=(hi+lo)*.5;if(fits(mid))lo=mid;else hi=mid;}
        // Soft minimum removes the bump in velocity when framing overtakes
        // the natural depth arc. It can only retain more screen margin.
        const seam=1.06,bump=Math.max(0,seam-Math.abs(ideal-lo));
        const settled=Math.max(base,Math.min(ideal,lo)-bump*bump/(4*seam)*pull);
        presented=open>.93&&pull>.56&&settled>base+.32;
        towardLens=settled-radius;focus=pull;
      }
      const tx=bx+towardLens*sine,tz=bz+towardLens*cosine;
      const jump=Math.sin(k*Math.PI);
      g.position.set(cx+(tx-cx)*k+jump*cx*.24,cy+(ty-cy)*k+jump*(.23+.27*rad),cz+(tz-cz)*k+jump*cz*.16);
      const hangYaw=Math.atan2(hx,hz)+.08*Math.sin(p)+.035*flutter,viewYaw=Math.atan2(viewPos.x-tx,viewPos.z-tz);
      const floatYaw=viewYaw+Math.sin(angle-viewYaw)*.43+.29*flutter;
      g.rotation.set((mountLean+.024*lift)*(1-k)+k*(-.04+tilt+Math.sin(t*1.21+q)*.27),
        hangYaw+(angleDiff(0,hangYaw)+angleDiff(floatYaw,0))*k,
        roll*(1-k)+tilt*k+jump*Math.sin(p)*.29+flutter*(.02+k*.17),'YXZ');
      g.scale.setScalar(Math.max(.001,appear*(start+(scale-start)*k)));
      if(attached>0){
        // Breeze flexes the print from the fixed top of its actual cord, not
        // around its center. Each card is varied slightly within a shared gust.
        const common=.77+.23*Math.sin(t*.65+.23),local=t*(1.52+.39*rad)+p;
        const swing=portrait?1.12:1;
        windEuler.set(mountLean,Math.atan2(hx,hz)+.08*Math.sin(p),roll,'YXZ');
        calmPose.setFromEuler(windEuler);
        // Vary depth as well as the sideways swing. A slight outward bias
        // leaves extra room on the toward-tree stroke, especially low down.
        const depthWind=reduced?0:common*(.093*Math.sin(local+.76)+.014*Math.sin(t*2.25+q)-.014);
        const rollWind=reduced?0:swing*common*(.119*Math.sin(local)+.021*Math.sin(t*2.16+q));
        const heft=.94+.12*rad;
        const radialSwing=Math.max(-1.47-mountLean,depthWind-liftTilt*heft);
        windEuler.set(radialSwing,
          reduced?0:common*(.027*Math.sin(local+1.52)+.010*Math.sin(t*1.19+q)),
          rollWind+lagTilt*heft,'YXZ');
        windPose.setFromEuler(windEuler).premultiply(calmPose);
        g.quaternion.slerp(windPose,attached);
        calmAnchor.copy(mountAnchor).applyQuaternion(calmPose);
        windAnchor.copy(mountAnchor).applyQuaternion(windPose);
        g.position.addScaledVector(calmAnchor.sub(windAnchor),g.scale.x*attached);
      }
      if(focus>.00001){
        if(detail?.texture&&detail.asset===entry.asset)detailed=entry;
        if(focus>.70)featuredFace=g.children[0];
        camera.getWorldQuaternion(closePose);
        root.getWorldQuaternion(scenePose);scenePose.invert();closePose.premultiply(scenePose);
        bank.set(-.05+.08*shot,-.20+.42*shot,.14-.29*shot);
        turn.setFromEuler(bank);closePose.multiply(turn);
        g.quaternion.slerp(closePose,focus*.54);
      }
      // Fade between the two neutral tints with the existing detachment easing.
      material.color.copy(entry.tint.mounted).lerp(entry.tint.free,k);
      if(k<1)g.position.addScaledVector(entry.mountNudge,1-k);
      hitch.visible=k<.105&&formation>.97&&appear>.75&&Boolean(entry.bough);
      entry.eyeState.value=Number(hitch.visible);
      if(hitch.visible){
        // Scene-local bough -> current card-local endpoint. During a flick the
        // cord stretches/turns with the eye but its knot never drifts from bark.
        inverseMount.copy(g.quaternion).invert();
        branchEnd.copy(entry.bough).sub(g.position).applyQuaternion(inverseMount).divideScalar(g.scale.x).sub(hitch.position);
        leadEnd.copy(entry.bridge).lerp(branchEnd,.26);
        twistPoint.copy(entry.back).lerp(leadEnd,.49);twistPoint.x-=.019;twistPoint.z-=.020;
        ropeSegment(entry.rope,0,leadEnd,branchEnd);
        ropeSegment(entry.rope,1,entry.front,leadEnd);
        ropeSegment(entry.rope,2,entry.front,entry.back);
        ropeSegment(entry.rope,3,entry.back,twistPoint);
        ropeSegment(entry.rope,4,twistPoint,leadEnd);
        entry.rope.instanceMatrix.needsUpdate=true;
      }
      g.visible=appear>.004;
    });
    showDetail(detailed);
    return presented;
  }
  function pick(raycaster){
    root.updateWorldMatrix(true,true);
    if(featuredFace?.parent?.visible){
      // A large curved print may put the pointer precisely on a tessellation
      // seam. Keep its visual footprint easy to select during the close pass.
      pickRay.copy(raycaster.ray).applyMatrix4(pickInverse.copy(featuredFace.matrixWorld).invert());
      const z=pickRay.direction.z;
      if(Math.abs(z)>.00001){
        const d=-pickRay.origin.z/z;
        if(d>0&&Math.abs(pickRay.origin.x+d*pickRay.direction.x)<.496&&Math.abs(pickRay.origin.y+d*pickRay.direction.y)<.496)
          return featuredFace.userData.photo;
      }
    }
    return raycaster.intersectObjects(faces,false).find(hit=>hit.object.parent.visible)?.object.userData.photo??-1;
  }
  return {items,update,pick,replace};
}
