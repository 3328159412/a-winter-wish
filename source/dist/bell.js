export const BELL_WAIT=17.5, BELL_PULL=1.78, ORBIT_SECONDS=20, ORBIT_SPEED=Math.PI*2/ORBIT_SECONDS;
const clip=x=>Math.min(1,Math.max(0,x));
const ease=x=>{const y=clip(x);return y*y*(3-2*y)};
// The desktop memory orbit has a slow, steady pace. The same progress
// coordinate also identifies the featured card and its animation window.
export function orbitRhythm(time){
 const cycle=Math.floor(time/ORBIT_SECONDS),p=time-cycle*ORBIT_SECONDS;
 return {speed:ORBIT_SPEED,scale:1.20,angle:time*ORBIT_SPEED,cycle,turn:p/ORBIT_SECONDS,spotlight:p>=ORBIT_SECONDS*2/3?(p-ORBIT_SECONDS*2/3)/(ORBIT_SECONDS/3):null};
}
export function mobileOrbitRhythm(time,secondsPerTurn){
 const rate=ORBIT_SECONDS/secondsPerTurn,scaled=time*rate;
 const phase=scaled*ORBIT_SPEED,amount=.20;
 const rhythm=orbitRhythm(scaled-amount*Math.sin(phase));
 const speed=ORBIT_SPEED*rate*(1-amount*ORBIT_SPEED*Math.cos(phase));
 return {...rhythm,speed};
}
export function makeBellAct(rhythm=orbitRhythm){
 const q={running:false,time:0,orbitalTime:0,startedAt:null,pulled:-1,showTime:-1,physicalPull:false};
 return Object.assign(q,{
 start(){if(q.running)return false;q.running=true;return true},
 reset(keepVisit=false){q.running=false;q.orbitalTime=0;q.pulled=-1;q.physicalPull=false;if(!keepVisit){q.time=0;q.startedAt=null;q.showTime=-1}},
 observe(ms){q.startedAt??=ms;q.time=Math.max(0,(ms-q.startedAt)*.001);q.showTime=q.time<BELL_WAIT?-1:q.time-BELL_WAIT},
 ready(){return q.time>=BELL_WAIT&&q.showTime>=BELL_LAND},
 tick(dt,elapsed=dt){
  if(q.pulled>=0){q.pulled+=dt;return q.pulled>=BELL_PULL;}
  if(q.running)q.orbitalTime+=elapsed;
  return false;
 },
 yawSpeed(){return q.pulled>=0?q.pullVelocity*(1-ease(q.pulled/.9)):rhythm(q.orbitalTime).speed;},
 orbitalScale(){const h=q.orbitalTime;return q.pulled>=0?1+(q.pullOrbit-1)*(1-ease(q.pulled/.92)):rhythm(h).scale;},
 beginPull(direct=false){if(q.pulled>=0||(!direct&&!q.ready()))return false;q.pullVelocity=q.yawSpeed();q.pullOrbit=q.orbitalScale();q.physicalPull=q.ready();q.pulled=0;return true}
 });
}

