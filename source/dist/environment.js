const PI=Math.PI, TAU=2*PI;
const fract=x=>x-Math.floor(x), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,s)=>a+(b-a)*s;
const hash=(x,y)=>fract(Math.sin(127.1*x+311.7*y)*43758.5453);
function ns(x,y){
 const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v);
 return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);
}
function fb(x,y){
 return ns(x,y)*.53+ns(x*2.07+.271,y*2.07+3.5)*.26+ns(x*4.15-2.231,y*4.15)*.127+ns(x*8.4,y*8.4)*.058+ns(x*16.82,y*16.82)*.025;
}
function seeded(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const NOISE_SIZE=256;
function noiseTexture(T,webgl2){
 const stride=webgl2?1:4,half=NOISE_SIZE/2;
 const data=new Uint8Array(NOISE_SIZE*NOISE_SIZE*stride);
 for(let y=0;y<NOISE_SIZE;y++)for(let x=0;x<NOISE_SIZE;x++){
  // Center the period around zero so the scene's low octaves use the
  // original hash values, including the negative coordinates.
  const xx=x<half?x:x-NOISE_SIZE, yy=y<half?y:y-NOISE_SIZE;
  const i=(y*NOISE_SIZE+x)*stride;
  data[i]=Math.round(hash(xx,yy)*255);
  if(!webgl2)data[i+3]=255;
 }
 const texture=new T.DataTexture(data,NOISE_SIZE,NOISE_SIZE,webgl2?T.RedFormat:T.RGBAFormat);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.minFilter=texture.magFilter=T.LinearFilter;
 texture.needsUpdate=true;
 return texture;
}
const noiseGLSL=`
uniform sampler2D environmentNoise;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 v){
 vec2 f=fract(v), eased=f*f*(3.-2.*f);
 return texture2D(environmentNoise,(floor(v)+eased+.5)/${NOISE_SIZE.toFixed(1)}).r;
}
float fb(vec2 v){return .53*n2(v)+.26*n2(v*2.07+vec2(.271,3.5))+.127*n2(v*4.15-vec2(2.231,0.))+.058*n2(v*8.4)+.025*n2(v*16.82);}
`;
const snowPathX=z=> 3.2-.048*z+2.0*Math.sin(-z*.139+.45);
export function groundHeight(x,z){
 const n0=fb(x*.32+6,z*.25-7), n1=fb(x*.92+2,z*.72+5), ctx=Math.exp(-.11*(x*x+z*z));
 const path=Math.exp(-.21*(x-snowPathX(z))**2);
 const gauss=(dx,dz,w,d)=>Math.exp(-((dx/w)**2+(dz/d)**2));
 const frontL=gauss(x+3.75+.33*(z-5.3),z-5.3,2.28,2.7), frontR=gauss(x-4.35-.18*(z-5.4),z-5.4,2.63,3.2);
 const shoulderL=gauss(x+6.4,z-1.1,4.7,5.1), shoulderR=gauss(x-8.5,z+5.8,3.9,8.4);
 const banks=.77*frontL+.64*frontR+.28*shoulderL+.39*shoulderR;
 const wind=ns(x*.20-z*.17+8.6,z*.46+x*.12)*.23;
 const drift=(n0-.48)*1.03+(n1-.48)*.19+wind-.11+banks;
 return -.045+drift*(1-ctx)*(1-path*.7)+Math.max(0,-z-15)*.012;
}
export function makeEnvironment(T,scene,{webgl2=false}={}){
 const rand=seeded(48105), col=hex=>new T.Color(hex), V=(x,y,z)=>new T.Vector3(x,y,z);
 const keyColor=0xe1edff, fillColor=0xd2e5ff, hemiColor=0xd0e5ff;
 const nightKeyStrength=1.68, nightFillStrength=.53, nightHemiStrength=.91;
 const nightLanternColor=col(0xffe0e7), dayLanternColor=col(0xffd5bb), nightLanternStrength=14.8;
 const midnight=col(0x24252b), sunset=col(0xbd9dac), daylight=col(0xd4e4f2);
 const litDial={value:0}, goldDial={value:0}, veil={value:midnight.clone()};
 const mountainPalettes=[], nightBg=col(0x15171c);let currentDial=-1,lastTime=0;
 // 定制星空版：清屏透明，背景由 DOM 星空画布（照片+流星）提供。
 scene.background=null;
 scene.fog=new T.FogExp2(midnight,.0136);
 const buildLayers=[],environmentNoise={value:noiseTexture(T,webgl2)};
 const sky=new T.Mesh(new T.SphereGeometry(206,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,uniforms:{time:{value:0},lightDir:{value:V(-.43,.44,-.75).normalize()},daylightAmount:litDial,goldAmount:goldDial,skyVeil:veil,environmentNoise},
  vertexShader:`varying vec3 vp;void main(){vp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  varying vec3 vp;uniform vec3 lightDir;uniform float time;uniform float daylightAmount;uniform float goldAmount;uniform vec3 skyVeil;
  ${noiseGLSL}
  void main(){
   vec3 d=normalize(vp);float y=d.y, m=distance(d,lightDir);
   vec3 c=mix(vec3(.050,.047,.066),vec3(.009,.011,.020),smoothstep(-.10,.43,y));
   c+=vec3(.030,.025,.032)*exp(-m*3.9);
   vec2 uv=vec2(atan(d.x,-d.z),d.y*1.5)*vec2(2.8,9.5)+vec2(3.2+time*.005,-1.9);
   float shear=fb(uv*vec2(.67,.89)+3.6);
   float cloud=fb(uv+vec2(.38*shear,.24*shear));
   float fibrous=fb(uv*vec2(1.84,2.5)+vec2(shear*.39+8.2,0.));
   float bands=smoothstep(.18,.82,.73*cloud+.27*fibrous)-.45;
   c+=vec3(.024,.023,.028)*bands*(.68+.32*exp(-m*2.4))*smoothstep(-.08,.22,y);
   c=mix(c,vec3(.091,.079,.103),.19*exp(-pow((y-.033)*8.2,2.)));
   vec2 stars=vec2(atan(d.x,-d.z)*192.,d.y*168.);
   float seed=h2(floor(stars)+.372);
   vec2 cell=fract(stars)-vec2(.26+.45*h2(floor(stars)+2.71),.30+.39*h2(floor(stars)-2.07));
   float spark=(1.-smoothstep(.023,.12,length(cell)))*smoothstep(.986,1.,seed);
   c+=vec3(.11,.105,.095)*spark*smoothstep(.07,.4,y)*(1.-smoothstep(.44,.67,cloud));
   float stip=(h2(gl_FragCoord.xy)-.5)*.0025;c+=stip;
   vec3 nightSky=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.52)*.46;
   vec3 daySky=mix(vec3(.70,.79,.86),vec3(.37,.51,.63),smoothstep(-.06,.64,y));
   daySky+=vec3(.10,.082,.070)*exp(-m*2.1)+vec3(.11,.10,.09)*bands;
   vec3 skyColor=mix(nightSky,daySky,daylightAmount);
   vec3 duskSky=mix(vec3(.64,.46,.51),vec3(.25,.29,.44),smoothstep(-.08,.60,y));
   duskSky+=vec3(.123,.096,.088)*exp(-m*2.4)+vec3(.106,.079,.080)*bands;
   skyColor=mix(skyColor,duskSky,goldAmount*.89);
   float horizon=1.-smoothstep(.02,.23,y);
   skyColor=mix(skyColor,skyVeil,horizon*.88);
   gl_FragColor=vec4(skyColor,1.);
   #include <colorspace_fragment>
  }`
 }));
 // Draw after opaque terrain so the depth test skips occluded sky pixels.
 // Transparent snow and light effects still blend over the sky afterward.
 sky.renderOrder=1000;sky.frustumCulled=false;scene.add(sky);
 sky.visible=false; // 定制星空版：隐藏内置 shader 天球，改用照片星空层。

 const massifDefinitions=[
  {z:-106,depth:42,span:210,a:13.9,peak:31.5,freq:.035,offset:28.77, base:0x798cae,snow:0xb7cbe2,tint:0x8ca8cd,fog:.48,segments:[156,54]},
  {z:-72,depth:33,span:181,a:10.3,peak:23.8,freq:.051,offset:-7.63, base:0x6b80a2,snow:0xb1c2d9,tint:0x7893b9,fog:.31,segments:[172,62]},
  {z:-44,depth:26,span:129,a:5.1,peak:17.4,freq:.074,offset:7.29, base:0x627899,snow:0xb0c2d9,tint:0x768ba9,fog:.18,segments:[200,81]}
 ];
 // Grade the entire background massif, including the atmospheric wash at its feet.
 // This does not change the foreground lighting or flatten the layered relief.
 const mountainNightGain=.067;
 for(let i=0;i<massifDefinitions.length;i++){
  const r=massifDefinitions[i];
  const g=new T.PlaneGeometry(r.span,r.depth,...r.segments);g.rotateX(-PI/2);g.translate(0,0,r.z);
  const p=g.attributes.position,cols=new Float32Array(p.count*3);
  const clear=new Float32Array(p.count*3), silhouette=new Float32Array(p.count);
  // Mountain ridgelines are slanted along the view axis. Ice-carved gullies line the slopes rather than isolated cones.
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j), u=x*r.freq+r.offset,sz=z-r.z;
   const neck=fb(u*.49+5,3.5),r1=fb(u,2.16),r2=fb(u*1.7-.15,-4.3);
   let ridge=.33*neck+.44*Math.pow(clamp((r1-.15)*1.52),1.32)+.23*Math.pow(clamp((r2-.17)*1.60),2);
   ridge=clamp(ridge*1.52-.17);
   const spine=3.2*Math.sin(x*.115+i)+5.1*(fb(u*.61,1.38)-.45)+3.4*Math.sin(x*.031+2*i);
   const f=(sz-spine)/(r.depth*.5);
   const falloff=Math.pow(clamp(1-Math.abs(f)*.91),.94);
   const erosion=fb(x*.26+z*.135, z*.30-x*.095+5.2*i)-.5;
   const chute=1-Math.abs(Math.sin(x*.49+z*.19+4.0*ns(x*.11,z*.079)));
   const granular=(fb(x*.62-6,z*.32)-.5)*.89;
   const sidePeak=1-(i===2?.29:.22)*Math.exp(-.0035*(x-9)**2);
   const boundary=clamp((1-Math.abs(sz)/(r.depth*.5))/.16), apron=boundary*boundary*(3-2*boundary);
   const h=-.45+apron*(2.25+((r.a+(r.peak-r.a)*ridge)*sidePeak+erosion*4.8-chute*chute*.97+granular)*falloff);
   p.setY(j,h);
  }
  p.needsUpdate=true;g.computeVertexNormals();
  const n=g.attributes.normal;
  const base=col(r.base), snow=col(r.snow), fog=col(r.tint), lit=V(-.55,.66,-.23).normalize();
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j),h=p.getY(j);
   const N=V(n.getX(j),n.getY(j),n.getZ(j));
   let fac=fb(x*.49+.2*z,z*.8+.16*x);let detail=fb(x*.21+z*.21,z*.19-x*.16);
   let strata=ns(x*.31,z*.63+h*.39);
   let snowLine=clamp((N.y-.39)*1.56+detail*.75+(h/r.peak)*.16+fac*.26-.415);
   let snowShadow=clamp(N.dot(lit)*.56+.62);
   const rock=base.clone().multiplyScalar(.72+fac*.39+strata*.07);
   const ice=snow.clone().multiplyScalar((.78+snowShadow*.31)*(.89+fac*.19));
   const shade=(.83+.30*clamp(N.dot(lit)+.30)-.22*strata*(1-snowLine));
   const c=rock.lerp(ice,snowLine).multiplyScalar(shade);
   c.lerp(fog,clamp(r.fog+.16*(1-h/r.peak)));
   clear[3*j]=c.r;clear[3*j+1]=c.g;clear[3*j+2]=c.b;
   const altitude=(h-1.8)/(11.7-z);
   const band=clamp((altitude-.100-(i===2?.007:0))/.180);
   silhouette[j]=(.016+.66*band*band*(3-2*band))*(.87+.07*i);
  }
  const colors=new T.BufferAttribute(cols,3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('color',colors);mountainPalettes.push({clear,colors,silhouette});
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false}));
  m.name=['Far glaciated ranges','Middle snow ridge','Near cirque of rocky scree'][i];
  scene.add(m);buildLayers.push({mesh:m,phase:'mountain'});
  m.visible=false; // 纯星空版：隐藏远山。
 }

 // PBR snow: a fine displacement mesh with striated wind crust and microtexture.
 const snow=new T.PlaneGeometry(83,85,191,215);
 snow.rotateX(-PI/2);snow.translate(0,0,-21.8);
 const sp=snow.attributes.position;
 for(let i=0;i<sp.count;i++)sp.setY(i,groundHeight(sp.getX(i),sp.getZ(i)));
 sp.needsUpdate=true;snow.computeVertexNormals();
 const snowVP=new Float32Array(sp.count*3), snowReflectance=new Float32Array(sp.count*3), snowDark=new Float32Array(sp.count), sn=snow.attributes.normal, powder=col(0xe7f1fb), troughColor=col(0xb9cbe1);
 for(let i=0;i<sp.count;i++){
  const x=sp.getX(i),z=sp.getZ(i),v=fb(x*.41-z*.19,z*.53+x*.15), h=sp.getY(i);
  const glow=.87*sn.getX(i)-.56*sn.getZ(i), contact=Math.exp(-.8*(x*x+1.7*z*z));
  const vTone=clamp(.58+glow*.69+(v-.5)*.68+(h+.03)*.18-contact*.28);
  // Suppress the distant snow's ambient response without creating a hard spotlight edge.
  const xx=(x+.12)*.38, zz=(z-.42)*.47, r2=xx*xx+zz*zz;
  const spill=.11+.89*Math.exp(-r2*.83)/(1+r2*.41);
  const c=troughColor.clone().lerp(powder,vTone);
  snowReflectance[3*i]=c.r;snowReflectance[3*i+1]=c.g;snowReflectance[3*i+2]=c.b;snowDark[i]=spill;
 }
 const snowColors=new T.BufferAttribute(snowVP,3).setUsage(T.DynamicDrawUsage);
 snow.setAttribute('color',snowColors);
 const snowMat=new T.MeshStandardMaterial({color:0xe8f2ff,vertexColors:true,roughness:.91,metalness:0});
 snowMat.onBeforeCompile=sh=>{
  sh.uniforms.daylightAmount=litDial;
  sh.uniforms.skyVeil=veil;
  sh.uniforms.environmentNoise=environmentNoise;
  sh.vertexShader='varying vec3 gSnowWP;\n'+sh.vertexShader;
  sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngSnowWP=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader='varying vec3 gSnowWP;uniform float daylightAmount;uniform vec3 skyVeil;\n'+noiseGLSL+'\n'+sh.fragmentShader;
  sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 sp=gSnowWP.xz;
   float gran=fb(sp*2.8+.081);
   float broad=fb(sp*.73);
   float wind=sin(sp.x*.18+sp.y*3.9+broad*8.3+gran*.86)*(.58+.42*broad);
   float intr=fb(vec2(sp.x*.83+sp.y*.29,sp.y*1.27)*6.0);
   float contactT=smoothstep(-.06,1.,length((sp-vec2(-.08,.06))*vec2(.72,.95)));
   float basin=n2(vec2(sp.x*.28-sp.y*.1,sp.y*.53+sp.x*.17)+broad*2.1);
   float trough=.81+.19*smoothstep(.20,.76,basin);
   float sheet=.98+(broad-.43)*.21+(gran-.48)*.18+(intr-.5)*.095+.048*wind;
   diffuseColor.rgb*=vec3(.84+contactT*.16,.84+contactT*.16,.87+contactT*.13)*sheet*trough;
   vec2 warmArea=(sp-vec2(-.10,.55))*vec2(.41,.49);
   float warmR=dot(warmArea,warmArea);
   float snowLantern=exp(-warmR*.88)/(1.+warmR*.42)*(.35+.65*contactT)*(1.-.78*daylightAmount);
   diffuseColor.rgb+=vec3(.112,.077,.073)*snowLantern;
  `);
  sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float pix=max(length(dFdx(gSnowWP.xz)),length(dFdy(gSnowWP.xz)));
   float grains=smoothstep(.72,.97,n2(sp*171.))*(1.-smoothstep(.006,.026,pix));
   roughnessFactor=clamp(.80+(intr-.5)*.35-grains*.58,.25,1.);
  `);
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 dx=dFdx(gSnowWP),dy=dFdy(gSnowWP);
   float hs=broad*.13+gran*.062+intr*.022+wind*.014+grains*.004;
   vec3 dxv = cross(dFdy(-vViewPosition), normal);
   vec3 dyv = cross(normal, dFdx(-vViewPosition));
   float det=dot(dFdx(-vViewPosition),dxv);
   normal = normalize(abs(det)*normal-sign(det)*(dFdx(hs)*dxv+dFdy(hs)*dyv));
  `);
  sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float sparkle=pow(max(.0,sin(intr*974.8+normal.x*37.+normal.y*19.)),12.)*grains;
   totalEmissiveRadiance+=vec3(.068,.047,.047)*snowLantern*(.87+.20*gran+.12*wind);
   totalEmissiveRadiance+=vec3(.173,.119,.106)*sparkle*snowLantern;
  `);
  sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`
   float snowDepth=length(vViewPosition);
   float mist=1.-exp(-pow(max(0.,snowDepth-16.5)*.125,2.));
   float coldWisps=(fb(sp*.042+vec2(7.2,11.))-.50)*.13;
   float lowVeil=clamp(mist+coldWisps*mist*(1.-mist),0.,1.);
   vec3 hazeRGB=linearToOutputTexel(vec4(skyVeil,1.)).rgb;
   gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeRGB,lowVeil);
  `);
 };
 const snowMesh=new T.Mesh(snow,snowMat);snowMesh.name='Wind-sculpted crystal snow';
 scene.add(snowMesh);buildLayers.push({mesh:snowMesh,phase:'ground',color:col(0xb2c8e2)});
 snowMesh.visible=false; // 纯星空版：删除雪地地面。

 // Tree geometry batched, using a trunk and branching snow-capped whorls instead of billboards.
 const foliage={p:[],c:[]}, crust={p:[],c:[]}, bark={p:[],c:[]};
 function tri(buf,a,b,c,color){
  buf.p.push(...a,...b,...c);buf.c.push(color.r,color.g,color.b,color.r,color.g,color.b,color.r,color.g,color.b);
 }
 function taper(buf,a,b,r,rb,color,twist=0,facets=4){
  let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=Math.hypot(dx,dy,dz);if(h<.001)return;dx/=h;dy/=h;dz/=h;
  let ux=dz,uz=-dx,l=Math.hypot(ux,uz);if(l<.001){ux=1;uz=0;}else{ux/=l;uz/=l;}
  let vx=dy*uz,vy=dz*ux-dx*uz,vz=-dy*ux;
  const ring=(o,r,i)=>{const ang=twist+i/facets*TAU,s=Math.sin(ang)*r,c=Math.cos(ang)*r;return [o[0]+ux*c+vx*s,o[1]+vy*s,o[2]+uz*c+vz*s];};
  for(let j=0;j<facets;j++){const a0=ring(a,r,j),a1=ring(a,r,j+1),b0=ring(b,rb,j),b1=ring(b,rb,j+1);tri(buf,a0,a1,b0,color);if(rb>0)tri(buf,a1,b1,b0,color);}
 }
 const fc=[0x4b5c66,0x3b4c5b,0x42546a,0x536277,0x435366,0x4b5869,0x3b4d61].map(col),
 sc=[0x8dacc4,0x9ab6d2,0x97b2c9,0xa6bfd9,0x8faec8,0x95b2d0,0xb0c7de,0x9bb4c9].map(col),
 bc=[0x575764,0x505565,0x444f60,0x5d616d].map(col);
 const choose=(a)=>a[(rand()*a.length)|0];
 // A thin twig and many smaller interleaved sprays form the dark silhouette. Frost stays in short rounded clumps.
 function frost(p,theta,len,rise,fat,color,rings){
  const dx=Math.cos(theta), dz=Math.sin(theta);
  const c0=[p[0]-dx*len*.50,p[1]-rise*.24,p[2]-dz*len*.50], c2=[p[0]+dx*len*.57,p[1]-rise*.38,p[2]+dz*len*.57];
  const pole=j=>{const a=TAU*j/rings,w=.79+.2*hash(p[0]+j,p[2]);return [p[0]-Math.sin(a)*fat*dz*w,p[1]+Math.cos(a)*rise*w,p[2]+Math.sin(a)*fat*dx*w];};
  for(let i=0;i<rings;i++){const a=pole(i),b=pole(i+1);tri(crust,c0,b,a,color);tri(crust,c2,a,b,color);}
 }
 function fir(x,z,h,r,det){
  const distant=z<-17.5, frostFacets=distant?3:5;
  const y=groundHeight(x,z)-.036, lean=(rand()-.48)*r*.58, phi=rand()*TAU, fullness=.85+rand()*.27;
  taper(bark,[x,y,z],[x+lean,y+h,z],r*.047,0,choose(bc),0,5);
  const levels=det===2?15+((rand()*5)|0):9+((rand()*3)|0);
  const first=.07+.13*rand();
  for(let j=0;j<levels;j++){
   if(j>3&&j<levels-3&&rand()<.07)continue;
   const u=mix(first,.98,j/(levels-1))+(rand()-.5)*.055, a0=phi+j*2.34+rand()*.43, ct=det===2?4+((rand()*3)|0):4;
   for(let k=0;k<ct;k++){
    const a=a0+k/ct*TAU+(rand()-.5)*1.08, dx=Math.cos(a),dz=Math.sin(a);
    const l=r*fullness*Math.pow(1.08-u,.96)*(.47+rand()*1.12);
    const cy=y+h*u+(rand()-.5)*.12*h, cx=x+lean*u;
    const drop=l*(.12+rand()*.28);
    const b=[cx,cy,z],m=[cx+dx*l*.52,cy-drop*.56,z+dz*l*.52],e=[cx+dx*l,cy-drop,z+dz*l];
    taper(foliage,b,m,l*.13,l*.096,choose(fc),a*.53,3);
    taper(foliage,m,e,l*.096,0,choose(fc),a*.53,3);
    const fr=det===2?5:2;
    for(let f=0;f<fr;f++){
     const side=f%2===0?1:-1, fa=a+side*(.55+rand()*.64), v=(.20+f*(.68/fr)+rand()*.17), fl=l*(.30+rand()*.39)*(1-v*.45),y0=mix(b[1],e[1],v);
     const p0=[cx+dx*l*v,y0,z+dz*l*v],fx=Math.cos(fa),fz=Math.sin(fa);
     const p1=[p0[0]+fx*fl,y0+fl*(.04-rand()*.27),p0[2]+fz*fl];
     // Behind the first row, retain the main boughs and thin the small
     // sprays. Keep their random draws so treeline placement cannot shift.
     const radius=fl*(.16+rand()*.10),sprayColor=choose(fc);
     const showSpray=!distant||f%2===1||(f===fr-1&&(j+k)%2===0);
     if(showSpray)taper(foliage,p0,p1,radius,0,sprayColor,a,3);
     if(det===2){
      const na=fa-side*(.73+rand()*.5), ll=fl*(.29+rand()*.42), pick=.40+rand()*.46;
      const q=[mix(p0[0],p1[0],pick),mix(p0[1],p1[1],pick),mix(p0[2],p1[2],pick)];
      const tipY=q[1]-ll*(.20+rand()*.30), twigColor=choose(fc);
      if(!distant||(showSpray&&f===fr-1&&(j+k)%3===0)){
       taper(foliage,q,[q[0]+Math.cos(na)*ll,tipY,q[2]+Math.sin(na)*ll],ll*.15,0,twigColor,a,3);
      }
     }
     if(rand()<.47){
      const g=.37+rand()*.26;
      const length=fl*(.47+rand()*.50),width=fl*(.07+rand()*.065),snowColor=choose(sc);
      if(showSpray)frost([mix(p0[0],p1[0],g),mix(p0[1],p1[1],g)+fl*.085,mix(p0[2],p1[2],g)],fa,length,fl*.12,width,snowColor,frostFacets);
     }
    }
    if(rand()<.62){
     const r0=.34+rand()*.27;
     frost([cx+dx*l*r0,cy-drop*r0+l*.047,z+dz*l*r0],a,l*(.26+rand()*.21),l*.062,l*.091,choose(sc),frostFacets);
    }
   }
  }
 }
 // A broken treeline groups into hillsides rather than reading as a fence of evenly spaced spikes.
 for(let row=0;row<5;row++){
  const baseZ=[-12.9,-17.8,-23.9,-30.9,-37.0][row], step=[2.04,2.08,2.31,2.55,3.1][row], ct=[11,13,13,13,13][row];
  for(let i=-ct;i<=ct;i++){
   const x=i*step+(rand()-.5)*step*1.72, z=baseZ+(rand()-.5)*7.2+.72*Math.sin(i*.9);
   const central=x>-4.3-row*.42&&x<5.4+row*.38;
   if(central&&rand()>(row>=2?.40:0))continue;
   const skip=.15+.22*ns(x*.29+7,row*.81);
   if(rand()<skip)continue;
   const h=(1.32+rand()*1.9)+(row===0?1.09:1.40)+1.56*Math.pow(rand(),3.5);
   fir(x,z,h,h*(.173+rand()*.12),row<2?2:1);
  }
 }
 const bake=(buf)=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(buf.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(buf.c,3));
  g.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=sh=>{
   sh.uniforms.skyVeil=veil;
   sh.vertexShader='varying float veilHeight;\n'+sh.vertexShader;
   sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nveilHeight=(modelMatrix*vec4(position,1.)).y;');
   sh.fragmentShader='varying float veilHeight;uniform vec3 skyVeil;\n'+sh.fragmentShader;
   sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`
    float shroud=1.-exp(-pow(max(0.,length(vViewPosition)-15.5)*mix(.133,.094,smoothstep(.0,5.2,veilHeight)),2.));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(skyVeil,1.)).rgb,shroud);
   `);
  };
  const m=new T.Mesh(g,mat);
  scene.add(m);buildLayers.push({mesh:m,phase:'forest'});
  m.visible=false; // 纯星空版：隐藏远处林带。
 };
 bake(foliage);bake(crust);bake(bark);

 const key=new T.DirectionalLight(keyColor,nightKeyStrength);key.position.set(-9,9,-3.7);key.target.position.set(.2,0,0);
 scene.add(key,key.target);
 const hemi=new T.HemisphereLight(hemiColor,0x889ab0,nightHemiStrength);scene.add(hemi);
 const fill=new T.DirectionalLight(fillColor,nightFillStrength);fill.position.set(3.5,3,7);scene.add(fill);
 const warm=new T.PointLight(nightLanternColor,nightLanternStrength,5.1,2);warm.position.set(-.35,2.05,1.55);scene.add(warm);

 const snowG=new T.BufferGeometry(), snowP=[], seeds=[];
 // Add most flakes to the middle distance, where they cover fewer pixels.
 for(let i=0;i<2240;i++){
  const band=rand(),z=band<.17?5+rand()*5.5:band<.56?-4+10*rand():-36+32*rand();
  snowP.push((rand()-.5)*(12+Math.max(0,-z)*1.15),rand()*10,z);seeds.push(rand(),rand(),rand());
 }
 snowG.setAttribute('position',new T.Float32BufferAttribute(snowP,3));snowG.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
 const snowFlakes=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{time:{value:0},daylightAmount:litDial},
  vertexShader:`attribute vec3 seed;uniform float time;uniform float daylightAmount;
  varying vec4 paint;varying vec2 profile;
  void main(){
   vec3 p=position;float width=12.+max(0.,-p.z)*1.15;
   p.y=mod(p.y-time*(.22+seed.x*.60),10.)-.4;
   p.x+=.20*time*(.4+seed.x)+.26*sin(time*.32)+.30*sin(time*.72+seed.z*40.);
   p.z+=.20*sin(time*.47+seed.x*6.283);
   p.x=mod(p.x+width*.5,width)-width*.5;
   vec4 mv=modelViewMatrix*vec4(p,1.);float depth=-mv.z;
   vec3 v=(p-vec3(-.1,2.1,.4))*vec3(.30,.20,.38);
   float lit=exp(-dot(v,v)), blur=1.-smoothstep(1.,3.,depth);
   float edge=.14+.36*(1.-blur), size=seed.y*seed.y;
   profile=vec2(edge*edge,(seed.z-.5)*.30);
   vec3 color=mix(vec3(.65,.77,.91),vec3(.98,.92,.93),lit*(.65+.35*seed.z));
   float opacity=(.27+seed.x*.52)*exp(-depth*.026)*(1.-blur*.40);
   paint=vec4(mix(color,vec3(.90,.94,1.),daylightAmount),opacity*mix(.52+.48*lit,.74,daylightAmount));
   gl_PointSize=clamp((11.5+43.*size*size)/max(.75,depth),1.1,21.);
   gl_Position=projectionMatrix*mv;
  }`,
  fragmentShader:`varying vec4 paint;varying vec2 profile;
  void main(){
   vec2 p=(gl_PointCoord-.5)*2.;
   p.x+=profile.y*p.y;
   float coverage=1.-smoothstep(profile.x,.92,dot(p,p));
   gl_FragColor=vec4(paint.rgb,paint.a*coverage);
   #include <colorspace_fragment>
  }`
 });
 const flakes=new T.Points(snowG,snowFlakes);flakes.frustumCulled=false;flakes.renderOrder=12;scene.add(flakes);
 flakes.visible=false; // 纯星空版：关闭 3D 飘雪粒子（星空流星层保留）。
 const nightKey=col(keyColor), dayKey=col(0xfff1e4), nightFill=col(fillColor), dayFill=col(0xe4eaf0);
 const duskKey=col(0xffc6b2), duskFill=col(0xecd3d9), standardHemi=col(hemiColor), duskHemi=col(0xecd7dc);
 const nightForest=col(0x9ba8c5), dayForest=col(0xffffff);
 function updateWarm(t){warm.intensity=mix(nightLanternStrength,3.9,litDial.value)+.25*Math.sin(t*1.9)+.17*Math.sin(t*4.7);}
 function setDaylight(value){
  // 纯星空版：昼夜滑杆已移除，灯光/雾色固定为夜晚，忽略任何传入值。
  const u=0;
  if(u===currentDial)return;
  currentDial=u;
  const a=u*u*(3-2*u), twilight=Math.pow(Math.sin(u*PI),1.85);
  litDial.value=a;
  goldDial.value=twilight;
  veil.value.copy(midnight).lerp(daylight,a).lerp(sunset,twilight*.83);
  if(scene.background)scene.background.copy(nightBg).lerp(veil.value,a);
  scene.fog.color.copy(veil.value);
  scene.fog.density=mix(.0136,.010,a);
  key.color.copy(nightKey).lerp(dayKey,a).lerp(duskKey,twilight*.80);
  key.intensity=mix(nightKeyStrength,2.18,a);
  fill.color.copy(nightFill).lerp(dayFill,a).lerp(duskFill,twilight*.60);
  fill.intensity=mix(nightFillStrength,.64,a);
  hemi.color.copy(standardHemi).lerp(duskHemi,twilight*.56);
  hemi.intensity=mix(nightHemiStrength,1.76,a);
  warm.color.copy(nightLanternColor).lerp(dayLanternColor,a);
  updateWarm(lastTime);
  for(const {mesh,phase} of buildLayers){
   if(phase==='forest')mesh.material.color.copy(nightForest).lerp(dayForest,a);
  }
  const lightGain=mix(mountainNightGain,.94,a);
  // Lower mountain reaches keep vanishing into the same mist color at every slider position.
  for(const {clear,colors,silhouette} of mountainPalettes){
   const buf=colors.array, fR=veil.value.r,fG=veil.value.g,fB=veil.value.b;
   for(let j=0, k=0;j<silhouette.length;j++,k+=3){
    const through=silhouette[j]*(1-.12*twilight);
    buf[k]=mix(fR,clear[k]*lightGain,through);
    buf[k+1]=mix(fG,clear[k+1]*lightGain,through);
    buf[k+2]=mix(fB,clear[k+2]*lightGain,through);
   }
   colors.needsUpdate=true;
  }
  for(let j=0,k=0;j<snowDark.length;j++,k+=3){
   const s=mix(snowDark[j],.94,a);
   snowVP[k]=snowReflectance[k]*s*(1+.11*twilight);
   snowVP[k+1]=snowReflectance[k+1]*s*(1+.035*twilight);
   snowVP[k+2]=snowReflectance[k+2]*s*(1-.095*twilight);
  }
  snowColors.needsUpdate=true;
 }
 setDaylight(0);
 return {buildLayers,groundHeight,setDaylight,update(t){
  lastTime=t;
  sky.material.uniforms.time.value=t;
  snowFlakes.uniforms.time.value=t;
  updateWarm(t);
 }};
}
