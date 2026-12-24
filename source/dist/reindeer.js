// All dimensions are local. Forward +X, upright +Y, gait phase in radians.
export function createReindeer(THREE) {
  const T=THREE, root=new T.Group(), trunk=new T.Group();
  root.name='Winter reindeer'; root.add(trunk); trunk.scale.x=.83;
  const geo=new T.SphereGeometry(1,24,16);
  function material(color, extra={}) {return new T.MeshStandardMaterial({color,roughness:.93,...extra});}
  const fur=material(0x886045), pale=material(0xbca58a), dark=material(0x4e382e), hoof=material(0x322b28), hide=material(0x57372a), brass=material(0xb59960,{metalness:.56,roughness:.43}), black=material(0x221d19,{roughness:.44});
  // Deterministic micro-grain with short, tapered guard hairs. Seamless, offline texture.
  const N=128, data=new Uint8Array(N*N*4);let seed=91;
  function rng(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<data.length;i+=4){const c=215+Math.floor(rng()*35);data.set([c,c,c,255],i);}
  for(let j=0;j<3400;j++){let x=rng()*N|0,y=rng()*N|0;const c=192+Math.floor(rng()*48);for(let k=0;k<3;k++){const i=4*(((y+k)%N)*N+(x+(k>>1))%N);data.set([c,c,c,255],i);}}
  const tex=new T.DataTexture(data,N,N);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,2);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  fur.map=pale.map=tex;
  fur.bumpMap=pale.bumpMap=tex;fur.bumpScale=.025;pale.bumpScale=.022;
  const tawny=material(0xa47a58,{map:tex}), red=material(0x684633,{map:tex}), earLining=material(0x75554a), eye=material(0x27180f,{roughness:.22}), iris=material(0x613d24,{roughness:.29}), stitch=material(0xb98757), milk=material(0xd7c4a1,{map:tex});
  const peltGeo=geo.clone(), colors=[];
  const positions=peltGeo.attributes.position;
  const belly=new T.Color(0xdec3a0), buff=new T.Color(0xb0825d), back=new T.Color(0x78513a);
  for(let i=0;i<positions.count;i++){
    const y=positions.getY(i), x=positions.getX(i); 
    const blend=T.MathUtils.smoothstep(y+.08*x,-.65,.14);
    const c=belly.clone().lerp(buff,blend).lerp(back,T.MathUtils.smoothstep(y,.00,.95)*.88);
    colors.push(c.r,c.g,c.b);
  }
  peltGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const pelt=material(0xffffff,{vertexColors:true,map:tex,bumpMap:tex,bumpScale:.034});
  function egg(p,m,x,y,z,a,b,c,tilt=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(a,b,c);o.rotation.z=tilt;p.add(o);return o;}
  const vec=a=>new T.Vector3(...a);
  function rod(p,m,a,b,r,s){const v=vec(b).sub(vec(a)),o=new T.Mesh(new T.CylinderGeometry(s,r,v.length(),7),m);o.position.copy(vec(a)).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());p.add(o);return o;}
  const body=egg(trunk,pelt,-.04,1.01,0,.80,.36,.26);body.geometry=peltGeo;
  const shoulder=egg(trunk,pelt,.43,1.05,0,.35,.405,.274,.14);shoulder.geometry=peltGeo;
  egg(trunk,pale,.57,1.32,0,.232,.403,.214,-.44);
  const neck=egg(trunk,pelt,.681,1.414,0,.212,.373,.211,-.38);neck.geometry=peltGeo;
  egg(trunk,tawny,-.761,1.14,0,.173,.087,.082,-.59);
  egg(trunk,milk,-.799,1.109,0,.117,.051,.070,-.62);
  for(let q of [-1,1]){
    for(let i=0;i<4;i++)egg(trunk,pale,.57-i*.031,1.467-i*.083,q*(.150+i*.009),.09-i*.008,.165-i*.007,.036,-.45);
  }
  const head=new T.Group();head.position.set(.80,1.63,0);trunk.add(head);
  egg(head,tawny,.059,.004,0,.242,.179,.154,-.14);
  egg(head,fur,.216,-.018,0,.221,.129,.124,-.37);
  egg(head,pale,.284,-.100,0,.178,.073,.111,-.08);
  egg(head,red,.351,-.065,0,.105,.075,.111,-.11);
  egg(head,black,.442,-.075,0,.064,.061,.096,-.12);
  const rootBrown=new T.Color(0x71523b), antlerMid=new T.Color(0x9f805d), antlerTip=new T.Color(0xd4bd95);
  const antlerMat=material(0xffffff,{vertexColors:true});
  function antler(path,radius,base){
    const curve=new T.CatmullRomCurve3(path.map(vec)), o=new T.TubeGeometry(curve,Math.max(6,path.length*4),1,8,false);
    const a=o.attributes.position, color=[];
    for(let i=0;i<a.count;i++){
      const t=Math.floor(i/9)/(a.count/9-1), c=curve.getPointAt(t), sc=.045+.955*Math.pow(1-t,.6);
      const p=new T.Vector3().fromBufferAttribute(a,i).sub(c).multiplyScalar(sc*radius).add(c);a.setXYZ(i,p.x,p.y,p.z);
      const tone=(base?rootBrown:antlerMid).clone().lerp(antlerTip,Math.pow(t,.76)); color.push(tone.r,tone.g,tone.b);
    }
    o.setAttribute('color',new T.Float32BufferAttribute(color,3));head.add(new T.Mesh(o,antlerMat));
  }
  for(const q of [-1,1]){
    egg(head,tawny,.111,-.061,.120*q,.140,.082,.036,-.37);
    egg(head,red,.148,.053,.142*q,.067,.040,.021,-.24);
    egg(head,eye,.152,.050,.156*q,.047,.035,.023,-.24);
    egg(head,iris,.167,.049,.171*q,.025,.024,.010,-.22);
    egg(head,eye,.173,.050,.178*q,.012,.017,.006);
    egg(head,milk,.173,.061,.181*q,.006,.006,.004);
    egg(head,black,.464,-.065,.080*q,.026,.016,.012,-.24);
    const mouth=egg(head,red,.345,-.128,.091*q,.101,.009,.006,.082);mouth.rotation.y=-q*.26;
    const ear=new T.Group(); ear.position.set(-.113,.102,q*.155);ear.rotation.z=-.50;ear.rotation.y=q*.93;head.add(ear);
    egg(ear,fur,-.072,.012,0,.162,.064,.039,-.11);
    egg(ear,earLining,-.083,.018,q*.027,.116,.045,.013,-.11);
    egg(ear,pale,-.018,.013,q*.028,.056,.029,.014,-.08);
    egg(head,fur,-.041,.149,.079*q,.043,.036,.039);
    let paths=[
      [[-.045,.135,.08],[-.13,.34,.16],[-.32,.47,.236],[-.48,.60,.277],[-.57,.79,.29]],
      [[-.32,.47,.236],[-.31,.61,.247],[-.33,.73,.24]],
      [[-.48,.60,.277],[-.50,.73,.34],[-.50,.81,.34]],
      [[-.13,.34,.16],[.045,.42,.19],[.16,.59,.21]],
      [[.045,.42,.19],[.14,.46,.26],[.19,.52,.28]]
    ];
    paths[0][4][0]+=q*.023;paths[2][2][1]+=q*.018;
    paths.push([[-.20,.39,.188],[-.23,.49,.13],[-.215,.57,.115]]);
    paths.forEach((line,j)=>antler(line.map(([x,y,z])=>[x,y,z*q]),j===0?.040:j===3?.027:.020,j===0));
  }
  // Chest girth: custom elliptical ribbon avoids intersecting flat end caps.
  const band=[],ix=[];for(let i=0;i<=32;i++){let t=i*Math.PI/16,cs=Math.cos(t),sn=Math.sin(t);for(let k of [-1,1])band.push(.425+.085*cs+.037*k,1.048+.416*cs,.283*sn);if(i){let a=2*i-2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(band,3));bg.setIndex(ix);bg.computeVertexNormals();hide.side=T.DoubleSide;trunk.add(new T.Mesh(bg,hide));
  for(let side of [-1,1]){
    const pts=[];for(let i=0;i<=32;i++){
      const t=i*Math.PI/16;pts.push(new T.Vector3(.425+.085*Math.cos(t)+.028*side,1.048+.420*Math.cos(t),.289*Math.sin(t)));
    }
    trunk.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),36,.0075,5,true),stitch));
  }
  const anchor=(z)=>{let a=new T.Object3D();a.position.set(.409,1.02,z);trunk.add(a);return a;};
  let harness=anchor(0),harnessL=anchor(.285),harnessR=anchor(-.285);
  for(let q of [-1,1]){
    egg(trunk,hide,.411,1.025,.285*q,.058,.070,.021);
    const ring=new T.Mesh(new T.TorusGeometry(.041,.010,6,16),brass); ring.position.set(.411,1.02,.306*q); trunk.add(ring);
    egg(trunk,brass,.415,1.089,.296*q,.012,.012,.007);
    egg(trunk,brass,.397,.957,.296*q,.012,.012,.007);
  }
  let legs=[];for(let front of [false,true])for(let q of [-1,1]){
    let hip=new T.Group(), knee=new T.Group();hip.position.set(front?.47:-.53,.95,q*.167);knee.position.set(front?-.015:.127,-.455,0);trunk.add(hip);hip.add(knee);
    let end=[knee.position.x,knee.position.y,0];rod(hip,fur,[0,0,0],end,.105,.058);egg(hip,fur,end[0]/2,-.13,0,.144,.25,.105,front?.06:.31);
    let h=front?.01:-.128;rod(knee,dark,[0,0,0],[h,-.23,0],.062,.045);rod(knee,dark,[h,-.23,0],[h+.034,-.427,0],.045,.036);for(const toe of [-1,1])egg(knee,hoof,h+.052,-.435,toe*.022,.077,.049,.028,.12);legs.push({hip,knee,front,q});
  }
  function update(phase=0,turn=0,stride=1){stride=Math.max(0,Math.min(1.25,stride));turn=Math.max(-1,Math.min(1,turn));
    trunk.position.y=stride*.045*(1-Math.cos(2*phase));trunk.rotation.x=turn*.065;
    head.rotation.y=turn*.20;head.rotation.z=.038*stride*Math.sin(2*phase);
    for(const {hip,knee,front,q} of legs){let p=phase+(front?0:Math.PI*.87)+(q>0?.95:0);hip.rotation.z=stride*(front?.55:.67)*Math.sin(p);knee.rotation.z=stride*(front?-1:.90)*Math.max(0,Math.cos(p));}
  }
  update(0,0,0);return {root,harness,harnessL,harnessR,update};
}
