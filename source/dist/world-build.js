// Deterministic, area-weighted particles from the actual surfaces on screen.
export const worldWindows={ground:[.02,.58],mountain:[.17,.72],forest:[.32,.86],santa:[.61,.99]};
const smooth=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
const budget={ground:5100,mountain:6900,forest:4200,santa:1700};
const tint={ground:0xd8dbe0,mountain:0xbac2c9,forest:0x53645f,santa:0xb34334};
function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296}
export function makeWorldBuild(T,scene,layers,{density=1}={}){
 const R=random(86115), groups=new Map(), p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3(),triangle=new T.Triangle(),color=new T.Color();
 scene.updateMatrixWorld(true);
 for(const {mesh,phase,color:override} of layers){
  if(!mesh?.geometry?.attributes?.position||!worldWindows[phase])continue;
  const g=mesh.geometry,v=g.attributes.position,idx=g.index;let sum=0;const tris=[];
  for(let i=0;i<(idx?.count??v.count)-2;i+=3){
   const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
   triangle.a.fromBufferAttribute(v,a);triangle.b.fromBufferAttribute(v,b);triangle.c.fromBufferAttribute(v,c);
   const area=triangle.getArea();if(area<1e-7)continue;sum+=area;tris.push([a,b,c,sum]);
  }
  if(!sum)continue;
  const list=groups.get(phase)||[];list.push({mesh,v,tris,sum,override});groups.set(phase,list);
 }
 const active=[];
 for(const [phase,list] of groups){
  const n=Math.round(budget[phase]*density),pos=new Float32Array(n*3),col=new Float32Array(n*3),meta=new Float32Array(n*3);const [start,end]=worldWindows[phase];
  const total=list.reduce((n,o)=>n+Math.pow(o.sum,.65),0);
  for(let i=0;i<n;i++){
   let z=R()*total;const {mesh,v,tris,sum,override}=list.find(o=>(z-=Math.pow(o.sum,.65))<=0)||list.at(-1);
   let a=0,b=tris.length-1,x=R()*sum;while(a<b){const m=(a+b)>>1;if(tris[m][3]<x)a=m+1;else b=m}
   const [i0,i1,i2]=tris[a];p.fromBufferAttribute(v,i0);q.fromBufferAttribute(v,i1);r.fromBufferAttribute(v,i2);let u=R(),w=R();if(u+w>1){u=1-u;w=1-w;}p.multiplyScalar(1-u-w).addScaledVector(q,u).addScaledVector(r,w);
   if(mesh.isInstancedMesh){const mat=new T.Matrix4();mesh.getMatrixAt(Math.floor(R()*mesh.count),mat);p.applyMatrix4(mat)}
   p.applyMatrix4(mesh.matrixWorld);p.toArray(pos,i*3);
   if(override)color.set(override);else if(mesh.geometry.attributes.color)color.fromBufferAttribute(mesh.geometry.attributes.color,i0);else color.set(mesh.material?.color||tint[phase]);color.toArray(col,i*3);
   meta.set([R(),R(),R()],i*3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('pigment',new T.BufferAttribute(col,3));geo.setAttribute('seed',new T.BufferAttribute(meta,3));
  const point=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{build:{value:0},time:{value:0},pointScale:{value:1}},
   vertexShader:`attribute vec3 pigment,seed; uniform float build,time,pointScale; varying vec3 p;varying float a;
   void main(){float t=smoothstep(seed.z*.32,.65+seed.z*.35,build); vec3 dst=position;float swirl=(1.-t)*sin(time*.85+seed.x*21.);
   dst.y+=(1.-t)*(2.+seed.y*7.);dst.x+=swirl*(.44+2.1*seed.z);dst.z+=(1.-t)*sin(seed.y*19.+time)*1.8;
   vec4 q=modelViewMatrix*vec4(dst,1.);gl_Position=projectionMatrix*q;
   gl_PointSize=clamp(pointScale*(12.+40.*seed.x*seed.x)/max(2.,-q.z),1.,5.);
   p=pigment;a=(.44+.48*seed.y)*smoothstep(0.,.13,build)*(1.-smoothstep(.77,1.,build));}`,
   fragmentShader:`varying vec3 p;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(p,.86*a*(1.-smoothstep(.30,1.,r)));
   #include <colorspace_fragment>
   }`}));
  point.name='Surface formation / '+phase;point.frustumCulled=false;scene.add(point);
  const meshes=[...new Set(list.map(l=>l.mesh))];
  // Ordered dithering keeps true depth and prevents the whole snow surface
  // from becoming an incorrect see-through blend during formation.
  const materials=new Map();
  for(const mesh of meshes){const old=mesh.material;if(!old||Array.isArray(old)||materials.has(old))continue;
   const uniform={value:1}, stage=old.onBeforeCompile.bind(old);old.onBeforeCompile=(shader,renderer)=>{stage(shader,renderer);shader.uniforms.buildDensity=uniform;shader.fragmentShader='uniform float buildDensity;\n'+shader.fragmentShader.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/,m=>m+'\nif (buildDensity < fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))) discard;\n');};
   old.customProgramCacheKey=()=> 'world-build-dither/'+phase+'/'+stage.toString();materials.set(old,uniform);
  }
  active.push({point,start,end,meshes,materials});
 }
 return {update(t,progress,scale=1){for(const o of active){const f=Math.min(1,Math.max(0,(progress-o.start)/(o.end-o.start))),d=smooth(.56,1.,f);o.point.visible=f>0&&f<1;o.point.material.uniforms.build.value=f;o.point.material.uniforms.time.value=t;o.point.material.uniforms.pointScale.value=scale;
 for(const m of o.meshes)m.visible=d>.001;for(const u of o.materials.values())u.value=d;
 }},active};
}
