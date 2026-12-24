// A grown Abies. Geometry and particle targets share the same branch surfaces.
export function makeFir(T,parent){
 const root=new T.Group();root.name='Snow-laden Abies';parent.add(root);
 const photoBoughs=[],photoCanopy=new Float32Array(4096);
 parent.userData.photoBoughs=photoBoughs;parent.userData.photoCanopy=photoCanopy;
 const pointScale={value:1}, mobile=globalThis.innerWidth>0&&innerWidth<680;
 const firGlowBrightness={value:1},firSaturation={value:1};
 const v=(x,y,z)=>new T.Vector3(x,y,z), UP=v(0,1,0), TAU=Math.PI*2;
 let seed=721961;
 const r=()=>{seed=(Math.imul(1664525,seed)+1013904223)|0;return (seed>>>0)/4294967296;};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const ease=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
 const color=x=>new T.Color(x);
 const blueNeedles=['#7aa6df','#8ab4e7','#99c1ee','#a6ccf3','#b2d6f7','#c0dff9','#d0e9fc','#dceefe'].map(color);
 const roseNeedles=['#d37caa','#e18bb3','#e997bb','#f3a5c7','#f7b0cf','#f9bcda','#fac8e1','#ffd6e9'].map(color);
 const blueSnow=['#a3bde0','#b7d0ec','#c9dff5','#d7e8fb','#e9f3ff'].map(color);
 const roseSnow=['#ca94b7','#daa5c4','#ebbad3','#f5c9e2','#fbe1ee'].map(color);
 const blueBark=color('#64799c'),roseBark=color('#aa7097'),wire=color('#7787a2');
 const swatch=(r,g,b)=>{const source=v(r,g,b);return {source,value:source.clone()};};
 const blueFamily={baseHue:200,hue:200,glassGrade:{value:0},glass:swatch(.30,.60,.95),dark:swatch(.55,.80,1.),light:swatch(.86,.96,1.),drift:swatch(.57,.78,1.)};
 const pinkFamily={baseHue:333,hue:333,glassGrade:{value:0},glass:swatch(.99,.38,.61),dark:swatch(.99,.49,.71),light:swatch(1.,.74,.88),drift:swatch(1.,.58,.80)};
 const firBlueHue={value:new T.Color()},firPinkHue={value:new T.Color()},firPaletteMode={value:new T.Vector2()};
 const firPaletteGrade={value:new T.Vector2()};
 const paletteUniforms={firBlueHue,firPinkHue,firPaletteMode,firSaturation};
 const lightColourGLSL=`
  float colourPeak(vec3 pigment){return max(pigment.r,max(pigment.g,pigment.b));}
  vec3 lightTint(vec3 pigment){return pigment/max(.001,colourPeak(pigment));}
  vec3 fitLightColour(vec3 pigment){return pigment/max(1.,colourPeak(pigment));}
 `;
 const tintGLSL=`
  uniform vec3 firBlueHue,firPinkHue;
  uniform vec2 firPaletteMode;
  uniform float firSaturation;
  vec3 firTint(vec3 pigment){
   bool rose=pigment.r>pigment.g;
   float mode=rose?firPaletteMode.y:firPaletteMode.x;
   if(mode==0.&&firSaturation==1.)return pigment;
   float peak=max(pigment.r,max(pigment.g,pigment.b));
   if(mode==2.)return vec3(peak*.035);
   float floorValue=min(pigment.r,min(pigment.g,pigment.b));
   float chroma=peak-floorValue;
   if(mode==1.){
    pigment=vec3(floorValue)+chroma*(rose?firPinkHue:firBlueHue);
   }
   if(firSaturation<=1.){
    float grey=dot(pigment,vec3(.2126,.7152,.0722));
    return mix(vec3(grey),pigment,firSaturation);
   }
   // Expand chroma without raising the peak or independently clipping channels.
   float low=min(floorValue,.025*peak);
   vec3 vivid=vec3(low)+(pigment-vec3(floorValue))*((peak-low)/max(chroma,.00001));
   float boost=firSaturation-1.;
   return chroma<.00001?pigment:mix(pigment,vivid,boost*(1.24-.24*boost));
  }`;
 const sections=[],targets=[],lights=[],balls=[];
 const pack=()=>({p:[],n:[],c:[]});
 const twigMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});
 const snowMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,side:T.DoubleSide});
 function styleBranches(material){
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,paletteUniforms);
   shader.vertexShader=tintGLSL+'\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   #ifdef USE_COLOR
    vColor.rgb=firTint(vColor.rgb);
   #endif
   `);
  };
 }
 styleBranches(twigMaterial);styleBranches(snowMaterial);
 const tr=new T.Mesh(new T.CylinderGeometry(.024,.148,5.42,13),new T.MeshStandardMaterial({color:'#53627e',roughness:.94}));root.add(tr);
 function tri(b,a,d,e,c,gain=1,normals){
  const n=d.clone().sub(a).cross(e.clone().sub(a));const length=n.length();
  if(length<1e-9)return;
  n.divideScalar(length);let j=0;
  for(const w of [a,d,e]){
   b.p.push(w.x,w.y,w.z);b.c.push(c.r*gain,c.g*gain,c.b*gain);
   const N=normals?.[j++]??n;b.n.push(N.x,N.y,N.z);
  }
 }
 function geometry(b,mat,parent){
  if(!b.p.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.computeBoundingSphere();
  const m=new T.Mesh(g,mat);parent.add(m);return m;
 }
 function beam(b,a,z,w1,w2,c,sides=4){
   const f=z.clone().sub(a).normalize(), s=f.clone().cross(Math.abs(f.y)>.91?v(1,0,0):UP).normalize();
   const u=s.clone().cross(f), p=[],q=[];
   for(let j=0;j<sides;j++){
    const h=j*TAU/sides, n=s.clone().multiplyScalar(Math.cos(h)).addScaledVector(u,Math.sin(h));
    p.push(a.clone().addScaledVector(n,w1));q.push(z.clone().addScaledVector(n,w2));
   }
   for(let j=0;j<sides;j++){const i=(j+1)%sides;tri(b,p[j],p[i],q[j],c,.72+.15*j);tri(b,q[j],p[i],q[i],c,.72+.15*j);}
 }
 function blade(b,base,tip,side,w,C,bright){
   const bend=base.clone().lerp(tip,.37);bend.y+=w*.87;
   const sw=tip.clone().sub(base).cross(side).cross(tip.clone().sub(base)).normalize().multiplyScalar(w);
   const a=bend.clone().add(sw), d=bend.clone().sub(sw);
   tri(b,base,a,tip,C,bright);tri(b,base,tip,d,C,bright*.81);
 }
 // Organic flattened powder lobes. Normals are continuous through the cap,
 // with a different slope around the skirt to simulate compacted underside.
 function cap(b,center,dir,len,width,depth,C){
  const side=v(-dir.z,0,dir.x), rings=[], wobble=[], M=9;
  for(let i=0;i<M;i++)wobble.push(.85+r()*.28);
  for(let k=0;k<3;k++){
   const R=[1,.70,.34][k], H=[-.07,.66,.95][k], pts=[];
   for(let i=0;i<M;i++){
    const a=TAU*i/M, x=Math.cos(a),z=Math.sin(a);
    const p=center.clone().addScaledVector(dir,x*len*R*wobble[i]).addScaledVector(side,z*width*R*wobble[i]);
    p.y+=depth*(H+(k===0?-.47*Math.max(0,Math.sin(i*2.3+r()*.6)): .04*(r()-.5))) - x*len*.12*R;
    const n=dir.clone().multiplyScalar(x*R*.62).addScaledVector(side,z*R).addScaledVector(UP,k===0?.24:k===1?.85:1.5).normalize();pts.push([p,n]);
   }rings.push(pts);
  }
  const F=(a,d,e,g)=>tri(b,a[0],d[0],e[0],C,g,[a[1],d[1],e[1]]);
  for(let k=0;k<2;k++)for(let i=0;i<M;i++){
   const j=(i+1)%M,A=rings[k],B=rings[k+1],shade=(k===0?.88:1.04)+r()*.10;
   F(A[i],B[i],A[j],shade);F(B[i],B[j],A[j],shade);
  }
  const z=[center.clone().addScaledVector(UP,depth*1.03),UP];
  for(let i=0;i<M;i++)F(rings[2][i],z,rings[2][(i+1)%M],1.08);
 }
 const spTemp=v(0,0,0),sa=v(0,0,0),sb=v(0,0,0);
 function sample(b,Y,amount,type,delay,angle,size){
   if(!b.p.length)return;
   const cumulative=new Float32Array(b.p.length/9);let total=0;
   for(let i=0,j=0;i<b.p.length;i+=9,j++){
    sa.set(b.p[i+3]-b.p[i],b.p[i+4]-b.p[i+1],b.p[i+5]-b.p[i+2]);sb.set(b.p[i+6]-b.p[i],b.p[i+7]-b.p[i+1],b.p[i+8]-b.p[i+2]);
    total+=sa.cross(sb).length();cumulative[j]=total;
   }
   for(let j=0;j<amount;j++){
    const dist=(j+.2+.6*r())*total/amount;
    let lo=0,hi=cumulative.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cumulative[m]<dist)lo=m+1;else hi=m;}
    const k=lo*9,u=Math.sqrt(r()),q=r(),a=1-u,b1=u*(1-q),c=u*q;
    spTemp.set(b.p[k]*a+b.p[k+3]*b1+b.p[k+6]*c,b.p[k+1]*a+b.p[k+4]*b1+b.p[k+7]*c+Y,b.p[k+2]*a+b.p[k+5]*b1+b.p[k+8]*c);
    targets.push({p:spTemp.clone(),type,c:v(b.c[k],b.c[k+1],b.c[k+2]),delay,angle,size,rand:r()});
   }
 }
 for(let band=0;band<16;band++){
  const meanY=.46+band*.31;
  const service=5.44, radius=.105+1.86*Math.pow(Math.max(.005,(service-meanY)/(service-.46)),.84);
  const n=band<5?10:band<10?8:band<13?7:5;
  // Chunk only two or three irregular primary limbs per draw call.
  for(let batch=0;batch<3;batch++){
   const Y=meanY+(r()-.5)*.16, grp=new T.Group();grp.matrixAutoUpdate=false;root.add(grp);
   const F=pack(),N=pack(),radial=batch*TAU/3+band*2.399;
   const a0=v(Math.cos(radial),0,Math.sin(radial));
   const delay=.035+.58*r();
   const sec={grp,Y,a0,radius,delay};sections.push(sec);
   for(let j=batch;j<n;j+=3){
    const rose=(band+j)%2===0;
    const needleColors=rose?roseNeedles:blueNeedles,snow=rose?roseSnow:blueSnow,bark=rose?roseBark:blueBark;
    const a=j*TAU/n+band*2.399+(r()-.5)*.64, dir=v(Math.cos(a),0,Math.sin(a)), side=v(-dir.z,0,dir.x);
    const len=radius*(.80+.35*r()), sag=len*(.12+.20*r()), high=(r()-.5)*.21;
    const bias=(r()-.50)*.24*len,hump=(r()-.38)*.15;
    const axis=k=>dir.clone().multiplyScalar(len*k).addScaledVector(side,k*k*bias).add(v(0,high-sag*Math.sin(k*1.95)+k*k*len*hump,0));
    // Actual limb centreline points for photograph hangers, in pivot-local
    // coordinates; this doesn't advance the procedural generator.
    for(const k of [.52,.69,.82,.93])photoBoughs.push(axis(k).add(v(0,Y,0)));
    for(let k=0;k<7;k++)beam(F,axis(k/7),axis((k+1)/7),len*(.026-.0031*k),Math.max(.0014,len*(.023-.0031*k)),bark,4);
    function sprig(a0,e1,shade,depth){
      const f=e1.clone().sub(a0).normalize(), ort=f.clone().cross(UP).normalize(), span=a0.distanceTo(e1);
      const curve=k=>a0.clone().lerp(e1,k).addScaledVector(UP,-Math.sin(k*2.64)*span*.19);
      beam(F,a0,curve(.5),.011*len,.0065*len,bark,3);beam(F,curve(.5),e1,.0065*len,.0015,bark,3);
      const needles=Math.ceil((depth?(mobile?11:15):(mobile?6:9))+span*(mobile?19:27));
      for(let k=0;k<needles;k++){
       const q=(k+.12+.74*r())/needles, turn=k*2.39996+r()*.38, P=curve(q);
       const flag=.9+.3*r(), needleLen=(.055+.074*Math.sqrt(len))*(.48+.75*Math.sin(q*3.4+.18))*flag;
       const E=P.clone().addScaledVector(f,needleLen*(.42+.41*r())).addScaledVector(ort,Math.sin(turn)*needleLen*.88).addScaledVector(UP,Math.cos(turn)*needleLen*.52);
       const G=Math.min(needleColors.length-1,shade+Math.floor(r()*3)+(Math.cos(turn)>.42?1:0)+(q>.79?1:0));
       blade(F,P,E,ort,(.0064+.0022*len)*(.70+.54*r()),needleColors[G],.86+.44*r());
      }
      if(depth&&span>.125){
       for(const k of (mobile?[.39,.68]:[.34,.63,.80])){
        const P=curve(k), handed=r()>.48?1:-1;
        const Q=P.clone().addScaledVector(f,span*(.23+.25*r())).addScaledVector(ort,span*handed*(.34+.18*r())).addScaledVector(UP,-span*(.04+.23*r()));
        sprig(P,Q,Math.min(shade+1,4),0);
       }
      }
      return curve;
    }
    const fan=len>.6?12:9, bandShade=Math.floor(r()*4);
    for(let i=0;i<fan;i++){
     const t=.11+i/fan*.89, d=i%2?1:-1, A=axis(t);
     const W=len*(.14+.24*Math.sin(t*Math.PI*.93))*(.73+r()*.37);
     const B=A.clone().addScaledVector(dir,len*(.19+.19*r())*(1-t*.7)).addScaledVector(side,d*W);
     B.y+=len*(-.14-.10*t+.20*r());
     const q=sprig(A,B,bandShade,!mobile||i%2===0);
     if(t>.43)for(const k of [.54,.78,.91])photoBoughs.push(q(k).add(v(0,Y,0)));
     if(len>.26&&i>2&&r()<.59){
      const v0=q(.39+r()*.42);v0.y+=.047+.024*len;
      const nrm=B.clone().sub(A).setY(0).normalize(), LL=(.067+.14*r())*Math.sqrt(len), colorPick=snow[1+Math.floor(r()*4)];
      cap(N,v0,nrm,LL,LL*(.30+.26*r()),(.021+.051*r())*Math.sqrt(len),colorPick);
      if(r()>.52)cap(N,v0.clone().addScaledVector(nrm,LL*.76).add(v((r()-.5)*.044,-.016,0)),nrm,LL*.68,LL*.33,LL*.31,snow[2+Math.floor(r()*3)]);
     }
    }
    sprig(axis(.49),axis(1.10),bandShade,true);
    if(len>.3){
     const z=axis(.52+.28*r());z.y+=.060+.021*len;
     cap(N,z,dir,len*(.14+.10*r()),len*(.041+.04*r()),.040+.032*len,snow[2+Math.floor(r()*3)]);
    }
    const nLig=band<10?5:3;
    for(let i=0;i<nLig;i++){
     const t=.44+.54*r(), p=axis(t).addScaledVector(side,(r()-.5)*len*.43); p.y+=(r()-.37)*.14*len+.055;
     lights.push({p,sec,w:r(),seed:r(),main:false});
    }
    // Visible light clusters trace irregular living tips, not an ideal cone.
    // Place them just above the needle plane so the dense branches do not
    // hide the warm fairy lights that define the scene's contrast.
    for(let k=0;k<(len>.66?4:2);k++){
     const t=.81+.24*r(), p=axis(t).addScaledVector(side,(r()-.5)*len*.52);
     p.y+=.088+.086*r()+.024*len;
     lights.push({p,sec,w:.36+.64*r(),seed:r(),main:k===0&&(j+band)%3===0});
    }
    if((j+band*5)%4===2&&len>.42&&band>0){
     const A=axis(.97+r()*.09);A.addScaledVector(side,(r()-.5)*.22*len);
     balls.push({p:A.clone().add(v(0,Y-.090,0)),sec,rad:.063+.041*len+r()*.075,seed:r(),a,style:r()});
    }
   }
   // Conservative radius map for the photo fitting pass. Metadata only:
   // sampling existing geometry never changes the procedural random stream.
   for(const a of [F.p,N.p])for(let i=0;i<a.length;i+=3){
    const h=Math.floor((Y+a[i+1])/5.8*64);if(h<0||h>=64)continue;
    const phi=Math.atan2(a[i],a[i+2]),angle=Math.floor((phi<0?phi+TAU:phi)*64/TAU)%64;
    const idx=h*64+angle;photoCanopy[idx]=Math.max(photoCanopy[idx],Math.hypot(a[i],a[i+2]));
   }
   sec.twig=geometry(F,twigMaterial,grp);sec.snow=geometry(N,snowMaterial,grp);
   sample(F,Y,mobile?61:101,0,delay,radial,radius);
   sample(N,Y,mobile?32:56,1,delay,radial,radius);
  }
 }
 // At rest, draw each material once. The animated pieces reference distinct
 // draw ranges in those same GPU buffers and retain their own culling bounds.
 function batchBranches(key,material){
  const names=['position','normal','color'];
  const count=sections.reduce((sum,section)=>sum+(section[key]?.geometry.attributes.position.count??0),0);
  const combined=new T.BufferGeometry();
  for(const name of names)combined.setAttribute(name,new T.BufferAttribute(new Float32Array(count*3),3));
  const bounds=new T.Sphere(),position=combined.attributes.position.array;
  let start=0;
  for(const section of sections){
   const part=section[key];if(!part)continue;
   const g=part.geometry,length=g.attributes.position.count;
   for(const name of names){
    const attribute=combined.attributes[name];
    attribute.array.set(g.attributes[name].array,start*3);
    g.setAttribute(name,attribute);
   }
   const end=start+length;
   for(let i=start*3+1;i<end*3;i+=3)position[i]+=section.Y;
   g.setDrawRange(start,length);
   g.boundingSphere.center.y+=section.Y;
   g.boundingSphere.radius+=1e-6;
   bounds.union(g.boundingSphere);
   part.position.y=-section.Y;
   start=end;
  }
  combined.boundingSphere=bounds;
  const batch=new T.Mesh(combined,material);root.add(batch);return batch;
 }
 const twigBatch=batchBranches('twig',twigMaterial),snowBatch=batchBranches('snow',snowMaterial);
 // One slim silk-coated strand, dipping gently into the branch envelope.
 const cable=pack();
 const wireAt=t=>{
  const y=.73+t*4.12 + .055*Math.sin(t*71), a=t*TAU*5.1+.59;
  const radius=(.15+1.82*Math.pow(Math.max(.005,(5.44-y)/4.98),.83))*(1.035+.13*Math.cos(t*TAU*15));
  return v(Math.cos(a)*radius,y,Math.sin(a)*radius);
 };
 for(let i=0;i<392;i++)beam(cable,wireAt(i/392),wireAt((i+1)/392),.009,.009,wire,5);
 const strand=geometry(cable,new T.MeshStandardMaterial({vertexColors:true,roughness:.83,metalness:.13,emissive:0x45546b,emissiveIntensity:.20,transparent:true,opacity:1,depthWrite:false}),root);
 styleBranches(strand.material);
 for(let i=0;i<116;i++){const p=wireAt((i+.4*r())/116);p.y+=.013;lights.push({p,sec:null,w:r(),seed:r(),main:i%5===0});}
 // Put sample positions of the lights into the same dissolving field.
 for(const d of lights){const p=d.p.clone();p.y+=d.sec?.Y??0;targets.push({p,type:2,c:v(1,.50,.17),delay:d.sec?.delay??.45,angle:Math.atan2(p.z,p.x),size:Math.hypot(p.x,p.z),rand:d.seed});}
 // Procedural colored glass reflections. View-dependent sky and snow reflected
 // against dark branches, with Fresnel and softened warm light glints.
 const reflection=new T.ShaderMaterial({transparent:true,depthWrite:true,uniforms:{glassHue:{value:v(1,1,1)},tintStrength:{value:0},orbitLight:{value:0},firGlassGrade:{value:0},firGlowBrightness},
 vertexShader:`varying vec3 N;varying vec3 P;varying vec3 W;void main(){vec4 p=modelViewMatrix*vec4(position,1.);P=p.xyz;W=(modelMatrix*vec4(position,1.)).xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`
 varying vec3 N;varying vec3 P;varying vec3 W;uniform vec3 glassHue;uniform float tintStrength,orbitLight,firGlowBrightness,firGlassGrade;
 ${lightColourGLSL}
 float h(vec2 p){return fract(sin(dot(p,vec2(113.31,198.23)))*43843.4);}
 void main(){
  vec3 n=normalize(N),eye=normalize(-P),d=reflect(-eye,n);
  float f=pow(1.-max(0.,dot(n,eye)),2.5);
  vec3 cold=mix(vec3(.035,.061,.061),vec3(.65,.69,.68),smoothstep(-.20,.77,d.y));
  float trees=cos(d.x*45.+sin(d.y*11.)*3.)*.5+.5;
  cold*=1.-.56*pow(trees,4.)*smoothstep(.37,.86,abs(d.z))*(1.-smoothstep(-.2,.53,d.y));
  cold+=vec3(.29,.34,.34)*(1.-smoothstep(-.81,-.28,d.y));
  vec2 q=d.xy*vec2(38.,28.)+floor(W.xy*2.)*.71,cell=floor(q),u=fract(q)-.5;
  float glint=exp(-dot(u,u)*115.)*step(.78,h(cell))*(1.-smoothstep(.23,.86,abs(d.y)));
  float key=pow(max(0.,dot(d,normalize(vec3(-.57,.59,.65)))),29.0);
  float top=exp(-abs(d.y-.61-d.x*.16)*22.0)*pow(max(d.z,0.),3.);
  vec3 silver=mix(cold,vec3(.59,.65,.69),f*.38);
  vec3 enamel=glassHue*(.34+silver*.81)+silver*.19*f;
 vec3 c=mix(silver,enamel,tintStrength)+mix(vec3(.82,.91,1.),vec3(.97,.95,1.),tintStrength)*(glint*.68+key*.71)
   +mix(vec3(.69,.78,.87),vec3(.75,.80,.91),tintStrength)*top*(.90-.28*tintStrength);
 // Keep a little body colour even on the unlit side of the glass.
 c+=mix(vec3(.20,.24,.29),glassHue*.54,tintStrength)*(.52+.28*f);
 c+=vec3(.46,.52,.56)*(.16*pow(f,2.)+.05*pow(max(d.y,0.),3.));
 vec3 colouredLight=mix(vec3(.60,.72,.84),glassHue,tintStrength);
 c+=orbitLight*firGlowBrightness*(colouredLight*(.19+.19*f+.43*key)+vec3(.18,.19,.24)*glint);
 if(firGlassGrade>0.){
  // Save nearly white reflections for the small specular peaks.
  float whiteGlint=.075+.43*max(key,glint)+.10*top;
  vec3 tinted=min(1.,colourPeak(c))*mix(lightTint(glassHue),vec3(1.),whiteGlint);
  c=mix(fitLightColour(c),tinted,firGlassGrade);
 }
  gl_FragColor=vec4(c,.73+.25*f+.09*key);
  #include <colorspace_fragment>
 }`});
 const christmasGlass=[reflection,...[blueFamily,pinkFamily].map(family=>{
  const m=reflection.clone();m.uniforms.glassHue=family.glass;m.uniforms.tintStrength.value=.95;
  m.uniforms.firGlowBrightness=firGlowBrightness;m.uniforms.firGlassGrade=family.glassGrade;return m;
 })];
 const ballsG=new T.Group();root.add(ballsG);
 function ornamentTexture(type){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  const glow=x.createRadialGradient(128,128,8,128,128,128);
  glow.addColorStop(0,'rgba(255,196,222,.34)');
  glow.addColorStop(.46,'rgba(255,122,182,.10)');
  glow.addColorStop(1,'rgba(255,122,182,0)');
  x.fillStyle=glow;x.fillRect(0,0,256,256);
  if(type==='star'){
   x.translate(128,128);x.beginPath();
   for(let i=0;i<10;i++){
    const a=-Math.PI/2+i*Math.PI/5,rr=i%2?56:104,px=Math.cos(a)*rr,py=Math.sin(a)*rr;
    i?x.lineTo(px,py):x.moveTo(px,py);
   }
   x.closePath();
   x.fillStyle='rgba(255,188,218,.58)';x.fill();
   x.strokeStyle='rgba(255,238,247,.95)';x.lineWidth=10;x.lineJoin='round';x.stroke();
   x.setTransform(1,0,0,1,0,0);
  }else{
   x.beginPath();x.arc(128,128,92,0,TAU);x.fillStyle='rgba(255,150,196,.62)';x.fill();
   x.globalCompositeOperation='destination-out';
   x.beginPath();x.arc(170,112,80,0,TAU);x.fill();
   x.globalCompositeOperation='source-over';
   x.strokeStyle='rgba(255,235,245,.82)';x.lineWidth=8;
   x.beginPath();x.arc(128,128,92,0,TAU);x.stroke();
  }
  for(let i=0;i<28;i++){
   const a=Math.random()*TAU,rr=30+Math.random()*80;
   x.fillStyle='rgba(255,236,246,'+(0.25+Math.random()*.45).toFixed(2)+')';
   x.beginPath();x.arc(128+Math.cos(a)*rr,128+Math.sin(a)*rr,1.2+Math.random()*2.2,0,TAU);x.fill();
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
 }
 const starOrnamentTex=ornamentTexture('star'),moonOrnamentTex=ornamentTexture('moon');
 const starOrnamentMat=new T.SpriteMaterial({map:starOrnamentTex,transparent:true,opacity:.94,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 const moonOrnamentMat=new T.SpriteMaterial({map:moonOrnamentTex,transparent:true,opacity:.94,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 for(const d of balls){
  const g=new T.Group();
  const sprite=new T.Sprite(starOrnamentMat);
  sprite.scale.set(1.36,1.36,1);g.add(sprite);ballsG.add(g);d.g=g;d.sprite=sprite;
 }
 function shadeSwatch(swatch,hueChanged,saturation,hue,blackScale){
  const {source,value}=swatch;
  const peak=Math.max(source.x,source.y,source.z);
  if(blackScale){value.setScalar(peak*blackScale);return;}
  const floorValue=Math.min(source.x,source.y,source.z),chroma=peak-floorValue;
  value.copy(source);
  if(hueChanged){
   value.set(floorValue+chroma*hue.r,floorValue+chroma*hue.g,floorValue+chroma*hue.b);
  }
  if(saturation===1)return;
  if(saturation<1){
   const grey=.2126*value.x+.7152*value.y+.0722*value.z;
   value.set(lerp(grey,value.x,saturation),lerp(grey,value.y,saturation),lerp(grey,value.z,saturation));
  }else if(chroma>=.00001){
   const low=Math.min(floorValue,.025*peak),scale=(peak-low)/chroma,boost=saturation-1;
   const strength=boost*(1.24-.24*boost);
   value.set(lerp(value.x,low+(value.x-floorValue)*scale,strength),
    lerp(value.y,low+(value.y-floorValue)*scale,strength),lerp(value.z,low+(value.z-floorValue)*scale,strength));
  }
 }
 function updateFamily(family,value,linearHue){
  if(Number.isFinite(value))family.hue=Math.max(0,Math.min(360,Math.round(value)));
  const changed=family.hue!==family.baseHue,black=family.hue===360;
  linearHue.setHSL(family.hue/360,1,.5,T.SRGBColorSpace);
  const screenHue=linearHue.getRGB({r:0,g:0,b:0},T.SRGBColorSpace);
  const sat=firSaturation.value,boost=Math.max(0,sat-1);
  shadeSwatch(family.glass,changed,sat,linearHue,black?.035:0);
  for(const sample of [family.dark,family.light,family.drift])shadeSwatch(sample,changed,sat,screenHue,black?.16:0);
  // Keep authored black depth and silver-like reflections; colours retain their hue through bright glints.
  family.glassGrade.value=black?0:Math.max(1-sat,changed?.44:0,boost*(1.24-.24*boost));
  return black?2:Number(changed);
 }
 function setStyle({blueHue,pinkHue,saturation,glowBrightness}={}){
  if(Number.isFinite(glowBrightness))firGlowBrightness.value=Math.max(0,Math.min(160,Math.round(glowBrightness)))*.01;
  if(!Number.isFinite(blueHue)&&!Number.isFinite(pinkHue)&&!Number.isFinite(saturation))return;
  if(Number.isFinite(saturation))firSaturation.value=Math.max(0,Math.min(200,Math.round(saturation)))*.01;
  firPaletteMode.value.set(updateFamily(blueFamily,blueHue,firBlueHue.value),updateFamily(pinkFamily,pinkHue,firPinkHue.value));
  firPaletteGrade.value.set(blueFamily.glassGrade.value,pinkFamily.glassGrade.value);
 }
 const starGroup=new T.Group();starGroup.position.set(0,5.51,0);root.add(starGroup);
 const starShape=new T.Shape();
 for(let i=0;i<16;i++){
  const a=Math.PI*.5+i*Math.PI/8, l=i%2?.080:(i%4===0?.304:.195);
  i?starShape.lineTo(Math.cos(a)*l,Math.sin(a)*l):starShape.moveTo(Math.cos(a)*l,Math.sin(a)*l);
 }
 starShape.closePath();
 const starGeo=new T.ExtrudeGeometry(starShape,{depth:.026,bevelEnabled:true,bevelSize:.009,bevelThickness:.015,bevelSegments:2,steps:1});
 const starMat=new T.MeshStandardMaterial({color:'#ffd99a',metalness:.38,roughness:.46,emissive:'#9d6d2c',emissiveIntensity:.32});
 const star=new T.Mesh(starGeo,starMat);starGroup.add(star);
 const starCross=new T.Mesh(starGeo,starMat);starCross.rotation.y=Math.PI*.5;starGroup.add(starCross);
 const starGlowCanvas=document.createElement('canvas');
 starGlowCanvas.width=starGlowCanvas.height=256;
 const starGlowCtx=starGlowCanvas.getContext('2d');
 const starGlowGradient=starGlowCtx.createRadialGradient(128,128,0,128,128,128);
 starGlowGradient.addColorStop(0,'rgba(255,246,214,.34)');
 starGlowGradient.addColorStop(.15,'rgba(255,210,105,.22)');
 starGlowGradient.addColorStop(.42,'rgba(255,170,50,.08)');
 starGlowGradient.addColorStop(1,'rgba(255,170,30,0)');
 starGlowCtx.fillStyle=starGlowGradient;starGlowCtx.fillRect(0,0,256,256);
 const starGlowTexture=new T.CanvasTexture(starGlowCanvas);starGlowTexture.colorSpace=T.SRGBColorSpace;
 const starGlow=new T.Sprite(new T.SpriteMaterial({map:starGlowTexture,color:0xffd45e,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 starGlow.scale.set(1.45,1.45,1);starGroup.add(starGlow);

 // A few warm-white glass cores anchor the brightest haloes to the
 // branches; the halo still stays soft and depth-tested, never a billboard.
 let coreCount=0;
 for(const lamp of lights) if(lamp.main)lamp.coreSlot=coreCount++;
 const cores=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
   new T.MeshBasicMaterial({color:'#fff4de',toneMapped:false}),coreCount);
 cores.name='Amber fairy-light envelopes';
 cores.frustumCulled=false;cores.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(cores);
 const coreTransform=new T.Object3D();
 const GlowG=new T.BufferGeometry();
 const glowPos=new Float32Array((lights.length+1)*3),glowData=new Float32Array((lights.length+1)*3);
 for(let i=0;i<lights.length;i++){
  const d=lights[i],k=i*3;
  glowData[k]=(.66+1.44*d.w)*(d.main?1.45:1.0);
  glowData[k+2]=d.main?.40:.09;
 }
 glowData[lights.length*3]=1.80;glowData[lights.length*3+2]=.38;
 GlowG.setAttribute('position',new T.BufferAttribute(glowPos,3).setUsage(T.DynamicDrawUsage));
 GlowG.setAttribute('aData',new T.BufferAttribute(glowData,3).setUsage(T.DynamicDrawUsage));
 const glowMat=new T.ShaderMaterial({uniforms:{pointScale},transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
 vertexShader:`attribute vec3 aData;varying vec2 D;uniform float pointScale;
 void main(){D=aData.yz;
 if(D.x==0.){gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;return;}
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_PointSize=clamp(aData.x*pointScale*120./max(1.,-p.z),1.,86.);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec2 D;
 void main(){vec2 p=gl_PointCoord*2.-1.;float rr=dot(p,p);float r=sqrt(rr);
 float core=exp(-rr*43.),halo=exp(-rr*14.)*.16+exp(-rr*7.5)*.055;
 float spike=(exp(-abs(p.x)*92.-abs(p.y)*6.4)+exp(-abs(p.y)*92.-abs(p.x)*6.4))*(.035+.13*D.y);
 vec3 pin=vec3(1.,.98,.92)*exp(-rr*98.)*(.25+.34*D.y);
 vec3 c=vec3(.66,.82,1.)*halo+vec3(1.,.95,.83)*(1.14*core+spike)+pin;
 gl_FragColor=vec4(c,(1.-smoothstep(.73,1.,r))*D.x);}`});
 const glow=new T.Points(GlowG,glowMat);glow.name='Selective bulb halos';glow.frustumCulled=false;root.add(glow);
 const particleG=new T.BufferGeometry(), pPos=[], pC=[], pData=[];
 for(const d of targets){pPos.push(d.p.x,d.p.y,d.p.z);pC.push(d.c.x,d.c.y,d.c.z);pData.push(d.rand,d.delay,d.angle,d.type);}
 particleG.setAttribute('position',new T.Float32BufferAttribute(pPos,3));
 particleG.setAttribute('aColor',new T.Float32BufferAttribute(pC,3));particleG.setAttribute('aData',new T.Float32BufferAttribute(pData,4));
 const U={time:{value:0},open:{value:0},formed:{value:1},orbitalScale:{value:1},turnRate:{value:.34},orbitPhase:{value:0},pointScale,firGlowBrightness,firPaletteGrade,...paletteUniforms,
  firBluePearlDark:blueFamily.dark,firBluePearlLight:blueFamily.light,firPinkPearlDark:pinkFamily.dark,firPinkPearlLight:pinkFamily.light,
  firBlueDrift:blueFamily.drift,firPinkDrift:pinkFamily.drift};
 const detachedOrbit=`
 vec3 orbitAt(vec3 source,float J,float detach){
   float phase=orbitPhase;
   float angle=atan(source.z,source.x)+detach*(1.5+2.4*J+phase*(.61+.51*J));
   float radius=(length(source.xz)+detach*(.52+J*2.55))*mix(1.,orbitalScale,detach);
   float y=source.y+detach*((J-.35)*1.55+.12*sin(time*.8+J*18.));
   return vec3(cos(angle)*radius,y,sin(angle)*radius);
 }`;

 const ParticleMat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,toneMapped:false,
 blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
 blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
 vertexShader:`
 attribute vec3 aColor;attribute vec4 aData;
 uniform float time,open,formed,pointScale,orbitalScale,turnRate,orbitPhase;
 uniform vec3 firBluePearlDark,firBluePearlLight,firPinkPearlDark,firPinkPearlLight;
 uniform vec2 firPaletteGrade;
 varying vec3 C;varying vec4 P;varying float R,grade;
 ${tintGLSL}
 ${detachedOrbit}
 void main(){
 float J=aData.x,d=aData.y,A=aData.z,type=aData.w,h=clamp(position.y/5.6,0.,1.);
 float build=smoothstep(.18+h*.48,.53+h*.42,formed);
 float detach=smoothstep(d*.59,d*.59+.49,open);
 float rem=smoothstep(.60,.98,build);
 float loose=max((1.-rem)*smoothstep(.001,.085,formed),smoothstep(.01,.31,detach));
 float lamp=step(1.5,type),powder=step(.5,type)-lamp;
 // Thin the same dispersed points every frame. Fully transparent points need no rasterization.
 float sampleKey=fract(sin(dot(aData.xyz,vec3(12.9898,78.233,37.719)))*43758.5453);
 float scattered=smoothstep(.31,.95,open)*smoothstep(.20,.90,formed);
 float skipBand=step(.89,sampleKey)*(1.-step(.92,sampleKey));
 float quiet=mix(1.,.88*step(.48,sampleKey)*(1.-skipBand),scattered);
 // Leave more space between the beads once the carousel is fully open.
 quiet*=mix(1.,step(.49,sampleKey),smoothstep(.94,1.,open));
 float bead=smoothstep(.035,.42,detach);
 float opacity=quiet*loose*mix(.40+.48*J+.08*lamp,.97+.15*J,bead);
 if(opacity==0.){C=vec3(0.);P=vec4(0.);R=.88;grade=0.;gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;return;}
 float phi=A+J*6.32+time*.35,rad=1.2+3.2*J+sin(h*8.5)*.31;
 vec3 from=vec3(cos(phi)*rad,position.y+1.4+3.4*J,sin(phi)*rad);
 vec3 goal=position;goal.y+=(1.-build)*sin(time*1.7+J*157.)*.21;
 vec3 p=mix(from,goal,build);
 vec3 away=orbitAt(position,J,detach);
 p=mix(p,away,detach);
 float pearl=smoothstep(.22,.91,J);
 vec3 ice=mix(firBluePearlDark,firBluePearlLight,pearl);
 vec3 rose=mix(firPinkPearlDark,firPinkPearlLight,pearl);
 float roseBead=step(.70,sampleKey);
 vec3 enamel=mix(ice,rose,roseBead);
 grade=mix(firPaletteGrade.x,firPaletteGrade.y,roseBead);
 C=enamel;
 if(bead<1.){
  vec3 material=mix(sqrt(max(firTint(aColor),vec3(0.)))*.80+vec3(.14,.21,.28),vec3(.91,.96,1.),lamp);
  C=mix(material,enamel,bead);
 }
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float size=(.15+lamp*.34+powder*.09+J*.18+detach*.43)*103.*pointScale/max(1.,-mv.z);
 float diameter=clamp(size*mix(1.,1.14,bead),mix(1.25,3.2,bead),mix(23.,26.,bead));
 float sprite=min(${mobile?'23.':'25.'},diameter*mix(1.,${mobile?'1.04':'1.07'},bead));
 R=.88*diameter/sprite;
 P=vec4(opacity,bead,.81+.19*sin(time*1.6+J*527.),sprite);
 gl_PointSize=sprite;
 gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`
 varying vec3 C;varying vec4 P;varying float R,grade;uniform float firGlowBrightness;
 ${lightColourGLSL}
 void main(){
  vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);
  float dust=0.;
  if(P.y<1.){
   float dustScale=.88/R,dustD=d*dustScale*dustScale;
   dust=P.x*P.z*exp(-dustD*6.)*(1.-smoothstep(.58,1.,dustD));
  }
  if(P.y==0.){gl_FragColor=vec4(C*dust,dust);return;}
  float r=sqrt(d),aa=min(.27,.90/P.w);
  float bodyRadius=R*mix(1.,.43,P.y);
  float edge=1.-smoothstep(bodyRadius-aa,bodyRadius+aa,r);
  vec2 uv=q/bodyRadius;float disk=dot(uv,uv);
  vec3 n=vec3(uv,sqrt(max(0.,1.-disk)));
  float light=clamp(dot(n,vec3(-.43,-.46,.776)),0.,1.);
  vec3 enamel=C*(.54+.46*light);
  float pin=exp(-disk*4.2);
  float shine=max(.94*pow(light,16.),.88*pin);
  vec3 pinTint=grade>0.?mix(vec3(1.),lightTint(C),.63*grade):vec3(1.);
  enamel=mix(enamel,pinTint,min(1.,shine*(.34+.66*firGlowBrightness)));
  float body=min(1.,P.x*edge*(.81+.19*P.z));
  // A soft bright pin and a wider coloured falloff share the same point sprite.
  float glowGain=firGlowBrightness/(.78+.22*firGlowBrightness);
  float falloff=exp(-d*2.6)*(1.-smoothstep(.68,1.,r));
  vec3 halo=mix(C*C,C,.62)*(.87*falloff);
  vec3 emission=(halo+mix(C,pinTint,.74)*(.22*pin))*(P.x*P.y*glowGain);
  vec3 lightColour=mix(C*dust,enamel*body,P.y)+emission;
  gl_FragColor=vec4(grade>0.?fitLightColour(lightColour):lightColour,mix(dust,body,P.y));
 }`});
 const particles=new T.Points(particleG,ParticleMat);particles.frustumCulled=false;particles.name='Surface-sampled fir, powder and gold';root.add(particles);
 // Sprays of small light travel past the branches of a stationary
 // assembled tree. These are independent world-space trajectories, not
 // a spinning model or a painted circle. Fixed time also freezes them.
 const driftG=new T.BufferGeometry();
 const driftBase=mobile?246:420,driftExtra=mobile?52:104,driftN=driftBase+driftExtra,driftSeed=[];
 let noiseSeed=632191;
 const dr=()=>{noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)|0;return (noiseSeed>>>0)/4294967296;};
 for(let i=0;i<driftBase;i++)driftSeed.push(i/(driftBase-1),dr(),dr(),dr());
 for(let i=0;i<driftExtra;i++)driftSeed.push((i+.5)/driftExtra,dr(),dr(),dr());
 driftG.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(driftN*3),3));
 driftG.setAttribute('aFlow',new T.Float32BufferAttribute(driftSeed,4));
 const driftMat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`
  attribute vec4 aFlow;uniform float time,open,formed,pointScale;varying vec3 light;
  void main(){
   float J=aFlow.y, K=aFlow.z, A=aFlow.w;
   // Outer arcs stay readable beside the branch silhouette; tighter arcs
   // weave in and out of real needles. Sparse moving pockets avoid a ribbon.
   float outer=step(.53,K);
   float packet=step(.942,K);
   float h0=fract(aFlow.x+time*(.043+J*.033+outer*.017));
   float head=7.2+time*.84;
   float trail=pow(J,1.37);
   float h=mix(h0,.45+.12*sin(time*.44)-.185*trail+.105*(A-.5),packet);
   float lane=floor(K*4.)/4.;
   float angle=mix(h*(17.5+J*3.7)+time*(.57+J*.18-outer*.12)+6.283*lane+1.12*(A-.5),head-1.37*trail+.24*(A-.5),packet);
   float canopy=.22+1.80*pow(max(.007,1.-h),.80);
   float rad=canopy*(1.03+.15*J)+mix(.09,.55,outer)+.27*outer*A+.14*sin(h*14.+K*7.+time);
   vec3 world=vec3(cos(angle)*rad,.30+h*5.06+(.18+.13*outer)*sin(angle+K*3.)+.32*outer*(A-.5),sin(angle)*rad);
   float wave=mix(.53+.47*pow(.5+.5*sin(h*21.+K*5.-time*1.3),2.),1.48-.36*trail,packet);
   float twinkle=.62+.38*pow(.5+.5*sin(A*87.+time*(1.+K)),2.);
   float enabled=smoothstep(.83,.99,formed)*(1.-smoothstep(.035,.43,open));
   light=vec3(enabled*twinkle*wave*smoothstep(0.,.079,h)*(1.-smoothstep(.88,1.,h)),.68+.40*A,K);
   if(light.x==0.){gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;return;}
   vec4 mv=modelViewMatrix*vec4(world,1.);
   gl_PointSize=clamp((.30+.45*J+.33*step(.943,A)+packet*(.28-.12*trail))*${mobile?'141.':'145.'}*pointScale/max(1.,-mv.z),1.6,${mobile?'20.7':'21.3'});
   gl_Position=projectionMatrix*mv;
  }`,
  fragmentShader:`
   varying vec3 light;uniform vec3 firBlueDrift,firPinkDrift;uniform float open;
   uniform vec2 firPaletteGrade;
   ${lightColourGLSL}
   void main(){
    vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);
    float rose=smoothstep(.46,.54,light.z),grade=mix(firPaletteGrade.x,firPaletteGrade.y,rose);
    vec3 tint=mix(firBlueDrift,firPinkDrift,rose);
    vec3 peak=grade>0.?mix(vec3(1.),lightTint(tint),.63*grade):vec3(.99,.98,1.);
    vec3 core=mix(tint,peak,.68)*1.28*exp(-d*12.);
    float driftGlow=mix(1.12,1.40,smoothstep(.035,.28,open));
    vec3 glow=tint*driftGlow*(exp(-d*5.)*.31+exp(-d*3.1)*.044);
    float glint=step(.97,light.z)*(exp(-abs(p.x)*38.-abs(p.y)*7.)+exp(-abs(p.y)*38.-abs(p.x)*7.));
    vec3 pinTint=grade>0.?peak:vec3(.98,.99,1.);
    vec3 glintTint=grade>0.?peak:vec3(.78,.88,1.);
    vec3 pin=pinTint*exp(-d*35.)*mix(.29,.56,smoothstep(.76,1.06,light.y));
    vec3 lightColour=(core+glow+glintTint*glint*.15+pin)*light.y;
    gl_FragColor=vec4(grade>0.?fitLightColour(lightColour):lightColour,(1.-smoothstep(.51,1.,d))*light.x);
   }`});
 const driftPoints=new T.Points(driftG,driftMat);driftPoints.frustumCulled=false;driftPoints.name='Gold flows around stationary tree';root.add(driftPoints);
 // Two restrained, temporary light filaments accompany the falling snow.
 // They are separate from, and markedly dimmer than, the area-sampled
 // canopy/micro-lights; they dissolve before the physical tree is complete.
 const trails=new T.Group();root.add(trails);
 const trailMat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`attribute vec2 aK; uniform float formed,time; varying vec2 K;
  void main(){
   float h=aK.x, side=aK.y;
   float Y=.47+5.0*h, rr=(.20+1.83*pow(max(.006,1.-h),.82))*(1.06+.085*sin(h*26.+time));
   float a=h*27.+time*.69+side*2.75;
   vec3 p=vec3(cos(a)*rr, Y+.17*sin(a*1.15+side*2.), sin(a)*rr);
   float front=smoothstep(.10,.91,formed)*1.25;
   float tail=max(0.,front-.62);
   float spread=smoothstep(tail,tail+.13,h)*(1.-smoothstep(front-.16,front,h));
   K=vec2(spread*smoothstep(.14,.35,formed)*(1.-smoothstep(.77,.985,formed)),side);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`varying vec2 K; void main(){ gl_FragColor=vec4(vec3(.68,.84,1.),K.x*mix(.35,.22,K.y)); }`});
 for(let j=0;j<2;j++){
  const g=new T.BufferGeometry(), pk=[];
  for(let i=0;i<256;i++)pk.push(i/255,j);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(256*3),3));
  g.setAttribute('aK',new T.Float32BufferAttribute(pk,2));
  const mark=new T.Line(g,trailMat);mark.frustumCulled=false;trails.add(mark);
 }
 // Wish-style particle tree: three point-sprite size tiers rendered by a
 // custom fragment shader. All sizes are perspective scaled in physical
 // drawing-buffer pixels, with the browser DPR capped at 2.
 const WISH_N=40000;
 const wishGeo=new T.BufferGeometry();
 const wishPos=new Float32Array(WISH_N*3);
 const wishSeed=new Float32Array(WISH_N*4);
 const wishMove=new Float32Array(WISH_N*4);
 let wishSeedState=913734;
 const wr=()=>{wishSeedState=(Math.imul(1664525,wishSeedState)+1013904223)|0;return (wishSeedState>>>0)/4294967296;};
 const WISH_H=5.18,WISH_Y0=.28;
 for(let i=0;i<WISH_N-1;i++){
  const h=Math.pow(wr(),1.00);
  const cone=.11+2.10*Math.pow(Math.max(.004,1-h),.84);
  const spiral=wr()<.62;
  let angle,radius;
  if(spiral){
   const arm=Math.floor(wr()*3);
   angle=h*TAU*3.8+arm*TAU/3+(wr()-.5)*.18;
   radius=cone*(.78+.22*wr());
  }else{
   angle=wr()*TAU;
   radius=cone*(.22+.78*Math.pow(wr(),.56));
  }
  const boughWave=.075*Math.sin(h*TAU*5.6+angle*2.0);
  radius=Math.max(.035,radius+boughWave*(.25+.75*(1-h)));
  const y=WISH_Y0+h*WISH_H-.04*(1-h)*Math.abs(Math.sin(angle*3.0+h*11.0));
  const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
  const tierRoll=wr();
  const layer=tierRoll<.022?2:(tierRoll<.175?1:0);
  let size;
  if(layer===2)size=.180+.140*wr();
  else if(layer===1)size=.120+.100*wr();
  else size=.070+.070*wr();
  const tintRoll=wr();
  let tint;
  if(layer===2)tint=tintRoll<.24?1:(tintRoll<.60?2:(tintRoll<.84?3:0));
  else if(layer===1)tint=tintRoll<.46?0:(tintRoll<.72?1:(tintRoll<.91?2:3));
  else tint=tintRoll<.60?0:(tintRoll<.88?1:(tintRoll<.96?3:2));
  wishPos.set([x,y,z],i*3);
  wishSeed.set([wr(),layer,size,tint],i*4);
  wishMove.set([wr()*TAU,.22+Math.sqrt(wr())*3.05,.04+wr()*.20,spiral?1:0],i*4);
 }
 const topIndex=WISH_N-1;
 wishPos.set([0,5.53,0],topIndex*3);
 wishSeed.set([.91,2,.180,0],topIndex*4);
 wishMove.set([0,.18,0,0],topIndex*4);
 wishGeo.setAttribute('position',new T.BufferAttribute(wishPos,3));
 wishGeo.setAttribute('aSeed',new T.BufferAttribute(wishSeed,4));
 wishGeo.setAttribute('aMove',new T.BufferAttribute(wishMove,4));
 const wishUniforms={
  uTime:{value:0},uForm:{value:0},uOpen:{value:0},uOrbit:{value:0},
  uPixelRatio:{value:Math.min(2,globalThis.devicePixelRatio||1)},
  uBufferHeight:{value:Math.round((globalThis.innerHeight||720)*Math.min(2,globalThis.devicePixelRatio||1))}
 };
 const wishMat=new T.ShaderMaterial({
  uniforms:wishUniforms,
  transparent:true,
  depthWrite:false,
  blending:T.AdditiveBlending,
  toneMapped:false,
  vertexShader:`
   attribute vec4 aSeed;
   attribute vec4 aMove;
   uniform float uTime,uForm,uOpen,uOrbit,uBufferHeight,uPixelRatio;
   varying vec3 vColor;
   varying float vAlpha,vLayer,vTwinkle,vGlow,vDepth,vOpen,vRnd;
   vec3 wishPalette(float tint,float rnd){
    vec3 deepPink=vec3(1.0,.58,.78);
    vec3 pink=vec3(1.0,.70,.86);
    vec3 lightPink=vec3(1.0,.86,.93);
    float pick=fract(tint*.73+rnd*.29);
    vec3 base=mix(deepPink,pink,step(.28,pick));
    return mix(base,lightPink,step(.72,pick));
   }
   void main(){
    float rnd=aSeed.x;
    vRnd=rnd;
    vLayer=aSeed.y;
    float size=aSeed.z;
    float tint=aSeed.w;
    float h=clamp(position.y/5.46,0.,1.);
    float delay=.05+h*.56+aMove.z*.24;
    float build=smoothstep(delay,delay+.38,uForm);
    float startAngle=aMove.x+(1.-build)*(2.1+h*5.4);
    float startRadius=aMove.y*(.86+.14*sin(uTime*.42+rnd*37.));
    vec3 base=vec3(cos(startAngle)*startRadius,.075+.055*sin(rnd*41.+uTime*.72),sin(startAngle)*startRadius);
    vec3 p=mix(base,position,build);
    float spin=(1.-build)*(1.65+h*3.6);
    float cs=cos(spin),sn=sin(spin);
    p.xz=mat2(cs,-sn,sn,cs)*p.xz;
    p.x+=build*.014*sin(uTime*.72+rnd*43.);
    p.z+=build*.014*cos(uTime*.61+rnd*31.);
    float detach=smoothstep(.03,.82,uOpen);
    vOpen=detach;
    float swirl=(1.-build)*aMove.w;
    float orbitAngle=atan(p.z,p.x)+detach*(.75+2.1*rnd)+detach*uOrbit*(.82+.30*rnd);
    float sourceRadius=length(p.xz);
    float shellPick=fract(rnd*5.77+.19);
    float outerShell=3.60+2.70*pow(fract(rnd*17.31+.13),.58);
    float photoShell=2.60+1.30*fract(rnd*3.37+.29);
    float targetRadius=mix(photoShell,outerShell,step(.34,shellPick));
    float targetY=2.40+(fract(rnd*9.17+.41)-.5)*8.00;
    float orbitRadius=mix(sourceRadius,targetRadius,detach);
    p.x=cos(orbitAngle)*orbitRadius;
    p.z=sin(orbitAngle)*orbitRadius;
    p.y=mix(p.y,targetY,detach)+detach*.18*sin(uTime*.9+rnd*24.);
    float burst=sin(detach*3.14159265);
    float burstRadius=burst*(.18+.42*rnd);
    p.x+=cos(orbitAngle)*burstRadius;
    p.z+=sin(orbitAngle)*burstRadius;
    p.y+=burst*(rnd-.5)*.52;
    float twinkleSpeed=.75+2.6*rnd;
    vTwinkle=.72+.28*pow(.5+.5*sin(uTime*twinkleSpeed+rnd*61.),2.0);
    vAlpha=build*vTwinkle;
    vAlpha*=mix(1.,.82,smoothstep(.38,1.,uOpen));
    vAlpha*=mix(.59,1.,uOpen)*.85*(1.-.16*smoothstep(.48,1.,h));
    vGlow=clamp(max(swirl*.95,detach*(.10+.26*aMove.w)),0.,1.0);
    if(uForm<=.001||vAlpha<.012){
     gl_Position=vec4(2.,2.,2.,1.);
     gl_PointSize=1.;
     vColor=vec3(0.);
     return;
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vDepth=clamp((-mv.z-7.0)/7.5,0.,1.);
    float projectionScale=projectionMatrix[1][1]*uBufferHeight*.5;
    float upperScale=mix(1.,.85,smoothstep(.52,1.,h));
    float perspectiveSize=size*11.5*upperScale*mix(1.,1.45,detach)*projectionScale/max(.1,-mv.z);
    float maxSize=mix(1944.,6336.,step(1.5,vLayer))*uPixelRatio;
    gl_PointSize=clamp(perspectiveSize,1.15,maxSize);
    gl_Position=projectionMatrix*mv;
    vColor=mix(wishPalette(tint,rnd),vec3(1.,.82,.90),clamp(vGlow*.06,0.,.10));
   }`,
  fragmentShader:`
   precision highp float;
   uniform float uOpen;
   varying vec3 vColor;
   varying float vAlpha,vLayer,vTwinkle,vGlow,vDepth,vOpen,vRnd;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float r=length(q);
    if(r>1.)discard;
    float core=pow(max(0.,1.-r),10.);
    float halo=pow(max(0.,1.-r),3.0);
    float x=abs(q.x),y=abs(q.y);
    float starMask=step(.34,vRnd);
    float rayX=exp(-y*20.)*pow(max(0.,1.-x),3.2);
    float rayY=exp(-x*20.)*pow(max(0.,1.-y),3.2);
    float rays=(rayX+rayY)*starMask;
    float alpha;
    if(vLayer<.5){
     alpha=halo*.006+core*.024+rays*.002;
    }else if(vLayer<1.5){
     alpha=halo*.009+core*.034+rays*.005;
    }else{
     alpha=halo*.012+core*.044+rays*.012;
    }
    alpha*=mix(1.,.60,vDepth);
    alpha*=vAlpha*(.76+.24*vTwinkle);
    alpha*=1.+vGlow*.020;
    alpha*=mix(1.,.95,uOpen);
    if(alpha<.004)discard;
    vec3 color=mix(vColor,vec3(1.),clamp(core*.82,0.,1.));
    color=mix(color,vec3(1.,.56,.78),vOpen*.12);
    gl_FragColor=vec4(color,alpha);
   }`
 });
 const wishPoints=new T.Points(wishGeo,wishMat);
 wishPoints.frustumCulled=false;
 wishPoints.name='Three-tier diamond particle Christmas tree';
 root.add(wishPoints);

 // 三十颗左右绕树缓慢运行的大星芒，使用独立点精灵但共享 DPR/时间 uniform。
 const ORBIT_STAR_N=30;
 const orbitStarGeo=new T.BufferGeometry();
 const orbitStarPos=new Float32Array(ORBIT_STAR_N*3);
 const orbitStarData=new Float32Array(ORBIT_STAR_N*4);
 const orbitStarMotion=new Float32Array(ORBIT_STAR_N*4);
 for(let i=0;i<ORBIT_STAR_N;i++){
  const h=.06+.90*wr();
  const y=.42+h*5.02;
  const cone=.11+1.86*Math.pow(Math.max(.004,1-h),.82);
  const radius=cone+1.05+.85*wr();
  orbitStarData.set([wr()*TAU,radius,y,22.50+18.00*wr()],i*4);
  orbitStarMotion.set([.035+.070*wr(),.75+1.55*wr(),wr()*TAU,.04+wr()*.08],i*4);
 }
 orbitStarGeo.setAttribute('position',new T.BufferAttribute(orbitStarPos,3));
 orbitStarGeo.setAttribute('aStar',new T.BufferAttribute(orbitStarData,4));
 orbitStarGeo.setAttribute('aMotion',new T.BufferAttribute(orbitStarMotion,4));
 const orbitStarMat=new T.ShaderMaterial({
  uniforms:wishUniforms,
  transparent:true,
  depthWrite:false,
  blending:T.AdditiveBlending,
  toneMapped:false,
  vertexShader:`
   attribute vec4 aStar;
   attribute vec4 aMotion;
   uniform float uTime,uForm,uOpen,uBufferHeight,uPixelRatio;
   varying float vAlpha,vRand;
   void main(){
    float formIn=smoothstep(.20,.92,uForm);
    float scatterFade=1.-smoothstep(.02,.46,uOpen);
    float visible=formIn*scatterFade;
    float twinkle=.58+.42*pow(.5+.5*sin(uTime*(.85+aMotion.y)+aMotion.z),2.0);
    vAlpha=visible*twinkle;
    vRand=fract(aStar.x/6.28318);
    if(visible<.012){
     gl_Position=vec4(2.,2.,2.,1.);
     gl_PointSize=1.;
     return;
    }
    float angle=aStar.x+uTime*aMotion.x;
    float radius=aStar.y+.10*sin(uTime*.48+aMotion.z);
    vec3 p=vec3(cos(angle)*radius,aStar.z+.08*sin(uTime*.72+aMotion.z),sin(angle)*radius);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float projectionScale=projectionMatrix[1][1]*uBufferHeight*.5;
    gl_PointSize=clamp(aStar.w*projectionScale/max(.1,-mv.z),40.,6000.*uPixelRatio);
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   precision highp float;
   varying float vAlpha,vRand;
   float starRay(vec2 q,float sharpness){
    float x=abs(q.x),y=abs(q.y);
    return exp(-y*sharpness)*pow(max(0.,1.-x),2.0)+exp(-x*sharpness)*pow(max(0.,1.-y),2.0);
   }
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float r=length(q);
    if(r>1.)discard;
    float diamond=abs(q.x)+abs(q.y);
    float core=pow(max(0.,1.-diamond*1.06),12.);
    float rays=starRay(q,52.);
    float alpha=(core*.16+rays*.028)*vAlpha;
    if(alpha<.004)discard;
    vec3 body=mix(vec3(1.,.66,.80),vec3(1.),step(.55,vRand));
    vec3 color=mix(body,vec3(1.),clamp(core*.9,0.,1.));
    gl_FragColor=vec4(color,alpha);
   }`
 });
 const orbitStars=new T.Points(orbitStarGeo,orbitStarMat);
 orbitStars.frustumCulled=false;
 orbitStars.name='Thirty pink orbit starbursts';
 root.add(orbitStars);

 const BASE_RADIUS=5.15;
 const baseGeo=new T.CircleGeometry(BASE_RADIUS,160);
 const baseMat=new T.ShaderMaterial({
  uniforms:wishUniforms,
  transparent:true,
  depthWrite:false,
  blending:T.AdditiveBlending,
  toneMapped:false,
  vertexShader:`varying vec2 vBase;void main(){vBase=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 vBase;uniform float uTime,uForm,uOpen;
   void main(){
    float d=length(vBase)/5.15;
    if(d>1.)discard;
    float formIn=smoothstep(.05,.82,uForm);
    float scatterFade=1.-smoothstep(.06,.58,uOpen);
    float halo=pow(max(0.,1.-d),4.2)*.095;
    float ringA=exp(-pow((d-.34)*92.,2.))*.18;
    float ringB=exp(-pow((d-.48)*128.,2.))*.12;
    float expanding=0.;
    for(int i=0;i<4;i++){
     float p=fract(uTime*.155+float(i)*.25);
     float radius=.08+p*.88;
     float width=mix(.017,.004,p);
     float line=exp(-pow((d-radius)/width,2.));
     float envelope=smoothstep(0.,.10,p)*(1.-smoothstep(.62,1.,p));
     expanding+=line*envelope*.32;
    }
    vec3 pinkDeep=vec3(1.,.58,.76);
    vec3 pinkPale=vec3(1.,.82,.91);
    vec3 c=mix(pinkDeep,pinkPale,smoothstep(.35,1.,d));
    float a=(halo+ringA+ringB+expanding)*formIn*scatterFade;
    gl_FragColor=vec4(c*a,a);
   }`
 });
 const baseDisc=new T.Mesh(baseGeo,baseMat);
 baseDisc.rotation.x=-Math.PI/2;
 baseDisc.position.y=.055;
 baseDisc.renderOrder=-1;
 root.add(baseDisc);

 // 由树底螺旋上升并接入树顶星的金色闪烁灯带。
 const RIBBON_N=520;
 const ribbonPositions=new Float32Array(RIBBON_N*3);
 const ribbonLamps=new Float32Array(RIBBON_N*4);
 for(let i=0;i<RIBBON_N;i++){
  const h=i/(RIBBON_N-1);
  const angle=h*TAU*4.18+.18;
  const cone=.105+1.88*Math.pow(Math.max(.004,1-h),.84);
  const radius=cone*.94+.025;
  const y=WISH_Y0+h*WISH_H+.018*Math.sin(h*TAU*18.);
  ribbonPositions.set([Math.cos(angle)*radius,y,Math.sin(angle)*radius],i*3);
  ribbonLamps.set([h,wr(),.220+.130*wr(),wr()],i*4);
 }
 const ribbonGeo=new T.BufferGeometry();
 ribbonGeo.setAttribute('position',new T.BufferAttribute(ribbonPositions,3));
 ribbonGeo.setAttribute('aLamp',new T.BufferAttribute(ribbonLamps,4));
 const ribbonLineGeo=new T.BufferGeometry();
 ribbonLineGeo.setAttribute('position',new T.BufferAttribute(ribbonPositions,3));
 const ribbonLineMat=new T.LineBasicMaterial({color:0xffd96a,linewidth:3,transparent:true,opacity:.30,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 const ribbonLine=new T.Line(ribbonLineGeo,ribbonLineMat);
 ribbonLine.frustumCulled=false;
 ribbonLine.name='Golden spiral light wire';
 root.add(ribbonLine);
 const ribbonMat=new T.ShaderMaterial({
  uniforms:wishUniforms,
  transparent:true,
  depthWrite:false,
  blending:T.AdditiveBlending,
  toneMapped:false,
  vertexShader:`
   attribute vec4 aLamp;
   uniform float uTime,uForm,uOpen,uBufferHeight,uPixelRatio;
   varying float vAlpha,vFlow,vTwinkle,vHeight;
   void main(){
    float h=aLamp.x;
    vHeight=h;
    float reveal=smoothstep(0.,.96,uForm);
    float build=smoothstep(h-.075,h+.035,reveal);
    float scatterFade=1.-smoothstep(.04,.48,uOpen);
    vAlpha=build*scatterFade;
    vFlow=pow(.5+.5*sin(h*48.-uTime*5.4+aLamp.w*6.28318),9.);
    vTwinkle=.58+.42*sin(uTime*(1.2+aLamp.y*2.5)+aLamp.w*31.);
    vec4 mv=modelViewMatrix*vec4(position,1.);
    float projectionScale=projectionMatrix[1][1]*uBufferHeight*.5;
    float topDim=mix(1.,.82,smoothstep(.50,1.,h));
    float pointSize=aLamp.z*(1.25+2.20*vFlow)*topDim*projectionScale/max(.1,-mv.z);
    gl_PointSize=clamp(pointSize,1.2,96.*uPixelRatio);
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   precision highp float;
   varying float vAlpha,vFlow,vTwinkle,vHeight;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float r=length(q);
    if(r>1.)discard;
    float core=pow(max(0.,1.-r),10.);
    float halo=pow(max(0.,1.-r),4.5);
    float topDim=1.-.18*smoothstep(.50,1.,vHeight);
    float alpha=(.20*halo+.62*core+.30*vFlow*core)*vTwinkle*vAlpha*topDim;
    if(alpha<.003)discard;
    vec3 color=mix(vec3(1.,.56,.12),vec3(1.,.92,.46),core+.35*vFlow);
    gl_FragColor=vec4(color,alpha);
   }`
 });
 const lightRibbon=new T.Points(ribbonGeo,ribbonMat);
 lightRibbon.frustumCulled=false;
 lightRibbon.name='Twinkling golden spiral ribbon';
 root.add(lightRibbon);

 const tmp=v(0,0,0);
 let lastOpen,lastFormation;
 function update(t,open,formation,{orbitalScale=1,turnRate=.34,orbitPhase=t*turnRate}={}){
  const o=Math.max(0,Math.min(1,open)),f=Math.max(0,Math.min(1,formation));
  const poseChanged=o!==lastOpen||f!==lastFormation;
  U.time.value=t;U.open.value=o;U.formed.value=f;
  U.orbitalScale.value=orbitalScale;U.turnRate.value=turnRate;U.orbitPhase.value=orbitPhase;
  particles.visible=f<.9999||o>.001;trails.visible=false;driftPoints.visible=false; // 纯星空版：关闭树周漂浮雪粒/光流与临时轨迹。
  const cableFill=ease(.64,.99,f)*(1-ease(.07,.50,o));
  const starFill=ease(.79,.998,f)*(1-ease(.46,.75,o));
  if(poseChanged){
   // The pivot handles tree rotation. These local transforms only change during formation or detachment.
   lastOpen=o;lastFormation=f;
   const assembled=o===0&&f===1;
   twigBatch.visible=snowBatch.visible=assembled;
   const trunk=ease(.30,.84,f)*(1-ease(.35,.76,o));
   tr.visible=trunk>.002;tr.scale.set(trunk,trunk,trunk);tr.position.y=2.65*trunk-.06;
   for(const d of sections){
    const q=ease(d.delay*.60,d.delay*.60+.29,o);
    const y=d.Y/5.6, inF=ease(.335+y*.42,.65+y*.32,f);
    d.grp.scale.setScalar(inF*(1-q));
    d.grp.visible=!assembled&&d.grp.scale.x>.007;
    d.grp.position.copy(d.a0).multiplyScalar(q*.68);d.grp.position.y=d.Y+q*.29;
    d.grp.rotation.set(q*(.19+.4*d.delay),q*(d.delay-.22)*.46,q*(d.delay-.50)*.71);
    d.grp.updateMatrix();
   }
   strand.visible=cableFill>.005;strand.material.opacity=cableFill*.87;
   starGroup.visible=starFill>.01;starGroup.scale.setScalar(starFill);
   for(const glass of christmasGlass)glass.uniforms.orbitLight.value=ease(.22,.86,o);
   glow.visible=cableFill>0||starFill>0||sections.some(d=>d.grp.scale.x>.01);
   for(let i=0;i<lights.length;i++){
    const d=lights[i];tmp.copy(d.p);
    if(d.sec)tmp.applyMatrix4(d.sec.grp.matrix);
    tmp.toArray(glowPos,i*3);
   }
   tmp.copy(starGroup.position);tmp.z+=.041;tmp.toArray(glowPos,lights.length*3);
   GlowG.attributes.position.needsUpdate=true;
  }
  for(let i=0;i<balls.length;i++){
   const d=balls[i], g=d.g, q=ease(.16+d.seed*.12,.72+d.seed*.22,o);
   const ready=ease(.42+d.p.y*.065,.60+d.p.y*.069,f);
   const aa=d.a+q*(orbitPhase*(.76+d.seed*.38)+d.seed*.65+1.2), rr=(2.0+.70*d.seed+d.p.y*.19)*orbitalScale;
   tmp.copy(d.p);
   g.position.set(lerp(tmp.x,Math.cos(aa)*rr,q),lerp(tmp.y+.021*Math.sin(t*1.4+d.seed*82),.62+d.p.y*.86+.18*Math.sin(t+8*d.seed),q),lerp(tmp.z,Math.sin(aa)*rr,q));
   const detachedSize=1-.44*ease(.3,.92,q);
   g.visible=ready>.015;g.scale.setScalar(d.rad*1.75*ready*detachedSize);g.rotation.set(.10*Math.sin(t*.81+d.seed*78),0,.16*Math.sin(t*1.1+d.seed*43));
  }
  cores.visible=o<.90&&f>.45;
  wishUniforms.uTime.value=t;
  wishUniforms.uForm.value=f;
  wishUniforms.uOpen.value=o;
  wishUniforms.uOrbit.value=orbitPhase;
  wishPoints.visible=f>.002;
  baseDisc.visible=f>.002&&o<.50;
  orbitStars.visible=f>.002&&o<.56;
  const ribbonFade=1-ease(.04,.48,o);
  lightRibbon.visible=f>.002&&o<.48;
  ribbonLine.visible=lightRibbon.visible;
  ribbonLine.material.opacity=.28*f*ribbonFade;
  particles.visible=false;
  driftPoints.visible=false;
  trails.visible=false;
  glow.visible=false;
  cores.visible=false;
  starGlow.material.opacity=starFill*(.16+.05*Math.sin(t*2.15));
  starGlow.scale.setScalar(1.40+.09*Math.sin(t*1.63));
  if(!poseChanged&&!glow.visible&&!cores.visible)return;
  let coreMatricesChanged=false;
  for(let i=0;i<lights.length;i++){
   const d=lights[i],k=i*3;
   const lit=d.sec?ease(.01,.50,d.sec.grp.scale.x):cableFill;
   const pulse=.5+.5*Math.sin(t*(.73+d.seed*2.1)+d.seed*TAU*9);
   const alpha=lit*(.66+.34*pulse)*(.66+.33*d.w);
   glowData[k+1]=alpha;
   if(d.coreSlot!==undefined){
    const size=.0105+.0105*d.w;
    const scale=Math.max(.00001,size*ease(.03,.48,alpha));
    if(poseChanged||scale!==d.coreScale){
     d.coreScale=scale;
     coreTransform.position.fromArray(glowPos,k);
     coreTransform.scale.setScalar(scale);
     coreTransform.updateMatrix();
     cores.setMatrixAt(d.coreSlot,coreTransform.matrix);
     coreMatricesChanged=true;
    }
   }
  }
  glowData[lights.length*3+1]=starFill*.84;
  if(coreMatricesChanged)cores.instanceMatrix.needsUpdate=true;
  if(glow.visible)GlowG.attributes.aData.needsUpdate=true;
  // 粒子彩球版：旧枝叶、雪层、灯线和表面采样点全部退场，只保留彩球、树顶星与新粒子树。
  wishUniforms.uTime.value=t;
  wishUniforms.uForm.value=f;
  wishUniforms.uOpen.value=o;
  const wishCanvas=globalThis.document?.getElementById?.('scene');
  if(wishCanvas&&wishCanvas.height)wishUniforms.uBufferHeight.value=wishCanvas.height;
  wishUniforms.uPixelRatio.value=Math.min(2,globalThis.devicePixelRatio||1);
  const wishVisible=f>.002;
  wishPoints.visible=wishVisible;
  baseDisc.visible=f>.002&&o<.50;
  orbitStars.visible=f>.002&&o<.56;
  lightRibbon.visible=f>.002&&o<.48;
  ribbonLine.visible=lightRibbon.visible;
  ribbonLine.material.opacity=.28*f*ribbonFade;
  twigBatch.visible=false;
  snowBatch.visible=false;
  for(const section of sections)section.grp.visible=false;
  tr.visible=false;
  strand.visible=false;
  particles.visible=false;
  driftPoints.visible=false;
  trails.visible=false;
  glow.visible=false;
  cores.visible=false;
 }
 update(0,0,1);
 return {root,pointScale,update,setStyle};
}
