// All geometry is generated here. +X points towards the curled front runners.
export function createSleighSequence(T, scene, camera, options={}) {
 const group=new T.Group(), rig=new T.Group(), frost=new T.Group(); scene.add(group); group.add(rig,frost);
 group.name='Sleigh / lens snow'; rig.name='Saint Nicholas, carved touring sleigh'; group.visible=false;
 const clamp=x=>Math.max(0,Math.min(1,x)), smooth=(a,b,t)=>{let x=clamp((t-a)/(b-a));return x*x*(3-2*x)}, lerp=(a,b,t)=>a+(b-a)*t;
 let seed=71529; const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const mat=(color,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const red=mat(0xb42b26,.02,.87), cherry=mat(0x57261d,.1,.57), gold=mat(0xac7940,.67,.32), fur=mat(0xf2ebdf,0,.92), face=mat(0xe2a485,0,.68), coal=mat(0x241c19), wood=mat(0x593526,.04,.63), mitt=mat(0x573a2e), snow=mat(0xe2e8ef,.04,.96), beard=mat(0xe7ddcf,0,.83), whisker=mat(0xfff4e2,0,.92), blush=mat(0xbb705a,0,.81), sclera=mat(0xe3ccbb,0,.62), iris=mat(0x523833,0,.43);
 function grain(m, strength, freq){
  m.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 weaveP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nweaveP=position;');
   sh.fragmentShader='varying vec3 weaveP;\n'+sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat kn=sin(weaveP.y*'+freq.toFixed(1)+'+sin(weaveP.x*41.)*.8)*sin(weaveP.z*65.+weaveP.x*39.);float kn2=sin(weaveP.x*154. + sin(weaveP.z*201.))*sin(weaveP.y*131.);diffuseColor.rgb *= 1. + '+strength.toFixed(3)+'*(kn*.7 + kn2*.3);');
  };m.customProgramCacheKey=()=>`weave-${strength}-${freq}`;
 }grain(red,.14,156);grain(wood,.27,79);grain(cherry,.18,95);grain(fur,.1,142);
 const sphere=new T.SphereGeometry(1,18,14),cube=new T.BoxGeometry();
 function add(g,m,x,y,z,sx=1,sy=1,sz=1,parent=rig){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o}
 const ball=(m,x,y,z,a,b=a,c=a)=>add(sphere,m,x,y,z,a,b,c);
 const tube=(pts,r,m)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(9,pts.length*5),r,7,false),m,0,0,0);
 const shape=new T.Shape(); shape.moveTo(-1.83,1.5);shape.bezierCurveTo(-1.45,1.75,-1.6,1,-.96,.99);shape.bezierCurveTo(-.2,.78,.44,.78,.75,.98);shape.bezierCurveTo(1.01,1.19,1.35,1.34,1.64,1.27);shape.bezierCurveTo(1.29,1.04,1.25,.53,.83,.39);shape.lineTo(-1.17,.39);shape.bezierCurveTo(-1.53,.5,-1.48,1.2,-1.83,1.5);
 const carriage=mat(0x6e3327,.02,.72);grain(carriage,.22,82);
 const side=new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:2,steps:1});
 for(const z of [-.57,.57]){
 add(side,carriage,0,0,z);
 tube([[-1.82,1.51,z+.04],[-1.6,1.48,z+.04],[-1.28,1.06,z+.04],[-.88,.95,z+.04],[.3,.88,z+.04],[.83,1.04,z+.04],[1.32,1.29,z+.04],[1.61,1.27,z+.04]],.038,gold);
 tube([[-1.81,.13,z],[-1.37,.04,z],[.88,.04,z],[1.55,.15,z],[1.9,.44,z],[1.93,.7,z],[1.78,.82,z],[1.64,.73,z]],.061,gold);
 for(const x of [-1,.68])tube([[x-.1,.08,z],[x+.1,.24,z],[x,.53,z]],.056,wood);
 }
 add(cube,cherry,-.12,.55,0,2.5,.24,1.12);add(cube,wood,-.66,.94,0,.8,.18,1.13);let seat=add(cube,cherry,-1.15,1.2,0,.2,.74,1.13);seat.rotation.z=.22;
 // Longitudinal carved walnut plank seams, wrought fillets and brass tack heads.
 for(const z of [-.616,.668]){
  for(const y of [.58,.67,.76])tube([[-1.38,y+.21,z],[-1.05,y+.04,z],[-.58,y,z],[.16,y-.015,z],[.66,y+.07,z],[1.14,y+.24,z]],.012,cherry);
  tube([[-1.51,1.19,z],[-1.20,.88,z],[-.68,.79,z],[-.22,.78,z],[.27,.76,z],[.74,.9,z],[1.07,1.11,z]],.018,gold);
  for(let i=0;i<9;i++)ball(gold,-1.03+.24*i,.51+(.04*i)**2,z,.027,.027,.018);
  tube([[-1.24,.16,z],[-.5,.10,z],[.51,.10,z],[1.29,.18,z],[1.79,.43,z],[1.96,.68,z]],.025,wood);
 }
 // Swept tapered irregular surface with round cross sections.
 function sculpt(nodes,m,precision=22,around=18,grow=0){
  const curve=new T.CatmullRomCurve3(nodes.map(p=>new T.Vector3(...p.slice(0,3)))),vf=new Float32Array((precision+1)*around*3), idx=[];
  for(let i=0;i<=precision;i++){
   const t=i/precision,j=Math.min(nodes.length-2,Math.floor(t*(nodes.length-1))),a=t*(nodes.length-1)-j;
   const c=curve.getPoint(t),tan=curve.getTangent(t),hn=new T.Vector3().crossVectors(tan,new T.Vector3(0,0,1)).normalize(),bn=new T.Vector3().crossVectors(tan,hn).normalize();
   for(let k=0;k<around;k++){const phase=k*6.283185/around,wrinkle=1+grow*Math.sin(3*phase+t*14)+grow*.53*Math.cos(7*phase+t*19),u=wrinkle*Math.cos(phase)*lerp(nodes[j][3],nodes[j+1][3],a),v=wrinkle*Math.sin(phase)*lerp(nodes[j][4],nodes[j+1][4],a),id=i*around+k;vf.set([c.x+hn.x*u+bn.x*v,c.y+hn.y*u+bn.y*v,c.z+hn.z*u+bn.z*v],id*3);
    if(i<precision){let b=i*around+(k+1)%around;idx.push(id,b,id+around,b,b+around,id+around)}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(vf,3));g.setIndex(idx);g.computeVertexNormals();return add(g,m,0,0,0);
 }
 const velvetShade=mat(0x721d19,.02,.92), velvetHem=mat(0xd5513d,.025,.83), oldBrass=mat(0xcea86e,.54,.39), beardShade=mat(0xcbbbaf,0,.9), beardCore=mat(0xf1e6d7,0,.89), lipShade=mat(0x67362c,0,.83);
 grain(velvetShade,.12,134);grain(beardCore,.072,121);
 sculpt([[-.55,1.05,0,.025,.025],[-.56,1.24,0,.50,.41],[-.56,1.49,0,.52,.47],[-.53,1.72,0,.44,.42],[-.41,1.95,0,.31,.35],[-.33,2.05,0,.12,.18],[-.30,2.06,0,.015,.015]],red,28,24,.07);
 sculpt([[-.56,1.29,0,.466,.40],[-.56,1.34,0,.518,.428],[-.56,1.41,0,.524,.442]],coal);
 // A hollow rounded buckle rather than a gold block with a painted centre.
 const buckle=mat(0xd7ad67,.61,.32), leatherLip=mat(0x52372c,.035,.76);
 function loopRound(x,y,z,hy,hz,r){
  const points=[];for(let e=0;e<4;e++){
   const phase=e*Math.PI*.5,sy=e<2?1:-1,sz=(e===0||e===3)?1:-1;
   for(let j=0;j<=4;j++){const a=phase+j*Math.PI/8;
    points.push([x,y+sy*(hy-r)+r*Math.sin(a),z+sz*(hz-r)+r*Math.cos(a)]);
   }
  }points.push(points[0]);return points;
 }
 tube(loopRound(-.004,1.392,.03,.075,.11,.024),.016,buckle);
 tube([[.002,1.392,-.076],[.012,1.394,.064],[.001,1.402,.092]],.008,oldBrass);
 for(const m of [-1,1]){
  const belt=[];
  for(let i=0;i<=26;i++){const a=i*2*Math.PI/26;belt.push([-.56+.514*Math.cos(a),1.337+m*.030,.433*Math.sin(a)]);}
  tube(belt,.009,leatherLip);
 }
 // Rolled leather edge and hand-set buttons give the coat a tailored read at distance.
 for(const z of [-1,1]){
  tube([[.08,1.51,z*.061],[.006,1.66,z*.061],[-.018,1.8,z*.075],[-.091,1.91,z*.117]],.017,velvetShade);
  tube([[-.45,1.48,z*.45],[-.40,1.62,z*.454],[-.425,1.765,z*.393],[-.485,1.847,z*.343]],.014,velvetHem);
  for(let j=0;j<2;j++)ball(oldBrass,.028-j*.056,1.54+j*.135,z*.093,.022,.026,.024);
 }
 tube([[-.055,1.473,.112],[.012,1.471,.113],[.022,1.395,.112]],.009,oldBrass);

 for(const z of [-1,1]){
  sculpt([[-.52,1.09,z*.20,.213,.18],[-.21,1.07,z*.23,.188,.17],[.19,1.01,z*.25,.167,.145],[.49,.92,z*.26,.13,.13],[.66,.86,z*.26,.10,.095],[.79,.86,z*.26,.005,.006]],coal,22,16,.035);
  sculpt([[-.48,1.83,z*.31,.135,.145],[-.37,1.76,z*.39,.18,.17],[-.16,1.58,z*.49,.15,.155],[.08,1.57,z*.48,.12,.13],[.33,1.68,z*.403,.118,.126]],red,22,18,.09);
  sculpt([[.23,1.64,z*.421,.11,.12],[.29,1.663,z*.41,.156,.138],[.365,1.692,z*.401,.143,.132],[.394,1.702,z*.403,.112,.111]],fur,12,18,.095);
  sculpt([[.342,1.706,z*.394,.08,.084],[.44,1.719,z*.39,.102,.103],[.51,1.707,z*.39,.101,.099],[.569,1.676,z*.376,.05,.064],[.59,1.668,z*.374,.008,.01]],mitt,18,15,.034);
  tube([[.48,1.70,z*.38],[.94,1.49,z*.42],[1.34,1.25,z*.51],[2.08,1.16,z*.75],[2.29,1.22,z*.82]],.020,wood);
  tube([[.46,1.715,z*.41],[.94,1.51,z*.45],[1.34,1.271,z*.52],[2.10,1.18,z*.78]],.008,gold);
  ball(mitt,.477,1.745,z*.32,.073,.051,.063);
  // Shearling's curled lower lip and the glove welt read in side silhouette.
  const cuffWarm=mat(0xe5caaa,.02,.8), cuffShadow=mat(0xa37b66,0,.9);
  tube([[.277,1.687,z*.548],[.292,1.769,z*.501],[.309,1.805,z*.425],[.332,1.751,z*.335]],.019,cuffWarm);
  tube([[.397,1.727,z*.478],[.447,1.748,z*.478],[.508,1.740,z*.459]],.010,cuffShadow);
  tube([[-.465,1.852,z*.374],[-.412,1.812,z*.494],[-.307,1.699,z*.572],[-.188,1.608,z*.603],[-.085,1.596,z*.595]],.021,velvetHem);
  tube([[-.785,1.82,z*.385],[-.895,1.66,z*.402],[-.963,1.493,z*.382],[-.969,1.42,z*.363]],.020,velvetShade);
  tube([[-.774,1.815,z*.389],[-.883,1.649,z*.406],[-.954,1.496,z*.388],[-.960,1.42,z*.370]],.010,velvetHem);
 }
 sculpt([[-.45,1.9,0,.265,.326],[-.40,1.973,0,.309,.383],[-.352,2.028,0,.239,.295]],fur,14,21,.07);
 // Continuous cheek planes, inset eyes and warm complexion under the fur brim.
 const capVelvet=mat(0xa12326,.015,.88), lid=mat(0x9a5948,0,.87), innerEar=mat(0xb97562,0,.86);
 const eyewire=mat(0xa7703d,.51,.43), goldenStitch=mat(0xce9250,.34,.55), fleeceShadow=mat(0xe0caba,0,.93);
 eyewire.emissive.setHex(0x6e3d1f);eyewire.emissiveIntensity=.21;
 grain(capVelvet,.15,158);
 sculpt([[-.375,1.968,0,.058,.083],[-.311,2.057,0,.247,.243],[-.276,2.168,0,.298,.294],[-.304,2.268,0,.257,.271],[-.347,2.345,0,.224,.259],[-.389,2.425,0,.174,.179],[-.422,2.452,0,.028,.026]],face,32,27,.031);
 for(const z of [-1,1]){
  const cheek=ball(face,-.149,2.143,z*.230,.143,.094,.073);cheek.rotation.x=z*.24;
  const ear=ball(face,-.402,2.212,z*.274,.067,.086,.077);ear.rotation.x=z*.30;
  ball(innerEar,-.398,2.204,z*.334,.027,.041,.016);
  sculpt([[-.492,2.375,z*.228,.057,.044],[-.487,2.315,z*.259,.052,.048],[-.443,2.252,z*.293,.033,.034],[-.411,2.210,z*.306,.007,.009]],beardCore,18,14,.085);

  const eye=ball(sclera,-.090,2.254,z*.191,.089,.035,.047);eye.rotation.y=z*.59;
  ball(iris,-.007,2.255,z*.207,.024,.027,.023);ball(coal,.010,2.256,z*.210,.016,.018,.016);
  ball(whisker,.021,2.266,z*.211,.009);
  sculpt([[-.17,2.257,z*.244,.004,.004],[-.116,2.276,z*.237,.010,.014],[-.063,2.281,z*.218,.014,.012],[-.013,2.263,z*.183,.006,.006]],lid,17,10,.025);
  sculpt([[-.231,2.302,z*.279,.004,.006],[-.170,2.325,z*.267,.020,.025],[-.097,2.336,z*.225,.026,.023],[-.030,2.313,z*.166,.006,.007]],beardCore,17,12,.08);
  // Rimless open spectacles on the bridge add a warm, fine silhouette.
  const outline=[];
  for(let j=0;j<=28;j++){const a=j*2*Math.PI/28;
   outline.push([.034-.112*Math.cos(a),2.234+.059*Math.sin(a),z*(.185+.077*Math.cos(a))]);}
  tube(outline,.009,eyewire);
  tube([[-.075,2.252,z*.259],[-.152,2.273,z*.300],[-.258,2.264,z*.309],[-.357,2.237,z*.300]],.007,eyewire);
  tube([[-.164,2.216,z*.248],[-.189,2.215,z*.266],[-.213,2.223,z*.280]],.005,blush);
 }
 tube([[.130,2.234,-.108],[.149,2.255,-.059],[.154,2.260,0],[.149,2.255,.059],[.130,2.234,.108]],.008,eyewire);
 sculpt([[.002,2.318,0,.037,.064],[.017,2.261,0,.056,.071],[.053,2.215,0,.074,.079],[.088,2.173,0,.093,.104],[.069,2.135,0,.036,.064],[.044,2.126,0,.012,.023]],face,27,25,.021);
 for(const z of [-1,1])ball(lid,.104,2.144,z*.070,.020,.010,.014);
 // Beard reads as a layered silhouette: tapered locks, then finer illuminated striations.
 sculpt([[-.167,2.19,0,.23,.261],[-.076,2.066,0,.226,.318],[-.139,1.914,0,.206,.287],[-.247,1.797,0,.126,.216],[-.389,1.744,.032,.062,.105],[-.535,1.751,.045,.002,.004]],beard,33,26,.074);
 for(let i=0;i<18;i++){let z=(i/17-.5)*.53,k=Math.abs(z),f=rand(),sx=-.004-.62*k;
  sculpt([[sx,2.105+f*.043,z,.031,.034],[sx+.039,1.979+f*.071,z*1.04,.042,.044],[sx-.039,1.887+f*.05,z*1.12,.036,.039],[sx-.14,1.76+f*.115,z*1.22,.022,.023],[sx-.28-f*.09,1.736+f*.11,z*1.34+.04,.003,.004]],i%5===0?beardShade:i%3===0?whisker:beardCore,16,8,.1);
 }
 // A short lower-lip crease and curled moustache are carved into the face, not painted on.
 tube([[.121,2.064,-.102],[.143,2.036,-.061],[.166,2.028,0],[.143,2.036,.061],[.121,2.064,.102]],.010,lipShade);
 sculpt([[.131,2.018,0,.035,.112],[.151,1.992,0,.028,.085],[.108,1.960,0,.016,.045]],beardCore,14,16,.05);
 for(const z of [-1,1]){
  sculpt([[.062,2.12,z*.028,.047,.051],[.116,2.101,z*.119,.07,.065],[.046,2.069,z*.225,.057,.058],[-.096,2.048,z*.304,.033,.033],[-.205,2.089,z*.336,.002,.003]],whisker,22,13,.075);
  // Wider, tapered surface locks break up the outer beard in the side view.
  for(let j=0;j<4;j++){
   const zz=.125+j*.047,fall=.032*j;
   sculpt([[.114-j*.055,2.057+fall*.16,z*zz,.016,.015],[.102-j*.059,1.96+fall*.27,z*(zz+.027),.029,.026],[.016-j*.063,1.854+fall*.55,z*(zz+.015),.029,.026],[-.12-j*.064,1.775+fall*.27,z*(zz-.004),.022,.019],[-.27-j*.065,1.749+fall*.20,z*(zz-.022),.003,.005]],j%2===0?beardCore:whisker,18,13,.094);
  }
  for(let k=0;k<3;k++)tube([[-.016,2.123-.02*k,z*.095],[.146,2.116-.022*k,z*.13],[.059,2.099-.025*k,z*.213],[-.131,2.053-.006*k,z*.299]],.006,beard);
 }
 sculpt([[-.371,2.337,0,.267,.279],[-.389,2.393,0,.344,.335],[-.419,2.454,0,.329,.315],[-.437,2.488,0,.264,.260]],fur,24,29,.077);
 const seam=[],braid=[];
 for(let i=0;i<=32;i++){const a=i*Math.PI/16;
  seam.push([-.393+.319*Math.cos(a),2.376+.015*Math.cos(a*3),.316*Math.sin(a)]);
  braid.push([-.449+.287*Math.cos(a),2.482+.017*Math.sin(a),.282*Math.sin(a)]);
 }
 tube(seam,.013,fleeceShadow);tube(braid,.010,goldenStitch);
 sculpt([[-.400,2.396,0,.268,.273],[-.458,2.50,0,.329,.319],[-.570,2.635,-.023,.275,.265],[-.777,2.704,-.064,.193,.181],[-.996,2.658,-.064,.132,.126],[-1.156,2.568,-.033,.078,.080],[-1.253,2.476,-.004,.039,.061]],capVelvet,35,28,.062);
 ball(fur,-1.252,2.473,0,.131,.121,.136);
 const fleece=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),fur,380),fd=new T.Object3D();
 for(let i=0;i<fleece.count;i++){let a=rand()*6.283185,b=rand(),r=rand(),mode=i%5;
  if(mode===0){let y=2*b-1,l=Math.sqrt(1-y*y);fd.position.set(-1.252+.123*l*Math.cos(a),2.473+.112*y,.128*l*Math.sin(a))}
  else if(mode===1)fd.position.set(-.396+(.29+.013*r)*Math.cos(a),1.983+(b-.5)*.099,.365*Math.sin(a));
  else fd.position.set(-.397+(.327+.010*r)*Math.cos(a),2.392+(b-.5)*.081+.012*Math.cos(a*2),.319*Math.sin(a));
  fd.scale.setScalar(mode>1?.009+.013*r*r:.010+.018*r*r);fd.updateMatrix();fleece.setMatrixAt(i,fd.matrix);
 }rig.add(fleece);
 const lamp=new T.MeshBasicMaterial({color:0xffd995});add(cube,lamp,1.22,1.345,.59,.105,.148,.114);
 add(cube,wood,1.22,1.25,.59,.166,.042,.17);add(new T.CylinderGeometry(.036,.119,.067,4),gold,1.22,1.447,.59);
 for(const dx of [-.062,.062])for(const dz of [-.064,.064])tube([[1.22+dx,1.25,.59+dz],[1.22+dx*.96,1.433,.59+dz*.96]],.009,gold);
 tube([[1.184,1.465,.59],[1.196,1.514,.59],[1.242,1.512,.59],[1.254,1.463,.59]],.009,wood);
 const key=new T.PointLight(0xffe1b4,74,18);group.add(key);
 // A hemisphere on a moving rig globally lights/unlights the forest when the rig
 // is launched or culled. Keep the soft fill genuinely local to the rider.
 const fill=new T.PointLight(0xffecdc,0,2.8,2);fill.position.set(-.6,3.72,1.28);rig.add(fill);
 // Camera-facing near/far spray is emitted along the moving outside runner;
 // packed buffers are updated in place so direction and coverage scrub deterministically.
 const low=options.lowQuality, nClump=low?75:196, nPowder=low?470:1550, nMist=low?104:238;
 const flake=new T.IcosahedronGeometry(1,1);
 const snowVertices=flake.attributes.position;for(let i=0;i<snowVertices.count;i++){
  const x=snowVertices.getX(i),y=snowVertices.getY(i),z=snowVertices.getZ(i),n=1+.15*Math.sin(x*18-z*11)*Math.cos(y*9+z*6);
  snowVertices.setXYZ(i,x*n,y*n,z*n);
 }flake.computeVertexNormals();
 const spray=new T.InstancedMesh(flake,snow,nClump);
 spray.frustumCulled=false;group.add(spray);spray.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const powdered=(count,mist)=>{
  const g=new T.BufferGeometry(),coords=new Float32Array(count*3),power=new Float32Array(count),sizes=new Float32Array(count);
  g.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('spraySeed',new T.BufferAttribute(Float32Array.from({length:count},(_,j)=>(j*.6180339)%1),1));
  g.setAttribute('strength',new T.BufferAttribute(power,1).setUsage(T.DynamicDrawUsage));g.setAttribute('flakeSize',new T.BufferAttribute(sizes,1).setUsage(T.DynamicDrawUsage));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{mist:{value:Number(mist)}},
   vertexShader:`attribute float strength, flakeSize, spraySeed;varying float weight,grain;uniform float mist;
    void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(flakeSize/max(.28,-q.z),.5,mix(24.,64.,mist));weight=strength;grain=spraySeed;}`,
   fragmentShader:`varying float weight,grain;uniform float mist;
    void main(){vec2 p=gl_PointCoord-.5;float angle=(grain-.5)*1.02-.16;
     vec2 mp=vec2(dot(p,vec2(cos(angle),sin(angle))),dot(p,vec2(-sin(angle),cos(angle))));
     mp.y+=.035*sin(mp.x*12.+grain*13.);
     float r=mix(dot(p,p),dot(mp*vec2(1.,2.55),mp*vec2(1.,2.55)),mist);
     float wav=mix(0.,.018*sin(mp.x*30.+grain*19.)*cos(mp.y*21.-grain*9.),mist);
     float softness=mix(.024,.123,mist);
     float f=exp(-max(0.,r+wav)/softness)*(1.-smoothstep(.12,.247,r+wav));
     vec3 c=mix(vec3(.72,.79,.88),vec3(.98,.94,.87),grain);
     gl_FragColor=vec4(c,f*weight);
    #include <colorspace_fragment>
    }`});
  const points=new T.Points(g,m);points.frustumCulled=false;group.add(points);return {coords,power,sizes,g,points};
 };
 const powder=powdered(nPowder,false),mist=powdered(nMist,true);
 spray.name='Drift · wet snow grains';powder.points.name='Drift · airborne powder';mist.points.name='Drift · suspended snow';
 // Depth-tested puffs overlap along a continuous world-space wake. Each expands
 // through a tilted three-dimensional slice, rather than painting a stripe or overlay.
 const ribbonRows=45,ribbonCount=ribbonRows*4*2;
 const rbPos=new Float32Array(ribbonCount*3),rbUV=new Float32Array(ribbonCount*2),rbEnergy=new Float32Array(ribbonCount),rbPhase=new Float32Array(ribbonCount);
 const rbIndices=[];
 for(let layer=0;layer<2;layer++)for(let row=0;row<ribbonRows;row++){
  const b=(layer*ribbonRows+row)*4,phase=(row*.61803399+layer*.33)%1;rbIndices.push(b,b+1,b+2,b+2,b+1,b+3);
  for(let corner=0;corner<4;corner++){rbUV.set([corner%2,corner>1?1:0],(b+corner)*2);rbPhase[b+corner]=phase;}
 }
 const rbGeo=new T.BufferGeometry();
 rbGeo.setAttribute('position',new T.BufferAttribute(rbPos,3).setUsage(T.DynamicDrawUsage));
 rbGeo.setAttribute('uv',new T.BufferAttribute(rbUV,2));rbGeo.setAttribute('streamEnergy',new T.BufferAttribute(rbEnergy,1).setUsage(T.DynamicDrawUsage));
 rbGeo.setAttribute('eddyPhase',new T.BufferAttribute(rbPhase,1));rbGeo.setIndex(rbIndices);
 const rbMaterial=new T.ShaderMaterial({
  transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,uniforms:{wakeAge:{value:0}},
  vertexShader:`attribute float streamEnergy,eddyPhase;varying vec2 field;varying float push,phase;
   void main(){field=uv;push=streamEnergy;phase=eddyPhase;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float wakeAge;varying vec2 field;varying float push,phase;
   float flakeHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float driftNoise(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
    return mix(mix(flakeHash(i),flakeHash(i+vec2(1.,0.)),a.x),mix(flakeHash(i+vec2(0.,1.)),flakeHash(i+1.),a.x),a.y);}
   void main(){
    vec2 q=field*2.-1.;vec2 u=field*3.4+phase*11.+vec2(-wakeAge*8.1,wakeAge*4.4);
    float fold=driftNoise(u),fibers=driftNoise(u*2.35+vec2(2.5,-1.4)),grit=driftNoise(u*6.75);
    q.x+=.16*sin(q.y*3.4+phase*6.28)+(fold-.5)*.30;
    q.y+=.13*cos(q.x*3.1+phase*6.28)+(fibers-.5)*.17;
    float lengthwise=length(q*vec2(1.,1.14));
    float edge=1.-smoothstep(.05,.84,lengthwise);
    float swirls=smoothstep(.08,.80,fold*.52+fibers*.35+grit*.13);
    vec3 ice=mix(vec3(.58,.64,.70),vec3(.95,.95,.93),smoothstep(.16,.78,fold*.58+fibers*.42));
    gl_FragColor=vec4(ice,push*edge*(.29+.71*swirls));
    #include <colorspace_fragment>
   }`
 });
 const ribbon=new T.Mesh(rbGeo,rbMaterial);ribbon.name='Drift · continuous runner plume';ribbon.frustumCulled=false;ribbon.visible=false;group.add(ribbon);
 const brushN=54,brush=powdered(brushN,false);brush.points.material.depthTest=false;brush.points.renderOrder=1001;
 const puffs=Array.from({length:brushN},()=>({u:0,v:0,at:-1e3,x:0,y:0}));let cursor=0,clock=0,prevBrush=-1e3;
 const dummy=new T.Object3D(), seeds=Array.from({length:nClump+nPowder+nMist},()=>[rand(),rand(),rand(),rand(),rand(),rand()]);
 const res=256,pixels=new Uint8Array(res*res*4),cell=new Uint8Array(res*res), paperZone=new Uint8Array(res*res);
 const maskTexture=new T.DataTexture(pixels,res,res);maskTexture.minFilter=T.LinearFilter;maskTexture.magFilter=T.LinearFilter;maskTexture.needsUpdate=true;
 let countZone=0,cleaned=0,zoneAspect=0;
 for(let i=0;i<res*res;i++)pixels[i*4+3]=255;
 const paperAspect=4/5,paperTilt=.1257,filmOverscan=1.005;
 function paperPose(asp,depth=Math.max(.35,camera.near*1.12)){
  const angle=paperTilt,offset=.014*depth/(depth+.052);
  const height=Math.min(.84,asp*.90/paperAspect,(asp*.97-2*offset)/(paperAspect*Math.cos(angle)+Math.sin(angle)));
  return {angle,offset,width:height*paperAspect,height};
 }
 function zone(asp){
  if(Math.abs(zoneAspect-asp)<.0001)return;
  zoneAspect=asp;countZone=cleaned=0;
  const pose=paperPose(asp),halfW=pose.width*.5,halfH=pose.height*.5;
  const cos=Math.cos(pose.angle),sin=Math.sin(pose.angle);
  for(let j=0;j<res;j++)for(let i=0;i<res;i++){
   const x=((i+.5)/res-.5)*asp*filmOverscan-pose.offset,y=((j+.5)/res-.5)*filmOverscan,id=j*res+i;
   const ax=x*cos+y*sin,ay=y*cos-x*sin;
   paperZone[id]=Math.abs(ax)<halfW&&Math.abs(ay)<halfH?1:0;countZone+=paperZone[id];cleaned+=paperZone[id]*cell[id]/255;
  }
 }
 zone(Math.max(.2,camera.aspect));
 const clampUV=p=>Number.isFinite(p)?clamp(p):0;
 function sampleMask(u,v){const x=Math.min(res-1,Math.floor(clampUV(u)*res)),y=Math.min(res-1,Math.floor(clampUV(v)*res));return cell[y*res+x]/255;}
 function resetTrace(){cell.fill(0);for(let i=0;i<cell.length;i++)pixels[i*4]=0;cleaned=0;prevBrush=-1e3;for(const q of puffs)q.at=-1e3;maskTexture.needsUpdate=true;}
 function trace(u,v,prevU=u,prevV=v,radius=.064){
  if(![u,v,prevU,prevV].every(Number.isFinite))return cleaned/countZone;
  u=clamp(u);v=clamp(v);prevU=clamp(prevU);prevV=clamp(prevV);
  radius=Math.max(.018,Math.min(.17,radius||.064));const asp=Math.max(.2,camera.aspect),rx=radius/asp;zone(asp);
  const ix0=Math.max(0,Math.floor(res*(Math.min(u,prevU)-rx*1.35))),ix1=Math.min(res-1,Math.ceil(res*(Math.max(u,prevU)+rx*1.35)));
  const iy0=Math.max(0,Math.floor(res*(Math.min(v,prevV)-radius*1.35))),iy1=Math.min(res-1,Math.ceil(res*(Math.max(v,prevV)+radius*1.35)));
  const dx=(u-prevU)*asp,dy=v-prevV,len=dx*dx+dy*dy;
  for(let j=iy0;j<=iy1;j++)for(let i=ix0;i<=ix1;i++){
   const id=j*res+i, x=((i+.5)/res-prevU)*asp,y=(j+.5)/res-prevV, t=len>0?clamp((x*dx+y*dy)/len):0;
   const grain=(Math.sin(i*.455+j*.152)*Math.cos(j*.547-i*.182))*.10+(Math.cos(i*1.9+j*2.66))*.042;
   const d=Math.hypot(x-dx*t,y-dy*t)/(radius*(1+grain));
   const val=Math.round(255*(1-smooth(.54,1.08,d)));
   if(val>cell[id]){if(paperZone[id])cleaned+=(val-cell[id])/255;cell[id]=val;pixels[id*4]=val}
  }
  if(clock-prevBrush>.025){
   const dir=Math.atan2(dy,dx);
   for(let k=0;k<8;k++){const q=puffs[cursor++%brushN],a=dir+(k%2?1:-1)*(1.03+rand()*.7),m=.029+rand()*.10;
    q.u=u+Math.cos(a)*radius/asp*.72;q.v=v+Math.sin(a)*radius*.72;q.at=clock;q.x=Math.cos(a)*m/asp;q.y=Math.sin(a)*m;
   }prevBrush=clock;
  }
  maskTexture.needsUpdate=true;return cleaned/countZone;
 }
 const paperGroup=new T.Group();frost.add(paperGroup);
 const paperGeo=new T.PlaneGeometry(1,1),paperMesh=add(paperGeo,new T.MeshBasicMaterial({color:0xe8d5ac,toneMapped:false,transparent:true,opacity:0,depthTest:false,depthWrite:false}),0,0,0,1,1,1,paperGroup);paperMesh.name='Letter paper';paperMesh.renderOrder=997;
 const paperShadow=add(paperGeo,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{shade:{value:0}},vertexShader:'varying vec2 uvShadow;void main(){uvShadow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 uvShadow;uniform float shade;void main(){vec2 e=abs(uvShadow-.5);float k=1.-smoothstep(.389,.49,length(max(vec2(0.),e-vec2(.33)))+.33);gl_FragColor=vec4(.082,.071,.065,shade*k);}' }),0,0,0,1,1,1,paperGroup);paperShadow.renderOrder=996;paperShadow.scale.set(1.128,1.132,1);paperShadow.position.set(.013,-.019,-.012);
 const letterPreview=options.letterPreview;
 let paperCanvas,paperTexture,paperBackground,paperDirty=true,previewMounted=false,previewLayout='';
 let defaultPaperPhoto,customPaperPhoto,customPaperSource='',paperPhotoRequest=0,disposed=false;
 const paperWLogical=992,paperHLogical=1240;
 const letterFont=px=>`400 ${px}px "Noto Sans CJK SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", "WenQuanYi Micro Hei", system-ui, sans-serif`;
 const defaultLetter={title:'雪夜来信',recipient:'亲爱的朋友：',body:'愿这个冬天，有一棵为你亮着的树。\n愿雪落下来时，你想起的是那些温柔的时刻。',signature:'在雪夜想念你的人'};
 const letterLimits={title:64,recipient:80,body:1800,signature:70},letter={};
 const paperPhotoSource=source=>typeof source==='string'&&/^data:image\/(?:jpe?g|png|webp|avif|gif|bmp);base64,/i.test(source)?source:'';
 function decodePaperPhoto(source,onReady){
  if(!source||typeof Image!=='function')return;
  const image=new Image();image.decoding='async';
  image.onload=()=>{
   image.onload=image.onerror=null;
   if(!disposed&&image.naturalWidth>0&&image.naturalHeight>0)onReady(image);
  };
  image.onerror=()=>{image.onload=image.onerror=null;};
  image.src=source;
 }
 function invalidatePaperPhoto(){paperBackground=null;paperDirty=true;}
 function setLetter(value={}){
  for(const key of Object.keys(defaultLetter)){
   const text=typeof value?.[key]==='string'?value[key].slice(0,letterLimits[key]):defaultLetter[key];
   if(letter[key]!==text)paperDirty=true;
   letter[key]=text;
  }
  const source=paperPhotoSource(value?.background);
  if(source===customPaperSource)return;
  customPaperSource=source;
  const request=++paperPhotoRequest;
  if(customPaperPhoto){customPaperPhoto=null;invalidatePaperPhoto();}
  decodePaperPhoto(source,image=>{
   if(request!==paperPhotoRequest)return;
   customPaperPhoto=image;invalidatePaperPhoto();
  });
 }
 function paintPaperPhoto(c,photo,w,h){
  const scale=Math.min(w/photo.naturalWidth,h/photo.naturalHeight);
  const width=photo.naturalWidth*scale,height=photo.naturalHeight*scale;
  c.imageSmoothingQuality='high';
  c.drawImage(photo,(w-width)/2,(h-height)/2,width,height);
 }
 function veilCustomPaperPhoto(c,w,h){
  // The central wash gives the text a consistent reading surface while leaving the corners visible.
  c.save();c.translate(w*.5,h*.503);c.scale(w*.62,h*.57);
  const center=c.createRadialGradient(0,0,0,0,0,1);
  center.addColorStop(0,'rgba(255,251,241,.90)');center.addColorStop(.55,'rgba(255,250,239,.86)');
  center.addColorStop(.78,'rgba(255,248,235,.62)');center.addColorStop(1,'rgba(255,248,235,0)');
  c.fillStyle=center;c.fillRect(-1,-1,2,2);c.restore();
 }
 function makePaperBackground(){
  const w=paperWLogical,h=paperHLogical,base=document.createElement('canvas');
  base.width=w;base.height=h;
  const c=base.getContext('2d'),photo=customPaperPhoto??defaultPaperPhoto;
  c.fillStyle='#fffaf4';c.fillRect(0,0,w,h);
  if(photo)paintPaperPhoto(c,photo,w,h);
  if(customPaperPhoto)veilCustomPaperPhoto(c,w,h);
  return base;
 }
 function drawLetter(previewDensity=0){
  if(typeof document==='undefined')return;
  const w=paperWLogical,h=paperHLogical;
  const density=Math.min(previewDensity||(camera.aspect<1?2:2.5),(options.maxPaperTextureSize||4096)/h);
  const bw=Math.max(1,Math.floor(w*density)),bh=Math.max(1,Math.floor(h*density));
  if(!paperDirty&&paperCanvas?.width===bw&&paperCanvas.height===bh)return;
  // Cache the photo at the paper's logical size and composite type at display density.
  paperBackground??=makePaperBackground();
  if(!paperCanvas){
   paperCanvas=document.createElement('canvas');
   paperTexture=new T.CanvasTexture(paperCanvas);paperTexture.colorSpace=T.SRGBColorSpace;
   // A fixed letter plane needs the crisp base raster, not trilinear mip smoothing.
   paperTexture.generateMipmaps=false;paperTexture.minFilter=T.LinearFilter;paperTexture.magFilter=T.LinearFilter;
   paperTexture.anisotropy=Math.max(1,Math.min(8,options.maxPaperAnisotropy||8));
   paperMesh.material.map=paperTexture;paperMesh.material.color.set(0xffffff);paperMesh.material.needsUpdate=true;
  }
  if(paperCanvas.width!==bw)paperCanvas.width=bw;if(paperCanvas.height!==bh)paperCanvas.height=bh;
  const c=paperCanvas.getContext('2d');c.setTransform(bw/w,0,0,bh/h,0,0);c.clearRect(0,0,w,h);
  if('fontKerning' in c)c.fontKerning='normal';
  if('textRendering' in c)c.textRendering='optimizeLegibility';
  c.drawImage(paperBackground,0,0);
  function ink(text,x,y,max,width){
   c.fillStyle='#302318';
   if(width>0){c.save();c.strokeStyle=c.fillStyle;c.lineWidth=width;c.lineJoin='round';c.strokeText(text,x,y,max);c.restore();}
   c.fillText(text,x,y,max);
  }
  const pad=140,box=w-pad*2,bodyTop=416;
  c.textAlign='center';c.font=letterFont(64);ink(letter.title,w/2,235,box,1.65);
  c.textAlign='left';c.font=letterFont(41);ink(letter.recipient,pad,334,box,.85);
  const paragraphs=letter.body.split('\n').map(paragraph=>paragraph.match(/[^\x00-\x7f]|[A-Za-z0-9’'-]+|./gu)||[]);
  function layout(fontSize){
   const step=fontSize*1.43,maxRows=Math.floor(541/step),lines=[];
   c.font=letterFont(fontSize);
   for(const tokens of paragraphs){
    let line='';
    for(const token of tokens){
     if(c.measureText(line+token).width<=box){line+=token;continue;}
     if(line){lines.push(line.trim());if(lines.length>maxRows)return {lines,step,maxRows};}
     line=token.trimStart();
     if(c.measureText(line).width>box){
      let fragment='';
      for(const char of line){
       if(fragment&&c.measureText(fragment+char).width>box){
        lines.push(fragment);if(lines.length>maxRows)return {lines,step,maxRows};fragment='';
       }
       fragment+=char;
      }
      line=fragment;
     }
    }
    lines.push(line.trim());if(lines.length>maxRows)break;
   }
   return {lines,step,maxRows};
  }
  // Keep the paper preview readable. The HTML reader holds the full letter.
  let low=30,high=37,chosen=30,display;
  while(low<=high){
   const size=Math.floor((low+high)/2),candidate=layout(size);
   if(candidate.lines.length<=candidate.maxRows){chosen=size;display=candidate;low=size+1;}
   else high=size-1;
  }
  const {lines,step,maxRows}=display||layout(chosen);
  c.font=letterFont(chosen);
  if(lines.length>maxRows){
   const last=[...lines[maxRows-1]];
   while(last.length&&c.measureText(last.join('')+'…').width>box)last.pop();
   lines[maxRows-1]=last.join('').trimEnd()+'…';
  }
  lines.slice(0,maxRows).forEach((line,i)=>ink(line,pad,bodyTop+i*step,box,.80));
  c.textAlign='right';c.font=letterFont(41);ink(letter.signature,w-pad,h*.764,box,.80);
  paperDirty=false;paperTexture.needsUpdate=true;
 }
 decodePaperPhoto(paperPhotoSource(options.defaultLetterBackground),image=>{
  defaultPaperPhoto=image;
  if(!customPaperPhoto)invalidatePaperPhoto();
 });
 setLetter(options.letter);
 const film=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{cover:{value:0},clearOut:{value:0},age:{value:0},aspect:{value:1},erase:{value:maskTexture}},vertexShader:'varying vec2 uvv;void main(){uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 uvv;uniform float cover,clearOut,aspect,age;uniform sampler2D erase;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float bed(vec2 q){return noise(q*9.)*.42+noise(q*19.)*.31+noise(q*49.)*.17+noise(q*125.)*.1;}
 void main(){
  vec2 p=(uvv-.5)*vec2(aspect,1.);
  vec2 q=p+vec2(noise(p*4.+4.1),noise(p*4.+6.1))*.035;
  float bedding=bed(q);
  // A locked-on bottom bank driven upward by the impacting powder sheet. No lens
  // stamps above this connected front; lobes and curled flecks move with its edge.
  float coarse=noise(vec2(p.x*6.2,cover*3.1));
  float ripple=noise(vec2(p.x*21.+(uvv.y+cover)*3.2,cover*7.1));
  float turbulence=(.112*(coarse-.5)+.058*(ripple-.5)+(uvv.x-.5)*.101)
     *smoothstep(0.,.17,cover)*(1.-smoothstep(.83,1.,cover));
  float gap=cover*1.211-.081+turbulence-uvv.y+(bedding-.5)*.061;
  float snowbank=smoothstep(-.034,.057,gap);
  float edgeMist=smoothstep(-.078,.018,gap)*.22*smoothstep(0.,.10,cover);
  float accumulation=max(snowbank,edgeMist);
  float raw=texture2D(erase,uvv).r,cleared=smoothstep(.27,.83,raw),ridge=smoothstep(.035,.41,raw)*(1.-smoothstep(.5,.87,raw));
  float relief=(bed(q+.0038)-bed(q-.003)*.91)*3.1;
  float crystal=pow(noise(q*540.+noise(q*139.)),9.);
  float mid=noise(q*125.+vec2(0,age*.004))*noise(q*212.);
  float slide=pow(noise(vec2(q.x*190.,q.y*16.+age*.28)),17.)*noise(p*7.);
  float bulk=mix(.965,1.,smoothstep(.24,.58,bedding+.1*mid));
  // Once fully snowed in, the unbrushed film is opaque; the card never ghosts.
  bulk=mix(bulk,1.,smoothstep(.974,1.,cover)*(1.-clearOut));
  float thickness=bulk*(1.-cleared);
  float rim=smoothstep(.31,.51,max(abs(uvv.x-.5),abs(uvv.y-.5))+.09*(bedding-.5))*.34;
  vec3 c=mix(vec3(.60,.65,.70),vec3(.91,.93,.92),smoothstep(.13,.75,bedding+.18*relief+.10*mid));
  c+=vec3(.17,.15,.12)*(crystal*1.7+slide*.4+ridge*.9);
  gl_FragColor=vec4(c,accumulation*thickness*mix(1.,rim,clearOut)+accumulation*ridge*.14*(1.-clearOut));
  #include <colorspace_fragment>
 }`});
 const sheet=add(new T.PlaneGeometry(1,1),film,0,0,0,1,1,1,frost);sheet.renderOrder=999;
 const pos=new T.Vector3(),rot=new T.Quaternion(),sample=new T.Vector3();
 const introGroup=new T.Group();scene.add(introGroup);introGroup.position.set(-3.20,0,-4.35);
 rig.updateMatrixWorld(true);const targets=[],colors=[];
 rig.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material.color)return;
  const a=o.geometry.getAttribute('position');if(!a)return;
  let n=Math.min(85,Math.max(13,Math.floor(a.count*.068)));
  for(let k=0;k<n;k++){const i=Math.floor(rand()*a.count);sample.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);targets.push(sample.x,sample.y,sample.z);let c=o.material.color;colors.push(c.r,c.g,c.b);}
 });
 const introN=targets.length/3,introGeo=new T.BufferGeometry(), introF=new Float32Array(introN*3),starts=new Float32Array(introN*4);
 introGeo.setAttribute('position',new T.BufferAttribute(introF,3).setUsage(T.DynamicDrawUsage));introGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 for(let i=0;i<introN;i++)starts.set([rand(),rand(),rand(),rand()],i*4);
 const introMat=new T.PointsMaterial({size:.032,vertexColors:true,transparent:true,depthWrite:false});const introSprites=new T.Points(introGeo,introMat);introSprites.frustumCulled=false;introGroup.add(introSprites);
 function setIntro(f,time=0){
  f=clamp(f);if(f>0)groove.visible=false;if(f===0){introGroup.visible=false;routeLength=0;return;}
  if(rig.parent!==introGroup)introGroup.add(rig);
  introGroup.position.y=(options.groundHeight?.(-3.20,-4.35)??0)+.032;introGroup.rotation.y=0;
  const scale=carriageScale();
  introGroup.visible=true;group.visible=false;rig.visible=f>.92;rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(scale*smooth(.91,1,f));introSprites.visible=f>.07&&f<1;
  if(introSprites.visible){for(let i=0;i<introN;i++){const id=i*4,a=starts[id],b=starts[id+1],c=starts[id+2],d=starts[id+3],v=smooth(.07+d*.23,.91+d*.055,f),j=i*3;introF[j]=lerp((a-.5)*6,targets[j]*scale,v)+(1-v)*Math.sin(3*b+time*.8)*.6;introF[j+1]=lerp(3+c*5,targets[j+1]*scale,v);introF[j+2]=lerp((b-.5)*5,targets[j+2]*scale,v);}introGeo.attributes.position.needsUpdate=true;introMat.opacity=smooth(.07,.27,f)*(1-smooth(.91,1,f))}
 }
 // World path: straight line behind the fir, right-hand sweep, then a tightening
 // foreground slide. Speed and velocity are C1 at the authored keys.
 const road=[
  [0,-3.20,-4.35,0,0],[.052,-3.20,-4.35,0,0],[.314,2.65,-4.35,22,0],
  [.540,4.25,.35,-1,24],[.705,2.20,4.40,-27,20],[.835,-2.12,5.63,-36,1.5],[1,-7.70,5.12,-29,-4]
 ];
 const tangent=()=>Math.tan(camera.fov*Math.PI/360)/camera.zoom;
 function carriageScale(){return .37*lerp(.79,1.03,smooth(.50,1.40,camera.aspect));}
 const invRot=new T.Quaternion(),rigHeading=new T.Quaternion(),rigEuler=new T.Euler(0,0,0,'YXZ'),toLocal=new T.Vector3();
 function approvedPath(t){
  let i=0;while(i<road.length-2&&t>road[i+1][0])i++;
  const a=road[i],b=road[i+1],dt=b[0]-a[0],u=clamp((t-a[0])/dt),v=u*u,w=v*u;
  const aa=2*w-3*v+1,bb=-2*w+3*v,cc=(w-2*v+u)*dt,dd=(w-v)*dt;
  const av=(6*v-6*u)/dt,bv=-av,cv=3*v-4*u+1,dv=3*v-2*u;
  // Give the sleigh nose and reins extra clearance when they rotate inward by the lowest boughs.
  const bumpPhase=clamp((t-.464)/.265)*Math.PI,bump=.32*Math.sin(bumpPhase)**2;
  const bumpDx=t>.464&&t<.729?.32*Math.sin(2*bumpPhase)*Math.PI/.265:0;
  const x=aa*a[1]+bb*b[1]+cc*a[3]+dd*b[3]+bump,z=aa*a[2]+bb*b[2]+cc*a[4]+dd*b[4];
  const dx=av*a[1]+bv*b[1]+cv*a[3]+dv*b[3]+bumpDx,dz=av*a[2]+bv*b[2]+cv*a[4]+dv*b[4];
  // Bring the right sweep nearer to the tree without altering the straight pass or exit.
  const arc=clamp((t-.314)/.45)*Math.PI,inset=.67*Math.sin(arc)**2;
  if(inset<1e-10)return [x,z,dx,dz];
  const r=Math.hypot(x,z),dr=(x*dx+z*dz)/r,di=.67*Math.sin(2*arc)*Math.PI/.45;
  const k=1-inset/r,dk=(inset*dr/r-di)/r;
  return [x*k,z*k,dx*k+x*dk,dz*k+z*dk];
 }
 const parkX=-3.20, backZ=-4.35, lead=.17, spliceAt=.13, joinSpeed=6.8;
 const entryRay=new T.Vector3(),entryCamera=new T.Vector3();let entryX=parkX-10;
 function setEntry(){
  camera.updateWorldMatrix(true,false);camera.getWorldPosition(entryCamera);
  entryRay.set(-1.045,-.25,.7).unproject(camera).sub(entryCamera);
  const distance=(backZ-entryCamera.z)/Math.min(-.001,entryRay.z);
  entryX=Math.min(parkX-1.5,entryCamera.x+entryRay.x*distance-(deer?4.5:2.4)*carriageScale());
 }
 function move1(t,ta,tb,a,b,va,vb){
  const dt=tb-ta,u=clamp((t-ta)/dt),v=u*u,w=v*u;
  return [(2*w-3*v+1)*a+(-2*w+3*v)*b+(w-2*v+u)*dt*va+(w-v)*dt*vb,
   (6*v-6*u)*(a-b)/dt+(3*v-4*u+1)*va+(3*v-2*u)*vb];
 }
 function path(t){
  if(t>=spliceAt)return approvedPath(t);
  const join=approvedPath(spliceAt);
  const xdx=t<0?move1(t,-lead,0,entryX,parkX,1.07*(parkX-entryX)/lead,joinSpeed):move1(t,0,spliceAt,parkX,join[0],joinSpeed,join[2]);
  return [xdx[0],backZ,xdx[1],0];
 }
 // Re-time the unchanged spline by distance, not control-point progress. This removes
 // the visible brake at the old entry/parking splice without moving any spatial pose.
 const routeN=1600,routeDistances=new Float64Array(routeN+1);let routeLength=0,routeAspect=0;
 function prepareRoute(){
  if(routeAspect===camera.aspect&&routeLength>0)return;
  routeAspect=camera.aspect;setEntry();routeLength=0;let a=path(-lead);routeDistances[0]=0;
  for(let i=1;i<=routeN;i++){const b=path(lerp(-lead,1,i/routeN));
   routeLength+=Math.hypot(b[0]-a[0],b[1]-a[1]);routeDistances[i]=routeLength;a=b;}
 }
 function motionProgress(raw){
  prepareRoute();if(raw<=-lead)return -lead;if(raw>=1)return 1;
  const d=clamp((raw+lead)/(1+lead))*routeLength;
  let lo=0,hi=routeN;while(lo+1<hi){const m=(lo+hi)>>1;if(routeDistances[m]<d)lo=m;else hi=m;}
  const mix=clamp((d-routeDistances[lo])/(routeDistances[hi]-routeDistances[lo]));
  return lerp(-lead,1,(lo+mix)/routeN);
 }
 function playbackProgress(geometry){
  prepareRoute();const i=clamp((geometry+lead)/(1+lead))*routeN,a=Math.min(routeN-1,Math.floor(i));
  return lerp(-lead,1,lerp(routeDistances[a],routeDistances[a+1],i-a)/routeLength);
 }
 const snowOnset=.605,coverRiseSeconds=.75,flightSeconds=Math.max(.5,Number(options.flightSeconds)||4.8);
 function flightTiming(){
  const onsetPlayback=playbackProgress(snowOnset),impactPlayback=onsetPlayback+1.8/flightSeconds;
  const fullPlayback=impactPlayback+coverRiseSeconds/flightSeconds,endPlayback=Math.max(1.025,fullPlayback+.074/flightSeconds);
  return {onsetGeometry:snowOnset,onsetPlayback,impactPlayback,fullPlayback,endPlayback,secondsPerProgress:flightSeconds};
 }
 function flightEnd(){return flightTiming().endPlayback;}
 function heading(t,at){
  const [x,z,dx,dz]=at,travel=Math.hypot(dx,dz)>.02?Math.atan2(-dz,dx):0,intoFir=Math.atan2(z,-x);
  const slip=smooth(.465,.655,t),d=intoFir-travel;return travel+Math.atan2(Math.sin(d),Math.cos(d))*slip;
 }
 function roll(t){return -.05*smooth(.32,.48,t)+.235*smooth(.49,.646,t)-.162*smooth(.65,.84,t);}
 function terrain(x,z){return options.groundHeight?.(x,z)??0;}
 function shoe(t,scale,rail,longitudinal,dst){
  const at=path(t),[x,z]=at,angle=heading(t,at),hw=rail*.57*scale,tread=longitudinal*scale;
  const rx=x+tread*Math.cos(angle)+hw*Math.sin(angle),rz=z-tread*Math.sin(angle)+hw*Math.cos(angle);
  return dst.set(rx,terrain(rx,rz)+.021,rz);
 }
 const deer=options.makeReindeer?.(T),partner=options.makeReindeer?.(T);
 const pair=[{deer,depth:0,lateral:-.21,size:.83,phase:0},{deer:partner,depth:-.28,lateral:.88,size:.81,phase:1.52}].filter(item=>item.deer?.root);
 const deerAnchor=new T.Vector3(),towStart=new T.Vector3(),towEnd=new T.Vector3(),rotInverse=new T.Quaternion(),rigOrigin=new T.Vector3();
 const traces=[];
 const leather=new T.MeshStandardMaterial({color:0x704633,roughness:.83});
 for(const [index,item] of pair.entries()){
  item.deer.root.scale.setScalar(item.size);rig.add(item.deer.root);
  for(const side of [-1,1]){
   const ring=(index===0?-.68:.68)+side*.13;
   const geo=new T.TubeGeometry(new T.LineCurve3(new T.Vector3(2.05,1.18,ring),new T.Vector3(3.2,.72,item.lateral+side*.17)),12,.014,6,false);
   const strap=add(geo,leather,0,0,0);strap.frustumCulled=false;traces.push({item,side,ring,strap});
  }
 }

 function articulateDeer(t,at,scale,y,raw){
  if(!pair.length)return;
  const [px,pz,dx,dz]=at,ang=heading(t,at),travel=Math.atan2(-dz,dx);
  const twist=travel-ang,bankTurn=Math.atan2(Math.sin(twist),Math.cos(twist));
  const slide=smooth(.476,.635,t),lateral=slide*.31,depth=2.67-.24*slide;
  rigOrigin.set(px,y,pz);
  rotInverse.copy(rigHeading).invert();
  const speed=Math.min(1,routeLength/((1+lead)*34));
  const phase=(raw+lead)*(34+10*speed)+smooth(.3,.9,t)*4.5;
  const tip=Math.max(-.61,Math.min(.61,bankTurn))*.76*slide;
  for(const item of pair){
   const d=item.deer;
   deerAnchor.set(depth+item.depth,0,lateral+item.lateral).multiplyScalar(scale).applyQuaternion(rigHeading).add(rigOrigin);
   deerAnchor.y=terrain(deerAnchor.x,deerAnchor.z)+.026;
   d.root.position.copy(deerAnchor.sub(rigOrigin).applyQuaternion(rotInverse).multiplyScalar(1/scale));
   d.root.rotation.set(-rigEuler.x*.78,tip,-rigEuler.z*.69);
   d.update(phase+item.phase,Math.max(-1,Math.min(1,bankTurn*1.2)),.57+speed*.43);
   d.root.updateMatrixWorld(true);
  }
  for(const {item,side,ring,strap} of traces){
   const d=item.deer,buffer=strap.geometry.attributes.position,arr=buffer.array;
   towStart.set(2.05,1.18,ring);
   const buckle=(side===1?d.harnessL:d.harnessR)||d.harness;
   if(buckle){buckle.getWorldPosition(towEnd);rig.worldToLocal(towEnd);}
   else towEnd.copy(d.root.position).add(new T.Vector3(.33,.82,side*.19));
   for(let j=0;j<=12;j++){
    const v=j/12,x=lerp(towStart.x,towEnd.x,v),y=lerp(towStart.y,towEnd.y,v)-.045*Math.sin(Math.PI*v),z=lerp(towStart.z,towEnd.z,v);
    for(let k=0;k<=6;k++){
     const a=k*Math.PI/3,index=(j*7+k)*3,rad=.014;
     arr[index]=x;arr[index+1]=y+Math.cos(a)*rad;arr[index+2]=z+Math.sin(a)*rad;
    }
   }
   buffer.needsUpdate=true;
  }
 }
 const lastSnow={t:0,raw:0,scrape:0,visible:0,granules:0,powder:0,mist:0,landed:0,firstBirth:null,firstHit:null,hitPlayback:null,minLift:null,cover:0,hitUv:[0,0]};
 const contactMin=snowOnset,contactMax=.856,contactN=64,contacts=Array.from({length:contactN},()=>({a:new T.Vector3(),b:new T.Vector3(),x:0,z:0,slip:0,tail:0,total:0,t:0}));
 const shoeBefore=new T.Vector3(),shoeAfter=new T.Vector3(),snowWorld=new T.Vector3();
 let contactScale=-1,contactTotal=0;
 function sampleRunner(t,scale,q){
  const at=path(t),angle=heading(t,at);
  shoe(t,scale,-1,-1.38,q.a);shoe(t,scale,1,-1.38,q.b);
  shoe(t-.002,scale,-1,-1.38,shoeBefore);shoe(t+.002,scale,-1,-1.38,shoeAfter);
  q.x=(shoeAfter.x-shoeBefore.x)/.004;q.z=(shoeAfter.z-shoeBefore.z)/.004;
  const perpendicular=q.x*Math.sin(angle)+q.z*Math.cos(angle);
  q.slip=Math.abs(perpendicular);q.tail=Math.sin(angle);q.t=t;
 }
 function setupContacts(scale){
  if(Math.abs(contactScale-scale)<1e-8)return;contactScale=scale;contactTotal=0;
  for(let i=0;i<contactN;i++){
   const q=contacts[i],t=lerp(contactMin,contactMax,i/(contactN-1));
   sampleRunner(t,scale,q);
   // This distribution remains fixed: it times the existing lens-bound impact.
   contactTotal+=smooth(5.5,28,q.slip)*smooth(.03,.77,q.tail)*smooth(contactMin,.677,t)*(1-smooth(.787,contactMax,t));
   q.total=contactTotal;
  }
 }
 function snowFrame(t,raw,scale,depth,timing){
  const qa=lastSnow;qa.t=t;qa.raw=raw;qa.scrape=qa.visible=qa.granules=qa.powder=qa.mist=qa.landed=qa.cover=0;qa.firstBirth=qa.firstHit=qa.hitPlayback=qa.minLift=null;qa.hitUv=[0,0];
  spray.visible=powder.points.visible=mist.points.visible=raw>=timing.onsetPlayback&&raw<timing.fullPlayback;
  if(raw<timing.onsetPlayback)return 0;
  if(raw>=timing.fullPlayback){qa.cover=1;qa.hitPlayback=timing.impactPlayback;qa.firstHit=motionProgress(timing.impactPlayback);return 1;}
  setupContacts(scale);
  let xHit=0,yHit=0,shine=0,firstHit=Infinity;
  const ratio=tangent(),aspect=camera.aspect,pointDepth=Math.max(.28,depth*.89);
  for(let i=0;i<seeds.length;i++){
   const [a,b,c,d,e,f]=seeds[i],kind=i<nClump?0:i<nClump+nPowder?1:2;
   // Stratify each material across the CDF rather than triggering one rigid wall of snow.
   const normalized=kind===0?((i+a)/nClump):kind===1?((i-nClump+a)/nPowder):((i-nClump-nPowder+a)/nMist);
   const rank=normalized*contactTotal;
   let k0=0,k1=contactN-1;while(k0+1<k1){const m=(k0+k1)>>1;if(contacts[m].total<rank)k0=m;else k1=m;}
   const leading=kind===1&&i-nClump<13;
   if(leading){k0=0;k1=1;}
   const p=contacts[k0],q=contacts[k1],u=leading?0:clamp((rank-p.total)/Math.max(.001,q.total-p.total)),birth=lerp(p.t,q.t,u);
   const born=playbackProgress(birth);
   qa.firstBirth=qa.firstBirth===null?birth:Math.min(qa.firstBirth,birth);
   const s0=d>.85?p.b:p.a,s1=d>.85?q.b:q.a;
   snowWorld.copy(s0).lerp(s1,u).sub(pos).applyQuaternion(invRot);
   const sx=snowWorld.x,sy=snowWorld.y,sz=snowWorld.z,slip=lerp(p.slip,q.slip,u),tail=lerp(p.tail,q.tail,u);
   const thrown=leading||b<(kind===0?.36:kind===1?.84:.32)*(.64+.36*smooth(.31,.89,tail));
   const vent=smooth(.602,.754,birth),across=leading?.54+c*.36:lerp(.63,-.62,vent)+(c-.51)*(1.25+vent*.70);
   // The high powder curl is airborne, but the weight of what actually arrives is
   // aimed below the lens axis so the screen first fills from its lower edge.
   const up=leading?-.97+.17*d:lerp(-1.04,-.67,vent)+(d-.48)*.72;
   const rx=across*pointDepth*ratio*aspect,ry=up*pointDepth*ratio;
   const hitAt=timing.impactPlayback+(leading?(i-nClump)*.0032:(.014+.16*e+.07*vent))/flightSeconds;
   const flight=Math.max(.04,hitAt-born),stamp=thrown&&Math.abs(across)<1.09&&up>=-1.10&&up<=-.67;
   if(stamp){
    firstHit=Math.min(firstHit,hitAt);
    if(raw>=hitAt){qa.landed++;const fresh=Math.exp(-34*(raw-hitAt))*(kind===0?.12:kind===1?1:1.34);
     xHit+=(across*.5+.5)*fresh;yHit+=(up*.5+.5)*fresh;shine+=fresh;
    }
   }
   const age=(raw-born)/(thrown?flight:(.48+.31*e+(kind===2?.40:0))/flightSeconds),life=clamp(age),live=age>0&&age<1;
   const drag=kind===0?.80:kind===1?1.75:2.45,travel=thrown?life*(.49+.51*life):(1-Math.exp(-drag*life))/(1-Math.exp(-drag));
   const liveFade=smooth(0,.14,life)*(1-smooth(.64,1,life));
   const jitter=Math.sin(life*4.6+c*9.4)*life*(1-life), parabolic=life*(1-life)*4;
   let x,y,z;
   if(thrown){
    const grow=kind===0?.30:kind===1?.83:1.05;
    const sheared=life*(1-life)*4*(kind===0?.42:1.12)*((c-.5)*1.93+(f-.5)*.57-.20);
    x=lerp(sx,rx,travel)+sheared+jitter*(kind===0?.12:.37+e*.50);
    z=lerp(sz,-pointDepth,travel);
    y=lerp(sy,ry,travel)+parabolic*grow*(.24+.65*f)+jitter*(kind===2?.21:.13);
   }else{
    // Heavier wet grains stay low along the runner's outward wake instead of all magically reaching the lens.
    const dir=Math.sign(lerp(p.x,q.x,u))||-1;
    const swerve=kind===2?1.50+1.37*f:.30+1.13*f;
    x=sx+travel*(dir*swerve+(c-.5)*1.28)+jitter*.76;
    z=sz+travel*(.57+1.34*d);
    const lift=kind===0?.09+e*.23:kind===2?.09+e*.28:.26+e*.52;
    y=sy+parabolic*lift+life*life*(kind===2?.18*e:-.048);
   }
   if(live){qa.visible++;qa.scrape=Math.max(qa.scrape,slip);qa.minLift=qa.minLift===null?y-sy:Math.min(qa.minLift,y-sy);if(kind===0)qa.granules++;else if(kind===1)qa.powder++;else qa.mist++;}
   if(kind===0){
    dummy.position.set(x,y,z);dummy.rotation.set(life*(.7+e*7),life*(2+f*9),life*(1+d*8));const sz0=(live?.006+.013*e*e:0)*liveFade;
    dummy.scale.set(sz0,sz0*(.71+.51*f),sz0*(.80+.42*a));dummy.updateMatrix();spray.setMatrixAt(i,dummy.matrix);
   }else{
    const out=kind===1?powder:mist,j=kind===1?i-nClump:i-nClump-nPowder;
    out.coords.set([x,y,z],j*3);out.power[j]=live?liveFade*(kind===2?(thrown?.074+.124*f:.11+.23*f):.36+.54*f):0;
    out.sizes[j]=kind===2?(144+231*d)*(1+life*.94):4+31*d**2;
   }
  }
  spray.instanceMatrix.needsUpdate=true;for(const o of [powder,mist])for(const attr of Object.values(o.g.attributes))attr.needsUpdate=true;
  qa.hitPlayback=Number.isFinite(firstHit)?firstHit:null;
  qa.firstHit=qa.hitPlayback===null?null:motionProgress(qa.hitPlayback);
  if(shine>0)qa.hitUv=[xHit/shine,yHit/shine];
  // A slightly quicker final rise; it still starts only when 3D snow hits.
  const elapsed=qa.hitPlayback===null?0:clamp((raw-qa.hitPlayback)/(coverRiseSeconds/flightSeconds));
  qa.cover=elapsed*.58+smooth(0,1,elapsed)*.42;return qa.cover;
 }
 const windOrigin=new T.Vector3(),windPoint=new T.Vector3(),puffInView=new T.Vector3();
 const wakeMin=snowOnset,wakeN=79,wakeContacts=Array.from({length:wakeN},()=>({a:new T.Vector3(),b:new T.Vector3()}));
 let wakeScale=-1,plumeQA={rows:0,origin:null,head:null,travel:0,width:0,height:0,pressure:0,toward:0,leadTip:null,leadOrigin:null,leadTravel:0};
 function setupWake(scale){
  if(Math.abs(wakeScale-scale)<1e-8)return;wakeScale=scale;
  for(let i=0;i<wakeN;i++){
   const t=lerp(wakeMin,contactMax,i/(wakeN-1)),q=wakeContacts[i];sampleRunner(t,scale,q);
   const a=heading(t-.003,path(t-.003)),b=heading(t+.003,path(t+.003));
   q.turn=Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))/.006;
  }
 }
 function plumeFrame(raw,scale,timing){
  ribbon.visible=raw>=timing.onsetPlayback&&raw<timing.impactPlayback+.17/flightSeconds;
  plumeQA={rows:0,origin:null,head:null,travel:0,width:0,height:0,pressure:0,toward:0,leadTip:null,leadOrigin:null,leadTravel:0};
  if(!ribbon.visible)return;
  setupWake(scale);rbMaterial.uniforms.wakeAge.value=raw;let nearest=Infinity;
  const buildup=clamp((raw-timing.onsetPlayback)/(timing.impactPlayback-timing.onsetPlayback));
  const sinceOnset=(raw-timing.onsetPlayback)*flightSeconds;
  // Give the freshly lifted pocket more body without enlarging the approaching wave.
  const rearBloom=smooth(0,.08,sinceOnset)*(1-smooth(.67,1.39,sinceOnset));
  const focal=tangent(),frostDepth=Math.max(.34,camera.near*1.12),filmY=-.76;
  for(let layer=0;layer<2;layer++)for(let row=0;row<ribbonRows;row++){
   const rank=row/(ribbonRows-1),birth=lerp(snowOnset,.844,rank**1.8),born=playbackProgress(birth);
   const n=clamp((birth-wakeMin)/(contactMax-wakeMin))*(wakeN-1),i=Math.floor(n),g=n-i,p=wakeContacts[i],q=wakeContacts[Math.min(wakeN-1,i+1)];
   windOrigin.copy(p.a).lerp(q.a,g);
   const dx=pos.x-windOrigin.x,dz=pos.z-windOrigin.z,len=Math.max(.001,Math.hypot(dx,dz));
   const sideX=dz/len,sideZ=-dx/len,seed=(row*.61803399+layer*.33)%1;
   const hit=timing.impactPlayback+(rank*.1+layer*.036)/flightSeconds;
   const age=clamp((raw-born)/Math.max(.045,hit-born)),alive=raw>born&&raw<hit;
   const shove=age*(.40+.60*age),lift=Math.sin(Math.PI*age),curl=Math.sin(raw*14+rank*7+layer*.60);
   const rz=-frostDepth*.91,rx=(.68+(seed-.5)*.68-rank*.33)*focal*-rz*camera.aspect,ry=(filmY+(seed-.5)*.30)*focal*-rz;
   // Designed endpoint is lower-right of the actual camera, reached only after the physical flight interval.
   windPoint.set(rx,ry,rz).applyQuaternion(rot).add(pos);
   const pocket=rearBloom*(1-smooth(.45,.80,age));
   const flickOut=(1-Math.exp(-Math.max(0,raw-born)*flightSeconds*9))*pocket;
   const spill=(.14+rank*.48+layer*.11)*lift+(.30+layer*.10)*flickOut;
   const x=lerp(windOrigin.x,windPoint.x,shove)+sideX*spill,
    y=lerp(windOrigin.y,windPoint.y,shove)+lift*(.14+layer*.31+curl*.11)+flickOut*(.05+layer*.08),
    z=lerp(windOrigin.z,windPoint.z,shove)+sideZ*spill;
   const flick=(1-Math.exp(-Math.max(0,raw-born)*flightSeconds*10))*(1-smooth(.12,.46,age));
   const widthRaw=(1+.42*pocket)*(.19+.14*flick+(.47+layer*.29)*age+(.80+.10*layer)*age*age)*(.79+.34*seed);
   const heightRaw=(1+.43*pocket)*(.122+.12*flick+(.19+.20*layer)*age+(.43+.19*layer)*age*age)*(.81+.31*seed);
   puffInView.set(x,y,z).sub(pos).applyQuaternion(invRot);
   const depth=-puffInView.z,near=1-smooth(.49,2.43,depth);
   // Keep the last wisps low and finite-size through the lens's near perspective.
   // The actual film is the only layer allowed to obscure the full view.
   const width=Math.min(widthRaw,Math.max(.025,depth*focal*camera.aspect*lerp(1.72,.63,near)));
   const puffHeight=Math.min(heightRaw,Math.max(.023,depth*focal*lerp(1.05,.22,near)));
   if(layer===0&&row===0){plumeQA.leadTip=[x,y,z];plumeQA.leadOrigin=windOrigin.toArray();
    plumeQA.leadTravel=Math.hypot(x-windOrigin.x,y-windOrigin.y,z-windOrigin.z);}
   const scrape=lerp(p.slip,q.slip,g),force=.54+.46*smooth(6,24,scrape);
   const power=alive?(layer===0?.42:.34)*force*smooth(0,.028,age)*(1-smooth(.85,1.,age))*(.48+.52*buildup)*(1+.48*flick)*(1+.10*pocket)*smooth(.275,.73,depth):0;
   if(power>.024){plumeQA.width=Math.max(plumeQA.width,widthRaw*2);plumeQA.height=Math.max(plumeQA.height,heightRaw*2);plumeQA.pressure=Math.max(plumeQA.pressure,power);}
   if(layer===0&&power>.019){plumeQA.rows++;
    if(!plumeQA.origin)plumeQA.origin=windOrigin.toArray();
    const d=(pos.x-x)**2+(pos.z-z)**2;if(d<nearest){nearest=d;plumeQA.head=[x,y,z];plumeQA.toward=len-Math.sqrt(d);}
    plumeQA.travel=Math.max(plumeQA.travel,Math.hypot(x-windOrigin.x,y-windOrigin.y,z-windOrigin.z));
   }
   for(let corner=0;corner<4;corner++){
    const across=corner%2?1:-1,high=corner>1?1:-1;
    const xx=width*(across+.18*high*Math.sin(birth*71+layer)),yy=puffHeight*high;
    const k=(layer*ribbonRows+row)*4+corner;
    windPoint.set(x+sideX*xx+dx/len*yy*.33,y+yy,z+sideZ*xx+dz/len*yy*.33).sub(pos).applyQuaternion(invRot);
    rbPos[k*3]=windPoint.x;rbPos[k*3+1]=windPoint.y;rbPos[k*3+2]=windPoint.z;rbEnergy[k]=power;
   }
  }
  rbGeo.attributes.position.needsUpdate=true;rbGeo.attributes.streamEnergy.needsUpdate=true;
 }
 function plumeDiagnostics(){return {...plumeQA,origin:plumeQA.origin?.slice()??null,head:plumeQA.head?.slice()??null,leadTip:plumeQA.leadTip?.slice()??null,leadOrigin:plumeQA.leadOrigin?.slice()??null};}
 function snowDiagnostics(){return {...lastSnow,hitUv:lastSnow.hitUv.slice()};}
 // CPU mirror of the visible leading edge for timeline and crop regressions.
 function snowDensityAt(u,v){
  const cover=lastSnow.cover;if(cover<=0)return 0;
  const frac=x=>x-Math.floor(x),hash=(x,y)=>frac(Math.sin(x*127.1+y*311.7)*43758.5453);
  const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=smooth(0,1,frac(x)),b=smooth(0,1,frac(y));return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b);};
  const x=(u-.5)*camera.aspect,y=v-.5,qx=x+noise(x*4+4.1,y*4+4.1)*.035,qy=y+noise(x*4+6.1,y*4+6.1)*.035;
  const rough=noise(qx*9,qy*9)*.42+noise(qx*19,qy*19)*.31+noise(qx*49,qy*49)*.17+noise(qx*125,qy*125)*.1;
  const surge=(.112*(noise(x*6.2,cover*3.1)-.5)+.058*(noise(x*21+(v+cover)*3.2,cover*7.1)-.5)+(u-.5)*.101)*smooth(0,.17,cover)*(1-smooth(.83,1,cover));
  const gap=cover*1.211-.081+surge-v+(rough-.5)*.061;
  return Math.max(smooth(-.034,.057,gap),smooth(-.078,.018,gap)*.22*smooth(0,.10,cover));
 }
 const steps=44,grooveGeo=new T.BufferGeometry(),grooveN=(steps-1)*12,grooveP=new Float32Array(grooveN*3),grooveUV=new Float32Array(grooveN*2);
 grooveGeo.setAttribute('position',new T.BufferAttribute(grooveP,3).setUsage(T.DynamicDrawUsage));grooveGeo.setAttribute('uv',new T.BufferAttribute(grooveUV,2));
 const grooveMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,uniforms:{opacity:{value:0}},
  vertexShader:'varying vec2 way;void main(){way=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 way;uniform float opacity;void main(){float x=abs(way.x-.5)*2.;float line=1.-smoothstep(.21,1.,x);float y=pow(max(0.,sin(3.14159*way.y)),.51);float streak=.77+.19*sin(way.y*227.)+.039*sin(way.y*487.);gl_FragColor=vec4(.44,.51,.58,opacity*line*y*streak);#include <colorspace_fragment>
 }`.replace(';#include',';\n#include')});
 const groove=new T.Mesh(grooveGeo,grooveMat);groove.frustumCulled=false;groove.visible=false;scene.add(groove);const laneA=[],laneB=[],pcm=new T.Vector3();
 for(let rail=0;rail<2;rail++)for(let k=0;k<steps-1;k++)for(let j=0;j<6;j++){const idx=(rail*(steps-1)*6+k*6+j)*2;grooveUV.set([[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]][j],idx);grooveUV[idx+1]=(k+grooveUV[idx+1])/(steps-1)}
 function updateGroove(t,scale){
  groove.visible=t>.608&&t<.990;if(!groove.visible)return;
  const end=Math.min(t,.872);
  for(let j=0;j<steps;j++){const pr=lerp(.596,end,j/(steps-1));
   for(let rail=0;rail<2;rail++){shoe(pr,scale,rail===0?-1:1,-1.24,pcm);
    (rail===0?laneA:laneB)[j]??=new T.Vector2();(rail===0?laneA:laneB)[j].set(pcm.x,pcm.z);}
  }
  for(let rail=0;rail<2;rail++){const path=rail===0?laneA:laneB;
   for(let j=0;j<steps-1;j++){const a=path[j],b=path[j+1],x=b.x-a.x,z=b.y-a.y,len=Math.max(.00001,Math.hypot(x,z));
    for(let k=0;k<6;k++){const i=(rail*(steps-1)*6+j*6+k)*3,point=k===0||k===1||k===3?a:b,side=k===0||k===2||k===5?-1:1,off=side*.073*scale;
     const wx=point.x-z/len*off,wz=point.y+x/len*off;grooveP[i]=wx;grooveP[i+1]=(options.groundHeight?.(wx,wz)??0)+.016;grooveP[i+2]=wz;
    }
   }
  }
  grooveGeo.attributes.position.needsUpdate=true;grooveMat.uniforms.opacity.value=.48*smooth(.608,.69,t)*(1-smooth(.89,.99,t));
 }
 function update(t,viewportHeight=0,clearOut=0,time=0){
  clock=time;const timing=flightTiming(),raw=Math.max(-lead,Math.min(timing.endPlayback,t));t=motionProgress(raw);clearOut=clamp(clearOut);if(rig.parent!==group)group.add(rig);
  introGroup.visible=false;group.visible=true;camera.updateWorldMatrix(true,false);camera.getWorldPosition(pos);camera.getWorldQuaternion(rot);invRot.copy(rot).invert();group.position.copy(pos);group.quaternion.copy(rot);
  const at=path(t);
  if(raw>1){const run=(raw-1)*routeLength/(1+lead),dir=Math.hypot(at[2],at[3]);at[0]+=run*at[2]/dir;at[1]+=run*at[3]/dir;}
  const [px,pz]=at,scale=carriageScale(),y=terrain(px,pz)+.032+.027*smooth(.09,.36,t)-.026*smooth(.55,.73,t);
  rig.position.copy(toLocal.set(px,y,pz).sub(pos).applyQuaternion(invRot));
  rigEuler.set(roll(t),heading(t,at),.025*smooth(.16,.34,t)-.051*smooth(.48,.64,t)+.026*smooth(.69,.90,t),'YXZ');
  rig.quaternion.copy(rigHeading.setFromEuler(rigEuler)).premultiply(invRot);rig.scale.setScalar(scale);rig.visible=raw<Math.min(timing.endPlayback,1.16);group.updateMatrixWorld(true);articulateDeer(t,at,scale,y,raw);
  updateGroove(t,scale);
  const lightEnd=Math.min(1.14,timing.impactPlayback+.82/flightSeconds),localLight=smooth(-lead,-lead+.12,raw)*(1-smooth(lightEnd-.115,lightEnd,raw));
  key.intensity=60*localLight;fill.intensity=4.8*localLight;key.position.copy(rig.position);key.position.x+=2;key.position.y+=3;key.position.z+=4;
  const depth=Math.max(.35,camera.near*1.12),height=2*depth*tangent();
  const cover=snowFrame(t,raw,scale,depth,timing);plumeFrame(raw,scale,timing);
  sheet.position.z=-depth;sheet.scale.set(height*camera.aspect*filmOverscan,height*filmOverscan,1);
  brush.points.visible=raw>=timing.fullPlayback&&time-prevBrush<.57;
  if(brush.points.visible){for(let i=0;i<brushN;i++){const q=puffs[i],a=clamp((time-q.at)/.51),d=depth*.91;
   brush.coords.set([(q.u+q.x*a-.5)*height*camera.aspect*.91,(q.v+q.y*a-.5-.037*a*a)*height*.91,-d],i*3);brush.power[i]=.55*(1-a)**1.5;brush.sizes[i]=d*(2+(i%4));}
   for(const x of Object.values(brush.g.attributes))x.needsUpdate=true;
  }
  film.uniforms.cover.value=cover;film.uniforms.clearOut.value=clearOut;film.uniforms.aspect.value=camera.aspect;film.uniforms.age.value=time;sheet.visible=cover>0;
  // The pale card must never shine through the still-open part of the frame.
  paperGroup.visible=raw>=timing.fullPlayback;let alpha=smooth(timing.fullPlayback,Math.min(timing.endPlayback,timing.fullPlayback+.064/flightSeconds),raw);paperMesh.material.opacity=alpha;paperShadow.material.uniforms.shade.value=.33*alpha;
  const {angle,offset,width:widthRatio,height:heightRatio}=paperPose(camera.aspect,depth);
  const paperScale=height*(depth+.052)/depth;
  paperGroup.position.set(offset*paperScale,0,-depth-.052);paperGroup.rotation.z=angle;
  paperGroup.scale.set(paperScale*widthRatio,paperScale*heightRatio,1);
  // Once the wipe finishes, composite the same stationery at display density.
  // The scene's adaptive WebGL resolution still applies to the moving snow.
  const previewWanted=Boolean(letterPreview&&paperGroup.visible&&clearOut===1&&viewportHeight>0);
  const width=widthRatio*viewportHeight,heightPx=heightRatio*viewportHeight;
  if(!paperCanvas||paperGroup.visible){
   const displayDensity=Math.max(width/paperWLogical,heightPx/paperHLogical)*(globalThis.devicePixelRatio||1);
   drawLetter(previewWanted?Math.min(3,Math.max(1,displayDensity*1.25)):0);
  }
  if(previewWanted&&paperCanvas){
   if(!previewMounted){letterPreview.append(paperCanvas);previewMounted=true;}
   const left=offset*viewportHeight,layout=[width,heightPx,left,angle].join('/');
   if(layout!==previewLayout){
    previewLayout=layout;
    letterPreview.style.width=width+'px';letterPreview.style.height=heightPx+'px';
    letterPreview.style.left='calc(50% + '+left+'px)';
    letterPreview.style.transform='translate(-50%,-50%) rotate('+(-angle)+'rad)';
   }
  }
  const showingPreview=previewWanted&&previewMounted;
  paperMesh.visible=!showingPreview;
  if(letterPreview&&letterPreview.hidden===showingPreview)letterPreview.hidden=!showingPreview;
 }
 const letterLocalRay=new T.Ray(),letterInverse=new T.Matrix4();
 function letterContains(ray){
  if(!paperGroup.visible)return false;
  paperMesh.updateWorldMatrix(true,false);
  letterLocalRay.copy(ray).applyMatrix4(letterInverse.copy(paperMesh.matrixWorld).invert());
  const {origin,direction}=letterLocalRay;
  if(Math.abs(direction.z)<1e-6)return false;
  const d=-origin.z/direction.z;
  return d>=0&&Math.abs(origin.x+d*direction.x)<=.505&&Math.abs(origin.y+d*direction.y)<=.505;
 }
 function dispose(){
  disposed=true;customPaperPhoto=defaultPaperPhoto=null;
  scene.remove(group);scene.remove(introGroup);scene.remove(groove);grooveGeo.dispose();grooveMat.dispose();let gs=new Set(),ms=new Set();
  for(const root of [group,introGroup])root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);if(o.isInstancedMesh)o.dispose()});
  gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());maskTexture.dispose();paperTexture?.dispose();
  if(previewMounted){letterPreview.hidden=true;paperCanvas.remove();}
  paperBackground=paperCanvas=paperTexture=null;
 }
 return {group,rig,reindeer:deer?.root,letterContains,update,trace,sampleMask,resetTrace,maskTexture,setIntro,setLetter,snowDiagnostics,plumeDiagnostics,snowDensityAt,motionProgress,playbackProgress,flightTiming,flightEnd,dispose};
}