export const BELL_LAND=.77;
export function makeBell(T,camera){
 const root=new T.Group();root.visible=false;camera.add(root);
 const cordPivot=new T.Group();root.add(cordPivot);
 const edge=new T.MeshStandardMaterial({color:0xffce77,metalness:.50,roughness:.24,emissive:0xd09542,emissiveIntensity:.44,fog:false});
 // Handed candy-stripe textile. The small periodic weave is procedural;
 // repeat.y follows the physical cord length so it never stretches.
 const tw=64,th=64,pixels=new Uint8Array(tw*th*4);
 for(let j=0;j<th;j++)for(let i=0;i<tw;i++){
  const u=i/tw,v=j/th,k=(j*tw+i)*4,s=(u+v)%1;
  const base=s<.27?[176,39,57]:s<.42?[250,225,176]:s<.74?[22,98,68]:s<.86?[250,225,176]:[176,39,57];
  const weave=.91+.13*Math.sin((u*8+v*5)*Math.PI*2)*Math.cos((v*7-u*3)*Math.PI*2),furrow=.94+.06*Math.cos((u-v)*Math.PI*2);
  for(let c=0;c<3;c++)pixels[k+c]=Math.min(255,base[c]*weave*furrow);
  pixels[k+3]=255;
 }
 const stripes=new T.DataTexture(pixels,tw,th,T.RGBAFormat);
 stripes.colorSpace=T.SRGBColorSpace;stripes.wrapT=T.RepeatWrapping;stripes.wrapS=T.RepeatWrapping;
 stripes.magFilter=T.LinearFilter;stripes.minFilter=T.LinearMipmapLinearFilter;stripes.generateMipmaps=true;stripes.needsUpdate=true;
 const wire=new T.MeshStandardMaterial({color:0xfff8df,map:stripes,roughness:.94,emissive:0xffffff,emissiveMap:stripes,emissiveIntensity:.36,fog:false});
 const bell=new T.Group();bell.name='Merry Christmas • hand-lettered wooden hanging sign';cordPivot.add(bell);
 const woodMat=new T.ShaderMaterial({uniforms:{},vertexShader:`
 varying vec3 p,n;void main(){p=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 p,n;
 void main(){
  float warp=p.y+sin(p.x*10.+p.y*6.)*.024+sin(p.x*23.-1.4)*.008;
  float knot=length((p.xy-vec2(.21,.08))*vec2(.55,2.3));
  float grain=.55*sin(warp*170.+.5*sin(p.x*38.))+.24*sin(warp*355.)+.11*sin(knot*220.)*exp(-knot*7.);
  vec3 c=mix(vec3(.115,.043,.019),vec3(.275,.126,.065),.48+.25*grain+.15*sin(warp*55.));
  c*=.68+.32*abs(n.z);c+=vec3(.032,.016,.006)*(1.-smoothstep(.16,.34,length(p.xy)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
 const profile=new T.Shape();
 profile.moveTo(-.27,-.162);profile.lineTo(.27,-.162);profile.quadraticCurveTo(.284,-.162,.290,-.148);
 profile.lineTo(.306,-.105);profile.lineTo(.325,-.089);profile.lineTo(.325,.088);profile.lineTo(.306,.104);
 profile.lineTo(.290,.146);profile.quadraticCurveTo(.284,.164,.266,.164);profile.lineTo(-.267,.164);
 profile.quadraticCurveTo(-.286,.164,-.290,.147);profile.lineTo(-.306,.106);profile.lineTo(-.325,.090);
 profile.lineTo(-.325,-.090);profile.lineTo(-.307,-.107);profile.lineTo(-.290,-.148);profile.quadraticCurveTo(-.285,-.162,-.27,-.162);
 const board=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:.029,bevelEnabled:true,bevelSize:.012,bevelThickness:.009,bevelSegments:3,steps:1,curveSegments:12}),woodMat);
 board.position.z=-.018;bell.add(board);
 const gold=new T.MeshBasicMaterial({color:0xffdfa0,toneMapped:false,fog:false,side:T.DoubleSide});
 const edgeInk=new T.MeshBasicMaterial({color:0x100705,toneMapped:false,fog:false,side:T.DoubleSide});
 const engraving=new T.MeshBasicMaterial({color:0xc28c54,toneMapped:false,fog:false,side:T.DoubleSide});
 // Original pen plots for this particular card. No font or glyph asset.
 const glyph={
  M:[.83,[[0,0,.12,.05,.26,1,.38,.93,.49,.25,.71,.99,.78,.91,.77,.05,.9,.12]]],
  e:[.46,[[0,0.05,.10,.23,.30,.26,.38,.40,.23,.53,.09,.43,.05,.18,.18,.05,.39,.11,.50,.20]]],
  r:[.40,[[0,.13,.14,.47,.21,.57,.18,.13,.28,.42,.40,.48,.46,.35]]],
  y:[.53,[[0,.45,.05,.17,.13,.055,.29,.16,.45,.54,.39,-.04,.29,-.37,.14,-.49,.06,-.36,.16,-.17,.34,-.09,.58,.20]]],
  C:[.75,[[.72,.75,.74,.90,.59,1,.37,.94,.18,.73,.07,.42,.08,.18,.21,.04,.42,.06,.72,.25]]],
  h:[.54,[[0,.04,.13,.49,.29,.89,.37,.99,.42,.86,.29,.66,.19,.52,.10,.35,.09,.07,.23,.36,.35,.49,.43,.38,.44,.11,.57,.16]]],
  i:[.24,[[0,.39,.03,.15,.10,.06,.27,.17],[.115,.69,.133,.72]]],
  s:[.42,[[.05,.33,.24,.55,.31,.51,.26,.37,.38,.22,.31,.055,.14,.02,.045,.125,.19,.16,.46,.20]]],
  t:[.35,[[.24,.76,.19,.44,.10,.15,.16,.06,.37,.15],[.045,.46,.39,.51]]],
  m:[.73,[[0,.11,.09,.37,.16,.53,.16,.10,.29,.36,.37,.49,.45,.40,.43,.12,.55,.37,.64,.47,.71,.35,.68,.12,.77,.16]]],
  a:[.49,[[.40,.46,.27,.52,.14,.44,.06,.29,.07,.11,.20,.055,.30,.16,.42,.48,.36,.21,.39,.07,.54,.16]]]
 };
 const glyphPos=[],shadowPos=[],trimPos=[];
 function pen(out,xy,w,z){
  const pts=[];for(let i=0;i<xy.length;i+=2)pts.push(new T.Vector3(xy[i],xy[i+1],0));
  const curve=new T.CatmullRomCurve3(pts,false,'centripetal'),n=Math.max(6,pts.length*4);
  const edge=[];for(let i=0;i<=n;i++){
   const t=i/n,v=curve.getPoint(t),d=curve.getTangent(t).normalize(),a=w*(.67+.33*Math.abs(d.y))*(.73+.27*Math.sin(Math.PI*t));
   edge.push([v.x-d.y*a,v.y+d.x*a,v.x+d.y*a,v.y-d.x*a]);
  }
  for(let i=0;i<n;i++){const a=edge[i],b=edge[i+1];out.push(a[0],a[1],z,a[2],a[3],z,b[0],b[1],z,a[2],a[3],z,b[2],b[3],z,b[0],b[1],z);}
 }
 function word(str,w,h,y){
  const total=[...str].reduce((a,c)=>a+glyph[c][0]+.052,0)-.052;
  let x=-w/2;
  for(const c of str){
   const [advance,strokes]=glyph[c];for(const line of strokes){
    const p=[];for(let j=0;j<line.length;j+=2){const b=line[j+1];p.push(x+(line[j]+b*.105)*w/total,y+b*h);}
    pen(shadowPos,p.map((e,j)=>e+(j%2?-.0022:.0012)),.0068,.022);
    pen(glyphPos,p,.0057,.025);
   }
   x+=(advance+.052)*w/total;
  }
 }
 word('Merry',.32,.087,.028);word('Christmas',.535,.088,-.094);
 for(const sign of [-1,1]){
  pen(trimPos,[sign*.072,-.130,sign*.125,-.125,sign*.203,-.135,sign*.242,-.118],.0016,.025);
  pen(trimPos,[sign*.216,.104,sign*.244,.123,sign*.274,.113],.0018,.025);
  pen(trimPos,[sign*.254,.096,sign*.254,.132],.0018,.025);
  pen(trimPos,[sign*.236,.114,sign*.272,.114],.0018,.025);
 }
 for(const [pts,mat,name] of [[shadowPos,edgeInk,'Inlaid lettering shadow'],[glyphPos,gold,'Merry Christmas'],[trimPos,engraving,'Carved flourishes']]){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));const face=new T.Mesh(g,mat);face.name=name;bell.add(face);
 }
 const crown=new T.Mesh(new T.TorusGeometry(.021,.006,9,24),edge);crown.position.set(0,.179,.003);bell.add(crown);
 const cordGeometry=new T.CylinderGeometry(.0175,.020,1,18);cordGeometry.translate(0,.5,0);
 const cord=new T.Mesh(cordGeometry,wire);bell.add(cord);cord.position.y=.205;
 const knot=new T.Mesh(new T.TorusGeometry(.024,.010,10,28),wire);knot.rotation.x=Math.PI/2;knot.position.y=.21;bell.add(knot);
 const pickMat=new T.MeshBasicMaterial();
 const bodyHit=new T.Mesh(new T.BoxGeometry(.80,.47,.09),pickMat);bodyHit.visible=false;bodyHit.position.y=0;bell.add(bodyHit);
 const pickRopeGeo=new T.CylinderGeometry(.075,.075,1,10);pickRopeGeo.translate(0,.5,0);
 const ropeHit=new T.Mesh(pickRopeGeo,pickMat);ropeHit.visible=false;ropeHit.position.copy(cord.position);bell.add(ropeHit);
 const rimLight=new T.PointLight(0xffd5a0,1.44,1.38,2);rimLight.position.set(-.28,.49,.31);root.add(rimLight);
 function update(elapsed,pull){
  const t=elapsed-BELL_WAIT;root.visible=t>=0&&pull<1.12;if(!root.visible)return;
  const depth=3.4,hh=depth*Math.tan(camera.fov*Math.PI/360)/camera.zoom,ww=hh*camera.aspect;
  const launch=t*.77/BELL_LAND;
  const fall=ease(t/BELL_LAND),spring=Math.max(0,launch-.65),settle=-hh*.16*Math.exp(-spring*3.7)*Math.sin(spring*12.5);
  const y=hh*(1.32-.99*fall)+settle-(pull>=0?hh*.30*Math.sin(Math.min(1,pull/.88)*Math.PI*.83):0);
  const size=Math.min(.80*Math.min(1.22,hh*.94,ww*.96),camera.aspect>=1?.365*ww:.72*ww);
  root.position.set(Math.min(ww*(camera.aspect<1?.70:.73),ww-.38*size),0,-depth);
  bell.position.set(0,y,0);bell.scale.setScalar(size);bell.rotation.z=.065*Math.sin(t*1.58)+.072*Math.exp(-launch*1.6)*Math.sin(launch*10)+(pull>=0?.14*Math.sin(pull*9.8)*Math.exp(-pull*1.5):0);
  cord.scale.y=Math.max(.10,(hh*1.38-y)/size-.18);
  ropeHit.scale.y=cord.scale.y;
  stripes.repeat.y=Math.max(1.1,cord.scale.y*size/.102);
  root.updateMatrixWorld(true);
 }
 return {root,anchor:bell,update,hit(ray){return root.visible&&ray.intersectObjects([bodyHit,ropeHit],false).length>0}};
}
