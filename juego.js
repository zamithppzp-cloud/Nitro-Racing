const $=i=>document.getElementById(i),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const HW=9,MAX=92,LAPS=3,keys={};
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true})}
catch(e){$('msg').textContent='Este navegador no pudo iniciar los gráficos 3D. Prueba con otro o activa la aceleración por hardware.';$('go').hidden=true;throw e}
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.5,1500);
scene.background=new THREE.Color('#394357');scene.fog=new THREE.Fog('#394357',100,620);
scene.add(new THREE.HemisphereLight('#aab8ff','#3b4a38',.65));
const sun=new THREE.DirectionalLight('#fff2d6',.6);sun.position.set(1,2,1);scene.add(sun);

const path=new THREE.CatmullRomCurve3([[0,-260],[190,-250],[300,-130],[220,-20],[310,110],[220,250],[60,180],[-70,270],[-250,210],[-210,60],[-310,-80],[-220,-240]].map(p=>V(p[0],0,p[1])),true,'centripetal');
const LEN=path.getLength();
const frame=s=>{const u=((s/LEN)%1+1)%1,p=path.getPointAt(u),t=path.getTangentAt(u);return{p,t,r:V(-t.z,0,t.x)}};
const mat=c=>new THREE.MeshLambertMaterial({color:c});
const N=700,F=[];for(let i=0;i<=N;i++)F.push(frame(i/N*LEN));
function perlin(x,y,p){
  const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,fade=t=>t*t*t*(t*(t*6-15)+10),lerp=(a,b,t)=>a+(b-a)*t;
  const grad=(i,j,dx,dy)=>{const h=Math.sin(((X+i)%p)*127.1+((Y+j)%p)*311.7)*43758.5453,a=(h-Math.floor(h))*6.283;return Math.cos(a)*dx+Math.sin(a)*dy};
  return lerp(lerp(grad(0,0,fx,fy),grad(1,0,fx-1,fy),fade(fx)),lerp(grad(0,1,fx,fy-1),grad(1,1,fx-1,fy-1),fade(fx)),fade(fy));
}
function texture(color){
  const S=256,cv=document.createElement('canvas');cv.width=cv.height=S;
  const g=cv.getContext('2d'),img=g.createImageData(S,S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const u=x/S,w=y/S,big=perlin(u*4,w*4,4),mid=perlin(u*16,w*16,16),fine=perlin(u*64,w*64,64);
    img.data.set([...color(big,mid,fine),255],(y*S+x)*4);
  }
  g.putImageData(img,0,0);
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
}
const asphalt=texture((b,m,f)=>{const v=228+b*30+m*35+f*90;return[v,v,v]});
const grass=texture((b,m,f)=>{const l=b*60+m*45+f*55;return[58+l*.5+Math.max(0,b)*30,112+l*.8,96+l*.6]});
grass.repeat.set(90,90);
function ribbon(a,b,y,color){
  const pos=[],col=[],uv=[];
  for(let i=0;i<N;i++){
    const c=new THREE.Color(color(i)),q=[[i,a],[i,b],[i+1,a],[i+1,a],[i,b],[i+1,b]];
    for(const[j,o]of q){const f=F[j];pos.push(f.p.x+f.r.x*o,y,f.p.z+f.r.z*o);uv.push((f.p.x+f.r.x*o)/9,(f.p.z+f.r.z*o)/9);col.push(c.r,c.g,c.b)}
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  scene.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:asphalt,color:'#767c9c',vertexColors:true,side:THREE.DoubleSide})));
}
ribbon(-HW,HW,.05,i=>i%8<4?'#434b61':'#4b546b');
for(const e of[-1,1])ribbon(e*HW,e*(HW+1.4),.07,i=>i%4<2?'#e0565b':'#ffffff');
ribbon(-.15,.15,.09,i=>i%6<3?'#dfe3ea':'#434b61');
ribbon(-HW,HW,.1,i=>i<2?'#ffffff':i%8<4?'#434b61':'#4b546b');
const ground=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.MeshLambertMaterial({map:grass}));
ground.rotation.x=-Math.PI/2;scene.add(ground);

function mesh(geo,color,x,y,z,parent){const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);parent.add(m);return m}
const box=(w,h,l)=>new THREE.BoxGeometry(w,h,l);
let scenicGroup;
function scenery(seed){
  let n=seed%2147483646+1;
  const rnd=(a=0,b=1)=>a+(n=n*48271%2147483647)/2147483647*(b-a);
  if(scenicGroup){scene.remove(scenicGroup);scenicGroup.children.forEach(m=>{m.geometry.dispose();m.material.dispose();m.dispose()})}
  scenicGroup=new THREE.Group();scene.add(scenicGroup);
  const o=new THREE.Object3D();
  function instances(geo,list){
    const m=new THREE.InstancedMesh(geo,mat('#ffffff'),list.length);
    list.forEach((it,i)=>{
      o.position.copy(it.p);o.scale.setScalar(it.s||1);o.rotation.set(0,it.a||0,0);o.updateMatrix();
      m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(it.c));
    });
    m.frustumCulled=false;scenicGroup.add(m);
  }
  const pick=l=>l[Math.floor(rnd(0,l.length))];
  const free=(count,make)=>{
    const out=[];
    for(let i=0;i<count;i++){
      const f=F[Math.floor(rnd(0,N))],p=f.p.clone().addScaledVector(f.r,(rnd()<.5?-1:1)*rnd(19,110));
      if(F.every(q=>q.p.distanceTo(p)>18)&&p.distanceTo(F[0].p)>75)out.push(make(p));
    }
    return out;
  };
  const trees=free(1100,p=>({p,s:rnd(.6,1.6),c:pick(['#2b5a55','#336b60','#234a4c','#47765f'])}));
  instances(new THREE.CylinderGeometry(.45,.6,2.4,6).translate(0,1.2,0),trees.map(a=>({p:a.p,s:a.s,c:'#4a4250'})));
  instances(new THREE.ConeGeometry(2.8,7,7).translate(0,5.5,0),trees);
  instances(new THREE.DodecahedronGeometry(1.2),free(220,p=>({p,s:rnd(.4,1.8),a:rnd(0,6),c:pick(['#78829a','#646d85','#8b94a8'])})));
  const hills=[];
  for(let i=0;i<28;i++){const a=i/28*6.283+rnd(-.1,.1),r=rnd(520,640);hills.push({p:V(Math.cos(a)*r,0,Math.sin(a)*r),s:rnd(.6,1.5),c:pick(['#3f5570','#48607a','#536b84'])})}
  const hillGeo=new THREE.ConeGeometry(90,110,32,10).translate(0,50,0),hp=hillGeo.attributes.position;
  for(let i=0;i<hp.count;i++){
    const x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i),k=1+perlin(x/30+y/70+9,z/30+y/70+9,256)*.8+perlin(x/11+3,z/11+3,256)*.25;
    hp.setXYZ(i,x*k,y*(.85+k*.15),z*k);
  }
  hillGeo.computeVertexNormals();
  instances(hillGeo,hills);
  const tires=[];
  for(let i=0;i<N;i+=2){
    const turn=F[(i+4)%N].t.clone().sub(F[i].t).dot(F[i].r);
    if(Math.abs(turn)<.09)continue;
    const p=F[i].p.clone().addScaledVector(F[i].r,-Math.sign(turn)*(HW+5));
    for(let h=0;h<2;h++)tires.push({p:p.clone().setY(.4+h*.7),c:Math.floor(i/6)%2?'#e0565b':'#dfe5f0'});
  }
  instances(new THREE.CylinderGeometry(.9,.9,.65,10),tires);
  const steps=[],fans=[];
  for(let s=-40;s<=40;s+=8)for(const e of[-1,1])for(let row=0;row<4;row++){
    const f=frame(s),p=f.p.clone().addScaledVector(f.r,e*(HW+8+row*2.2)),a=Math.atan2(f.t.x,f.t.z);
    steps.push({p:p.clone().setY(row*.6),a,c:row%2?'#9aa3b2':'#b8c0cc'});
    for(let k=0;k<7;k++)if(rnd()<.8)fans.push({p:p.clone().addScaledVector(f.t,k-3).setY(row*1.2+1.1),c:pick(['#e0565b','#4f7fd9','#ffc247','#ffffff','#e8894a','#8f73c9'])});
  }
  instances(new THREE.BoxGeometry(2.2,1.2,7.6).translate(0,.6,0),steps);
  instances(new THREE.BoxGeometry(.6,.9,.6),fans);
}
scenery(1);
for(const e of[-1,1]){const f=F[2],p=f.p.clone().addScaledVector(f.r,e*(HW+6.5));mesh(box(1,8,1),'#222831',p.x,4,p.z,scene)}
const arch=mesh(box(HW*2+15,1.6,1),'#ffc247',F[2].p.x,8.4,F[2].p.z,scene);
arch.lookAt(arch.position.clone().add(F[2].t));

// pits: carril a la derecha de la recta principal
const dmg={f:0,b:0,l:0,r:0};
let lane=false,repair=0,pitted=false,crash=0;
const inZone=s=>{const m=((s%LEN)+LEN)%LEN;return m<80||m>LEN-70};
function hurt(k){if(crash>0||v<15)return;dmg[k]=Math.min(1,dmg[k]+.34);crash=.8}
function slab(s,off,w,h,l,c,y){const f=frame(s),p=f.p.clone().addScaledVector(f.r,off*HW),m=mesh(box(w,h,l),c,p.x,y,p.z,scene);m.rotation.y=Math.atan2(f.t.x,f.t.z)}
for(let s=-70;s<=80;s+=5){
  slab(s,1.45,HW*.6,.08,5.3,'#3a4058',.09);
  slab(s,1.15,.25,.1,5.3,'#ffc247',.14);
}
slab(20,1.45,HW*.55,.1,7,'#4aaec2',.13);
// muros: separan el carril de la pista, con entrada y salida abiertas
for(let s=-70;s<=80;s+=5){
  slab(s,1.75,.3,1.4,5.3,'#dfe5f0',.7);
  if(s>=-45&&s<=55)slab(s,1.13,.3,1.2,5.3,s%10?'#e0565b':'#dfe5f0',.6);
}
// techo sobre el puesto de reparación
slab(20,1.44,HW*.64,.3,22,'#22347a',6.6);
for(const s of[10,30])for(const o of[1.15,1.73])slab(s,o,.35,6.6,.35,'#8b94a8',3.3);
// carteles de PITS, mirando hacia los autos que llegan
{const cv=document.createElement('canvas');cv.width=512;cv.height=192;
const g=cv.getContext('2d');g.fillStyle='#ffc247';g.fillRect(0,0,512,192);
g.fillStyle='#1b2236';g.font='italic 800 150px "Saira Condensed",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('PITS',256,102);
const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),fog:false});
for(const[s,y]of[[-55,6],[8.8,8]]){
  const f=frame(s),p=f.p.clone().addScaledVector(f.r,1.44*HW).setY(y),sign=new THREE.Mesh(new THREE.PlaneGeometry(6,2.3),m);
  sign.position.copy(p);sign.lookAt(p.clone().sub(f.t));scene.add(sign);
}
for(const o of[1.15,1.73])slab(-54.8,o,.3,5,.3,'#8b94a8',2.5);}
function paintDmg(){
  for(const[k,id]of[['f','dF'],['b','dB'],['l','dL'],['r','dR']]){
    const e=$(id),n=dmg[k];
    e.style.fill=n?'#ff2d35':'';e.style.fillOpacity=n?.35+n*.65:'';
  }
  const hurtAny=dmg.f+dmg.b+dmg.l+dmg.r>0;
  $('dmsg').textContent=repair>0?'Reparando… '+Math.ceil(repair):lane?'Carril de pits':hurtAny?(inZone(d)?'Pits a la derecha':'Repara en los pits de la meta'):'Auto sin daños';
}
const envRT=new THREE.WebGLCubeRenderTarget(128),cube=new THREE.CubeCamera(1,1500,envRT);
scene.add(cube);let frameN=0;
const beamMat=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:'varying float h;varying vec3 n,e;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying float h;varying vec3 n,e;void main(){float edge=pow(abs(dot(normalize(n),normalize(e))),2.);float a=(.04+.4*h*h)*edge*smoothstep(8.,45.,length(e));gl_FragColor=vec4(1.,.9,.65,a);}'
});
const beamGeo=new THREE.ConeGeometry(8,1,24,1,true).translate(0,-.5,0),bulb=new THREE.MeshBasicMaterial({color:'#fff4cc',fog:false});
for(let i=0;i<28;i++){
  const f=F[Math.floor(i*N/28)+8],e=i%2?1:-1;
  const top=f.p.clone().addScaledVector(f.r,e*(HW+7)).setY(17),low=f.p.clone().addScaledVector(f.r,e*2);
  mesh(box(.5,17,.5),'#1b2030',top.x,8.5,top.z,scene);
  const lamp=new THREE.Mesh(box(1.6,.8,1.6),bulb);lamp.position.copy(top);scene.add(lamp);
  const dir=low.sub(top),beam=new THREE.Mesh(beamGeo,beamMat);
  beam.position.copy(top);beam.scale.y=dir.length();
  beam.quaternion.setFromUnitVectors(V(0,-1,0),dir.normalize());
  scene.add(beam);
}
scene.children.filter(m=>m.material&&m.material.map===asphalt).forEach(m=>{
  const count=m.geometry.attributes.position.count,up=new Float32Array(count*3);
  for(let i=0;i<count;i++)up[i*3+1]=1;
  m.geometry.setAttribute('normal',new THREE.BufferAttribute(up,3));
  Object.assign(m.material,{envMap:envRT.texture,combine:THREE.MixOperation,reflectivity:.3});m.material.needsUpdate=true;
});
const DROPS=1300,rp=new Float32Array(DROPS*6),drops=[];
for(let i=0;i<DROPS;i++)drops.push([Math.random()*60-30,Math.random()*25,Math.random()*60-30]);
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rp,3));
const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:'#cfe0ff',transparent:true,opacity:.35}));
rain.frustumCulled=false;scene.add(rain);
// charcos
const puddle=new THREE.CircleGeometry(1,24).rotateX(-Math.PI/2),water=new THREE.MeshBasicMaterial({color:'#1b2236',envMap:envRT.texture,combine:THREE.MixOperation,reflectivity:.8,transparent:true,opacity:.75,depthWrite:false});
for(let i=0;i<70;i++){
  const f=F[(i*97+13)%N],m=new THREE.Mesh(puddle,water);
  m.position.copy(f.p).addScaledVector(f.r,((i*53)%15)-7).setY(.12);
  m.rotation.y=Math.atan2(f.t.x,f.t.z);m.scale.set(.8+i%3*.6,1,2+i%5);scene.add(m);
}
// bordes irregulares de los charcos
{const p=puddle.attributes.position;
for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),k=1+perlin(x*2.3+7,z*2.3+7,256)*.9;
  p.setXYZ(i,x*k,0,z*k);
}}
// nubes: ruido en una cúpula que rodea el circuito
const clouds=texture((b,m,f)=>{const n=Math.max(0,Math.min(1,.5+b*1.1+m*.6+f*.2));return[40+n*75,49+n*78,68+n*86]});
clouds.repeat.set(4,2);
const skyMat=new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,uniforms:{map:{value:clouds}},
  vertexShader:'varying vec3 d;varying vec2 t;void main(){d=position;t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D map;varying vec3 d;varying vec2 t;void main(){vec3 r=normalize(d);float h=max(r.y,0.);float c=smoothstep(.36,.52,texture2D(map,t*vec2(4.,2.)).b);float s=max(dot(r,normalize(vec3(.35,.22,.9))),0.);vec3 col=mix(vec3(.55,.42,.42),vec3(.07,.11,.24),pow(h,.45));col=mix(col,vec3(.22,.25,.34),c*.8);col+=vec3(1.,.55,.25)*(pow(s,12.)*1.4+pow(s,900.)*14.)*(1.-c*.75);col=col/(1.+col*.35)*1.15;col=mix(vec3(.224,.263,.341),col,smoothstep(0.,.09,h));gl_FragColor=vec4(col,1.);}'
});
const dome=new THREE.Mesh(new THREE.SphereGeometry(900,32,16,0,Math.PI*2,0,Math.PI/2),skyMat);
scene.add(dome);
// brillo de los focos sobre el agua
const shine=new THREE.MeshBasicMaterial({color:'#ffc247',transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false});
for(let i=0;i<28;i++){
  const f=F[Math.floor(i*N/28)+8],m=new THREE.Mesh(puddle,shine);
  m.position.copy(f.p).addScaledVector(f.r,(i%2?1:-1)*3).setY(.14);
  m.rotation.y=Math.atan2(f.t.x,f.t.z);m.scale.set(1.3,1,13);scene.add(m);
}
// agua que levantan las ruedas
const sp=new Float32Array(600*3),sprayGeo=new THREE.BufferGeometry();sprayGeo.setAttribute('position',new THREE.BufferAttribute(sp,3));
const spray=new THREE.Points(sprayGeo,new THREE.PointsMaterial({color:'#dfe5f0',size:.2,transparent:true,opacity:.28,depthWrite:false}));
spray.frustumCulled=false;scene.add(spray);
function splash(){
  [me,...rivals.map(r=>r.mesh)].forEach((car,c)=>{
    const moving=state==='race'&&(c?rivals[c-1].v:v)>10,f=car.getWorldDirection(V(0,0,0));
    for(let i=0;i<60;i++){
      const a=Math.random(),side=(i%2?1:-1)*1.15+(Math.random()-.5)*(.4+a*2);
      const p=moving?car.position.clone().addScaledVector(f,-1.8-a*5):V(0,-9,0);
      sp.set([p.x+(moving?-f.z*side:0),moving?.2+Math.random()*(.3+a*1.3):-9,p.z+(moving?f.x*side:0)],(c*60+i)*3);
    }
  });
  sprayGeo.attributes.position.needsUpdate=true;
}
// reflejo planar: una cámara espejada bajo la pista
const rt=new THREE.WebGLRenderTarget(512,512),mcam=cam.clone(),floor=[new THREE.Plane(V(0,1,0),-.2)],size=new THREE.Vector2();
const wetMat=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,
  uniforms:{map:{value:rt.texture},res:{value:size},time:{value:0}},
  vertexShader:'varying vec3 w;varying float far;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;far=length(v.xyz);gl_Position=projectionMatrix*v;}',
  fragmentShader:'uniform sampler2D map;uniform vec2 res;uniform float time;varying vec3 w;varying float far;void main(){vec2 u=gl_FragCoord.xy/res;u.y=1.-u.y;u+=vec2(sin(w.z*2.3+time*7.)*sin(w.x*1.7-time*5.),sin(w.x*2.9+time*6.))*.0035;vec3 c=texture2D(map,u).rgb;float g=1.-abs(normalize(cameraPosition-w).y);gl_FragColor=vec4(c,(.2+.45*g*g)*(1.-smoothstep(90.,300.,far)));}'
});
const wet=new THREE.Mesh(scene.children.find(m=>m.material&&m.material.map===asphalt).geometry,wetMat);
wet.position.y=.11;wet.visible=false;wet.frustumCulled=false;scene.add(wet);
function mirror(){
  renderer.getDrawingBufferSize(size);
  rt.setSize(Math.ceil(size.x/2),Math.ceil(size.y/2));
  const p=cam.position,q=cam.getWorldDirection(V(0,0,0));
  mcam.projectionMatrix.copy(cam.projectionMatrix);
  mcam.position.set(p.x,-p.y,p.z);mcam.lookAt(p.x+q.x,-p.y-q.y,p.z+q.z);
  renderer.clippingPlanes=floor;renderer.setRenderTarget(rt);renderer.render(scene,mcam);
  renderer.setRenderTarget(null);renderer.clippingPlanes=[];
  wetMat.uniforms.time.value=performance.now()/1000;wet.visible=true;
}
// suspensión y chispas
const SP=220,sparks=Array.from({length:SP},()=>({p:V(0,-9,0),v:V(0,0,0),life:0})),kp=new Float32Array(SP*6),kGeo=new THREE.BufferGeometry();
kGeo.setAttribute('position',new THREE.BufferAttribute(kp,3));
const kLines=new THREE.LineSegments(kGeo,new THREE.LineBasicMaterial({color:'#ffb340',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
kLines.frustumCulled=false;scene.add(kLines);
let py=0,vy=0,roll=0,pitch=0,pv=0,next=0,scrape=0;
function emit(n){
  const f=me.getWorldDirection(V(0,0,0));
  for(let i=0;i<n;i++){
    const s=sparks[next++%SP];
    s.p.copy(me.position).addScaledVector(f,-1.9).add(V(Math.random()-.5,.2,Math.random()-.5));
    s.v.copy(f).multiplyScalar(v*(.45+Math.random()*.35)).add(V((Math.random()-.5)*9,1+Math.random()*5,(Math.random()-.5)*9));
    s.life=.2+Math.random()*.4;
  }
}
function effects(dt){
  if(!dt)return;
  const racing=state==='race',acc=(v-pv)/dt,hit=racing&&v-pv<-4,kerb=racing&&!lane&&Math.abs(x)>.85&&v>20;
  pv=v;
  if(kerb)vy+=(Math.random()-.5)*26*dt;
  if(racing&&v>25)vy+=(Math.random()-.5)*7*dt*v/MAX;
  if(hit){vy-=1.2;emit(50)}
  if(racing&&v>MAX*.7&&Math.random()<dt*1.3){scrape=.25;vy-=.7}
  if(scrape>0){scrape-=dt;emit(5)}
  if(kerb&&Math.random()<dt*25)emit(4);
  vy+=(-170*py-13*vy)*dt;py=Math.max(-.14,Math.min(.14,py+vy*dt));
  const k=Math.min(1,dt*7);
  roll+=(-steer()*(racing?v/MAX:0)*.09-roll)*k;
  pitch+=((racing?Math.max(-.05,Math.min(.07,-acc*.0009)):0)-pitch)*k;
  const body=me.userData.body;body.position.y=py;body.rotation.set(pitch,0,roll);
  sparks.forEach((s,i)=>{
    if(s.life>0){
      s.life-=dt;s.v.y-=22*dt;s.p.addScaledVector(s.v,dt);
      if(s.p.y<.18){s.p.y=.18;s.v.y*=-.45}
    }else s.p.y=-9;
    kp.set([s.p.x,s.p.y,s.p.z,s.p.x-s.v.x*.018,s.p.y-s.v.y*.018,s.p.z-s.v.z*.018],i*6);
  });
  kGeo.attributes.position.needsUpdate=true;
}
// derrape: marcas de neumático y humo
let drift=0,mark=0,puff=0;
const MARKS=500,marks=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,2.2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#05060a',transparent:true,opacity:.55,depthWrite:false}),MARKS);
const dummy=new THREE.Object3D();dummy.scale.setScalar(0);dummy.updateMatrix();
for(let i=0;i<MARKS;i++)marks.setMatrixAt(i,dummy.matrix);
marks.frustumCulled=false;scene.add(marks);
const SMOKE=160,smoke=Array.from({length:SMOKE},()=>({p:V(0,-9,0),life:0})),mp=new Float32Array(SMOKE*3),mGeo=new THREE.BufferGeometry();
mGeo.setAttribute('position',new THREE.BufferAttribute(mp,3));
const cloud=new THREE.Points(mGeo,new THREE.PointsMaterial({color:'#c9cfdd',size:1.1,transparent:true,opacity:.22,depthWrite:false}));
cloud.frustumCulled=false;scene.add(cloud);
function skid(dt){
  if(!dt)return;
  const a=frame(d),turn=frame(d+10).t.sub(a.t).dot(a.r)/10;
  const on=state==='race'&&Math.abs(turn)>.007&&v>MAX*.45&&steer()===Math.sign(turn);
  drift+=((on?steer():0)-drift)*Math.min(1,dt*6);
  if(Math.abs(drift)>.35&&v>20){
    me.updateMatrixWorld();
    for(const e of[-1,1]){
      const wheel=me.localToWorld(V(e*1.15,0,-1.35));
      dummy.position.copy(wheel).setY(.18);dummy.rotation.set(0,Math.atan2(a.t.x,a.t.z),0);dummy.scale.set(1,1,Math.max(1,v*dt/2));dummy.updateMatrix();
      marks.setMatrixAt(mark++%MARKS,dummy.matrix);
      const s=smoke[puff++%SMOKE];s.p.copy(wheel).setY(.4);s.life=.6;
    }
    marks.instanceMatrix.needsUpdate=true;
  }
  smoke.forEach((s,i)=>{
    if(s.life>0){s.life-=dt;s.p.y+=2.5*dt;s.p.x+=(Math.random()-.5)*4*dt;s.p.z+=(Math.random()-.5)*4*dt}else s.p.y=-9;
    mp.set([s.p.x,s.p.y,s.p.z],i*3);
  });
  mGeo.attributes.position.needsUpdate=true;
}
// nitro: cada carga cuesta 50 monedas y dura 3 segundos
let nitro=0,boost=0,nHeld=0;
try{nitro=+localStorage.getItem('gp-nitro')||0}catch(e){}
function saveNitro(){try{localStorage.setItem('gp-nitro',nitro)}catch(e){}}
const flames=new THREE.Group(),fire=new THREE.MeshBasicMaterial({color:'#4ac8ff',transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false});
for(const e of[-.3,.3]){const f=new THREE.Mesh(new THREE.ConeGeometry(.22,1.8,12).rotateX(-Math.PI/2).translate(0,0,-.9),fire);f.position.set(e,.55,-2.1);flames.add(f)}
scene.add(flames);
$('nbuy').onclick=()=>{
  if(coins<50)return;
  coins-=50;nitro++;saveNitro();saveWallet();paintWallet();
};
function nitroFx(){
  const on=boost>0&&state==='race';
  flames.visible=on;flames.position.copy(me.position);flames.quaternion.copy(me.quaternion);flames.scale.z=.8+Math.random()*.5;
  cam.fov=on?76:65;
  $('nbuy').textContent='Comprar nitro (50), tienes '+nitro;
  $('nbuy').disabled=coins<50;$('nbuy').style.opacity=coins<50?.6:1;
  $('npad').textContent='Nitro '+nitro;
}
// podio: los tres primeros celebran al terminar la carrera
let podium=null;
const stage=new THREE.Group(),CONF=400,cp=new Float32Array(CONF*3),cc=new Float32Array(CONF*3),cGeo=new THREE.BufferGeometry();
for(let i=0;i<CONF;i++){
  cp.set([Math.random()*24-12,Math.random()*14,Math.random()*12-6],i*3);
  const c=new THREE.Color(['#ffc247','#e0565b','#4aaec2','#dfe5f0'][i%4]);cc.set([c.r,c.g,c.b],i*3);
}
cGeo.setAttribute('position',new THREE.BufferAttribute(cp,3));cGeo.setAttribute('color',new THREE.BufferAttribute(cc,3));
const confetti=new THREE.Points(cGeo,new THREE.PointsMaterial({size:.3,vertexColors:true}));confetti.frustumCulled=false;
const base=frame(40);
[[0,3,'#ffc247'],[6,2,'#c3ccd9'],[-6,1.2,'#c98a55']].forEach(([off,h,c])=>{
  const s=mesh(box(5.6,h,6.4),c,0,0,0,stage);
  s.position.copy(base.p).addScaledVector(base.r,off).setY(h/2);s.rotation.y=Math.atan2(base.t.x,base.t.z);
});
stage.add(confetti);confetti.position.copy(base.p);stage.visible=false;scene.add(stage);
function showPodium(){
  const order=[{d,mesh:null,name:pname||'Tú'},...rivals.map((r,i)=>({d:r.d,mesh:r.mesh,name:TEAMS[(i+1)%5].name}))].sort((a,b)=>b.d-a.d);
  podium=order.slice(0,3);
  $('msg').textContent+=' Podio: '+podium.map((o,i)=>(i+1)+'º '+o.name).join(', ')+'.';
  Object.assign($('menu').style,{justifyContent:'flex-end',background:'linear-gradient(transparent 50%,#1b2236f2)'});
  screens(false);
}
function endPodium(){
  podium=null;stage.visible=false;me.visible=true;rivals.forEach(r=>r.mesh.visible=true);
  Object.assign($('menu').style,{justifyContent:'',background:''});screens(true);
}
function podiumFx(dt){
  const on=!!podium&&!intro;
  stage.visible=on;me.visible=true;rivals.forEach(r=>r.mesh.visible=true);
  if(!on)return;
  me.visible=false;rivals.forEach(r=>r.mesh.visible=false);
  podium.forEach((o,i)=>{
    const car=o.mesh||me,off=[0,6,-6][i];car.visible=true;
    car.position.copy(base.p).addScaledVector(base.r,off).setY([3,2,1.2][i]);
    car.lookAt(car.position.clone().add(base.t));
  });
  for(let i=0;i<CONF;i++){cp[i*3+1]-=3*dt;if(cp[i*3+1]<0)cp[i*3+1]+=14}
  cGeo.attributes.position.needsUpdate=true;
  const far=Math.max(19,15/cam.aspect);
  cam.position.copy(base.p).addScaledVector(base.t,far).setY(8);
  cam.lookAt(base.p.x,1,base.p.z);
}
// aficionados alrededor de todo el circuito, detrás de una valla
const fanGroups=(()=>{
  const spots=[[],[]],rails=[],o=new THREE.Object3D();
  for(let i=0;i<N;i+=2)for(const e of[-1,1]){
    const f=F[i];
    if(F[0].p.distanceTo(f.p)<55)continue;
    const rail=f.p.clone().addScaledVector(f.r,e*(HW+8.5));
    if(F.every(q=>q.p.distanceTo(rail)>HW+6))rails.push({p:rail.setY(.7),a:Math.atan2(f.t.x,f.t.z)});
    for(let k=0;k<3;k++){
      const p=f.p.clone().addScaledVector(f.r,e*(HW+9.5+Math.random()*3)).addScaledVector(f.t,Math.random()*5-2.5);
      if(F.every(q=>q.p.distanceTo(p)>HW+7))spots[Math.random()<.5?0:1].push(p);
    }
  }
  function make(geo,list,color,parent){
    const m=new THREE.InstancedMesh(geo,mat('#ffffff'),list.length);
    list.forEach((it,i)=>{
      o.position.copy(it.p||it);o.rotation.set(0,it.a||0,0);o.updateMatrix();
      m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(color()));
    });
    m.frustumCulled=false;parent.add(m);
  }
  const pick=l=>()=>l[Math.floor(Math.random()*l.length)];
  make(box(.12,.25,4.6),rails,()=>'#dfe5f0',scene);
  return spots.map(list=>{
    const g=new THREE.Group();scene.add(g);
    make(box(.7,1.2,.45).translate(0,.75,0),list,pick(['#e0565b','#4f7fd9','#ffc247','#3fae93','#dfe5f0','#8f73c9','#e8894a']),g);
    make(new THREE.SphereGeometry(.27,8,6).translate(0,1.65,0),list,pick(['#f1c8a5','#c98e66','#8d5a3b']),g);
    return g;
  });
})();
function cheer(t){fanGroups.forEach((g,i)=>g.position.y=Math.abs(Math.sin(t/220+i*1.6))*.3)}
// cámaras: tercera persona, primera persona y lateral
const CAMS=['Tercera persona','Primera persona','Lateral'];
let camMode=0;
try{camMode=(+localStorage.getItem('gp-cam')||0)%3}catch(e){}
function paintCam(){$('camBtn').textContent='Cámara: '+CAMS[camMode]}
function nextCam(){camMode=(camMode+1)%3;paintCam();try{localStorage.setItem('gp-cam',camMode)}catch(e){}}
$('camBtn').onclick=nextCam;
addEventListener('keydown',e=>{if((e.key==='c'||e.key==='C')&&!e.repeat&&e.target.tagName!=='INPUT'&&!intro&&!podium)nextCam()});
paintCam();
function camFx(){
  if(intro||podium||camMode===0)return;
  me.updateMatrixWorld();
  if(camMode===1){
    cam.position.copy(me.localToWorld(V(0,1.45,.25)));
    cam.lookAt(me.localToWorld(V(0,1.1,12)));
  }else{
    const f=frame(d),dist=Math.max(12,8/cam.aspect);
    cam.position.copy(me.position).addScaledVector(f.r,dist).setY(dist*.4);
    cam.lookAt(me.position.x,.8,me.position.z);
  }
}
// cámara suave: se acerca poco a poco a su nueva posición y giro, sin saltos
let camOff=null;const camRot=new THREE.Quaternion();
function ease(dt){
  const off=cam.position.clone().sub(me.position);
  if(!camOff){camOff=off;camRot.copy(cam.quaternion)}
  camOff.lerp(off,1-Math.exp(-dt*(camMode===1&&!intro&&!podium?14:5)));
  camRot.slerp(cam.quaternion,1-Math.exp(-dt*5));
  cam.position.copy(me.position).add(camOff);
  cam.quaternion.copy(camRot);cam.updateMatrixWorld();
}
function fall(dt){
  splash();
  drops.forEach((p,i)=>{
    p[1]-=11*dt;if(p[1]<0)p[1]+=25;
    const x=cam.position.x+p[0],z=cam.position.z+p[2];
    rp.set([x,p[1],z,x+.03,p[1]+.3,z],i*6);
  });
  rainGeo.attributes.position.needsUpdate=true;
}
function makeCar(color,alt=color){
  const g=new THREE.Group(),K='#111111',T='#15151a';
  // caja que se afina hacia adelante (+z)
  const loft=(c,w,h,l,sw,sh,x,y,z)=>{
    const geo=box(w,h,l),p=geo.attributes.position;
    for(let i=0;i<p.count;i++)if(p.getZ(i)>0){p.setX(i,p.getX(i)*sw);p.setY(i,(p.getY(i)+h/2)*sh-h/2)}
    geo.computeVertexNormals();return mesh(geo,c,x,y,z,g);
  };
  const rod=(a,b,r,c)=>{
    const d=b.clone().sub(a),m=mesh(new THREE.CylinderGeometry(r,r,d.length(),6),c,0,0,0,g);
    m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
  };
  loft(K,1.7,.1,3.4,.6,1,0,.24,-.2);
  loft(color,.95,.55,2.2,.7,.8,0,.58,-.1);
  loft(alt,.66,.44,2,.35,.45,0,.53,2);
  for(const e of[-1,1]){
    loft(color,.55,.42,1.7,.55,.6,e*.7,.52,-.4);
    mesh(box(.4,.28,.05),K,e*.7,.55,.47,g);
    mesh(box(.07,.34,.65),color,e*1.15,.36,2.9,g);
    mesh(box(.07,.75,.75),color,e*1,1.1,-1.95,g);
    mesh(box(.24,.12,.1),color,e*.6,.98,.55,g);
    for(const z of[-1.35,1.85]){
      for(const y of[.38,.62])for(const dz of[-.3,.3])rod(V(e*.3,y,z+dz),V(e*.98,y,z),.025,K);
      const w=z<0?.62:.46,wheel=(r,h,c)=>mesh(new THREE.CylinderGeometry(r,r,h,24).rotateZ(Math.PI/2),c,e*1.15,.52,z,g);
      wheel(.52,w,T);wheel(.31,w+.02,'#8b94a8');wheel(.09,w+.08,color);
      mesh(new THREE.TorusGeometry(.4,.022,6,28).rotateY(Math.PI/2),'#ffc247',e*(1.15+w/2+.01),.52,z,g);
    }
  }
  for(const[y,z,c]of[[.24,2.95,K],[.34,2.8,color],[.43,2.65,K]])mesh(box(2.3,.05,.22),c,0,y,z,g);
  mesh(box(2,.08,.55),K,0,1.3,-1.95,g);
  mesh(box(2,.06,.3),alt,0,1.46,-2.1,g);
  for(const e of[-.25,.25])mesh(box(.07,.85,.2),K,e,.92,-1.95,g);
  loft(color,.5,.6,1.5,.9,1.2,0,.98,-1).rotation.y=Math.PI;
  mesh(box(.26,.2,.05),K,0,1.15,-.23,g);
  mesh(new THREE.SphereGeometry(.25,16,12),'#dfe5f0',0,1.02,.2,g);
  mesh(box(.36,.1,.1),K,0,1.05,.42,g);
  mesh(new THREE.TorusGeometry(.45,.05,8,24,Math.PI).rotateX(Math.PI/2),K,0,1.18,.3,g);
  rod(V(0,.8,.9),V(0,1.18,.75),.05,K);
  for(const e of[-.45,.45])rod(V(e,.8,.3),V(e,1.18,.3),.045,K);
  mesh(box(.14,.14,.08),'#e0565b',0,.45,-2.15,g);
  // carrocería suspendida: todo menos las ruedas
  const body=new THREE.Group();
  g.children.filter(m=>!(Math.abs(m.position.x)>1.1&&m.position.y===.52)).forEach(m=>body.add(m));
  g.add(body);g.userData.body=body;
  // cada rueda delantera gira sobre su propio eje
  g.userData.front=[-1,1].map(e=>{
    const pivot=new THREE.Group();pivot.position.set(e*1.15,.52,1.85);
    g.children.filter(m=>m!==body&&m.position.z===1.85&&Math.sign(m.position.x)===e).forEach(m=>{m.position.sub(pivot.position);pivot.add(m)});
    g.add(pivot);return pivot;
  });
  g.traverse(m=>{if(m.isMesh&&m.material.color.getHex()>0x222222)m.material=new THREE.MeshPhongMaterial({color:m.material.color,shininess:90,specular:'#ffffff',envMap:envRT.texture,combine:THREE.MixOperation,reflectivity:.35})});
  scene.add(g);return g;
}
// escuderías inventadas: top = velocidad, acc = aceleración, grip = agarre
const TEAMS=[
  {name:'Scuderia Brava',c:'#d62f36',a:'#ffc247',top:1.03,acc:1,grip:.95},
  {name:'Relámpago Azul',c:'#22347a',a:'#e0565b',top:1,acc:1.08,grip:1},
  {name:'Sakura Racing',c:'#dfe5f0',a:'#e0565b',top:.98,acc:1,grip:1.15},
  {name:'Kaze Motors',c:'#3b3f4a',a:'#4aaec2',top:1,acc:1.12,grip:.95},
  {name:'Furia Dorada',c:'#e8a818',a:'#2a2a2e',top:1.06,acc:.92,grip:.9}
];
let team=TEAMS[0],me=makeCar(team.c,team.a);
TEAMS.forEach((tm,i)=>{
  const b=document.createElement('button');b.textContent=tm.name;
  b.style.cssText='font-size:18px;padding:6px 12px;color:#fff;background:'+(i===2?'#6b7390':i===4?'#8a6410':tm.c);
  const mark=()=>[...$('teams').children].forEach(n=>n.style.outline=n===b?'3px solid #fff':'');
  b.onclick=()=>pick(i);
  $('teams').appendChild(b);if(!i)mark();
});
const rivals=Array.from({length:9},(_,i)=>{const tm=TEAMS[(i+1)%5];return{mesh:makeCar(tm.c,tm.a)}});
let d,x,v,t,state='menu',count=0,last=0;
function reset(){
  d=0;x=0;v=0;t=0;dmg.f=dmg.b=dmg.l=dmg.r=0;repair=crash=0;pitted=lane=false;
  rivals.forEach((r,i)=>{r.d=9+i*8;r.lane=r.x=i%2?.45:-.45;r.v=0;r.top=68+i*2.1});
}
function start(){endPodium();boost=0;scenery(Date.now());reset();state='count';count=3;$('menu').style.display='none'}
$('go').onclick=start;
const map={ArrowLeft:'l',ArrowRight:'r',ArrowDown:'b',n:'n',N:'n',ArrowUp:'u',w:'u',a:'l',d:'r',s:'b'};
addEventListener('keydown',e=>{const k=e.target.tagName!=='INPUT'&&map[e.key];if(k){keys[k]=1;e.preventDefault()}});
addEventListener('keyup',e=>{keys[map[e.key]]=0});
document.querySelectorAll('#pad button').forEach(b=>{
  b.onpointerdown=()=>keys[b.dataset.k]=1;
  b.onpointerup=b.onpointerleave=b.onpointercancel=()=>keys[b.dataset.k]=0;
});
const rank=()=>1+rivals.filter(r=>r.d>d).length;
const clock=s=>Math.floor(s/60)+':'+(s%60).toFixed(1).padStart(4,'0');
const steer=()=>(keys.r?1:0)-(keys.l?1:0);
function update(dt){
  if(state==='count'){count-=dt;if(count<=0)state='race';return}
  if(state!=='race')return;
  t+=dt;crash-=dt;
  lane=inZone(d)&&x>1.12;
  if(!inZone(d))pitted=false;
  if(repair>0){
    repair-=dt;v=pv=0;
    if(repair<=0)dmg.f=dmg.b=dmg.l=dmg.r=0;
  }
  const q=v/MAX,a=frame(d),b=frame(d+10),bend=b.t.clone().sub(a.t).dot(a.r)/10;
  v+=(keys.b?-90:keys.u?MAX*(1-q*q*.9)*.4*team.acc*(1-.35*dmg.b):-14)*dt;
  const push=Math.max(-1.8,Math.min(1.8,bend*110))*q*q/team.grip;
  const px=x;
  x+=(steer()*2.3*q*(1-.3*dmg.f)-push)*dt;
  if(Math.abs(x)>1.1&&!lane&&v>MAX*.4)v-=80*dt;
  if(Math.abs(x)>1.5&&!inZone(d))hurt(x>0?'r':'l');
  if(keys.n&&!nHeld&&boost<=0&&nitro>0){nitro--;boost=3;saveNitro()}
  nHeld=keys.n;
  if(boost>0){boost-=dt;v+=45*dt}
  const cap=MAX*team.top*(boost>0?1.3:1)*(1-.12*(dmg.f+dmg.b+dmg.l+dmg.r));
  v=Math.max(0,v>cap?Math.max(cap,v-40*dt):v);x=Math.max(-1.8,Math.min(1.8,x));
  if(inZone(d)){
    x=Math.min(1.6,x);
    const m=((d%LEN)+LEN)%LEN;
    if(m<57||m>LEN-47){
      if(px>1.13)x=Math.max(1.27,x);
      else if(x>.99){x=.99;hurt('r')}
    }
  }
  v-=Math.abs(drift)*9*dt;
  if(lane){
    v=Math.min(v,Math.max(26,v-150*dt));boost=0;
    const m=d%LEN;
    if(!pitted&&m>15&&m<28&&dmg.f+dmg.b+dmg.l+dmg.r>0){pitted=true;repair=3;v=0}
  }
  if(repair>0)v=0;
  d+=v*dt;
  for(const r of rivals){
    r.v=Math.min(r.top,r.v+30*dt);r.d+=r.v*dt;
    r.x=r.lane+Math.sin(r.d/40+r.top)*.2;
    const gap=r.d-d;
    const side=Math.abs(r.x-x);
    if(gap>0&&gap<5&&side<.28&&v>r.v){hurt('f');v=r.v*.7;d=r.d-5.2}
    else if(Math.abs(gap)<3.5&&side<.34){const e=r.x>x?1:-1;hurt(e>0?'r':'l');x-=e*.12}
    else if(gap<0&&gap>-4.5&&side<.28&&r.v>v){hurt('b');r.d=d-4.6;r.v=v}
  }
  if(d>=LEN*LAPS){
    state='menu';
    let best=0;try{best=+localStorage.getItem('gp3d-best')||0}catch(e){}
    if(!best||t<best){best=t;try{localStorage.setItem('gp3d-best',t)}catch(e){}}
    const p=rank(),prize=(11-p)*50;
    coins+=prize;saveWallet();paintWallet();
    $('title').textContent=(pname?pname+', ':'')+(p===1?'¡ganaste!':'llegaste '+p+'º');
    $('msg').textContent='Tu tiempo: '+clock(t)+'. Mejor tiempo: '+clock(best)+'. Ganaste '+prize+' monedas (tienes '+coins+').';
    $('go').textContent='Correr otra vez';$('menu').style.display='flex';showPodium();
  }
}
function place(obj,s,off){
  const f=frame(s);
  obj.position.copy(f.p).addScaledVector(f.r,off*HW);
  obj.lookAt(obj.position.clone().add(f.t));
}
function loop(now){
  const dt=Math.min(.05,(now-last)/1000||0);last=now;
  update(dt);
  place(me,d,x);me.rotateY(-drift*.15);me.userData.front.forEach(p=>p.rotation.y+=(-steer()*.45-p.rotation.y)*.2);
  rivals.forEach(r=>place(r.mesh,r.d,r.x));
  const c=$('c'),W=c.clientWidth,H=c.clientHeight;
  renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
  const back=frame(d-11),ahead=frame(d+14);
  cam.position.copy(back.p).addScaledVector(back.r,x*HW*.85).setY(4.6);
  cam.lookAt(ahead.p.addScaledVector(ahead.r,x*HW*.6).setY(1));
  if(intro){const a=now/4000;cam.position.copy(me.position).add(V(Math.sin(a)*9,2.6,Math.cos(a)*9));cam.lookAt(me.position.x,me.position.y+(garage?-1:.8),me.position.z)}
  if(frameN++%4===0){me.visible=false;cube.position.copy(me.position).setY(1.5);cube.update(renderer,scene);me.visible=true}
  fall(dt);
  effects(dt);
  skid(dt);
  nitroFx();
  camFx();
  podiumFx(dt);
  cheer(now);
  ease(dt);
  mirror();
  renderer.render(scene,cam);
  wet.visible=false;
  sound();
  paintDmg();
  $('pos').textContent=(pname?pname+': ':'')+rank()+'º de 10';
  $('lap').textContent='Vuelta '+Math.min(LAPS,Math.floor(d/LEN)+1)+'/'+LAPS;
  $('time').textContent=state==='count'?'Salida en '+Math.ceil(count):clock(t);
  $('kmh').textContent=Math.round(v/MAX*330)+' km/h';
  requestAnimationFrame(loop);
}
// sonido: todo se genera con Web Audio, sin archivos
let ac=null,out,eng,eng2,engG,muted=false,pc=0,ps='menu',pk=0,pb=0,pr=0;
try{muted=localStorage.getItem('gp-mute')==='1'}catch(e){}
let elp,exh,scr,gear0=0;
function unlock(){
  if(!ac){
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    ac=new A();out=ac.createGain();out.gain.value=muted?0:.5;out.connect(ac.destination);
    // motor: armónicos con distorsión, más escape y chirrido hechos con ruido
    const sh=ac.createWaveShaper(),curve=new Float32Array(1024);
    for(let i=0;i<1024;i++)curve[i]=Math.tanh((i/511.5-1)*4);
    sh.curve=curve;
    elp=ac.createBiquadFilter();elp.type='lowpass';elp.frequency.value=900;elp.Q.value=2;
    engG=ac.createGain();engG.gain.value=0;sh.connect(elp);elp.connect(engG);engG.connect(out);
    const osc=(type,vol)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;g.gain.value=vol;o.connect(g);g.connect(sh);o.start();return o};
    eng=osc('sawtooth',.5);eng2=osc('square',.3);const third=osc('sawtooth',.2);
    eng.third=third;
    const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),n=buf.getChannelData(0);
    for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
    const src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.start();
    const layer=(freq,q)=>{const f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.value=0;src.connect(f);f.connect(g);g.connect(out);return{f,g}};
    exh=layer(300,.8);scr=layer(1900,14);
  }
  if(ac.state==='suspended')ac.resume();
}
for(const ev of['pointerdown','pointerup','keydown'])addEventListener(ev,unlock,true);
function tone(freq,len,type,vol,end,wait=0){
  const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+wait;
  o.type=type;o.frequency.setValueAtTime(freq,t0);o.frequency.exponentialRampToValueAtTime(end||freq,t0+len);
  g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.001,t0+len);
  o.connect(g);g.connect(out);o.start(t0);o.stop(t0+len);
}
function noise(len,freq,vol){
  const buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*len),ac.sampleRate),a=buf.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  s.buffer=buf;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;s.connect(f);f.connect(g);g.connect(out);s.start();
}
function sound(){
  if(!ac)return;
  const on=state==='race'||state==='count',rev=Math.min(1.3,v/MAX),now=ac.currentTime;
  // seis marchas: las revoluciones suben y caen en cada cambio
  const lim=[0,.14,.29,.45,.62,.8,1.4];let gear=1;while(rev>lim[gear])gear++;
  let rpm=gear===1?.25+rev/.14*.7:.55+(rev-lim[gear-1])/(Math.min(1.05,lim[gear])-lim[gear-1])*.42;
  if(state==='count')rpm=keys.u?.8+Math.random()*.08:.22+Math.random()*.04;
  const hz=50+Math.min(1.1,rpm)*230+(boost>0?35:0),gas=keys.u||boost>0;
  if(state==='race'&&gear!==gear0&&gear0){noise(.09,900,gear>gear0?.5:.3)}
  gear0=state==='race'?gear:0;
  eng.frequency.setTargetAtTime(hz,now,.03);eng2.frequency.setTargetAtTime(hz*.502,now,.03);eng.third.frequency.setTargetAtTime(hz*1.505,now,.03);
  elp.frequency.setTargetAtTime(500+rpm*(gas?3200:1400),now,.05);
  engG.gain.setTargetAtTime(on?(gas?.2:.11):0,now,.08);
  exh.f.frequency.setTargetAtTime(200+hz*2,now,.05);
  exh.g.gain.setTargetAtTime(on?.06+rev*.16:0,now,.1);
  scr.g.gain.setTargetAtTime(state==='race'&&Math.abs(drift)>.35&&v>20?.5:0,now,.06);
  const c=state==='count'?Math.ceil(count):0;
  if(c&&c!==pc)tone(440,.18,'square',.25);
  if(ps==='count'&&state==='race')tone(880,.5,'square',.25);
  if(ps==='race'&&state==='menu')[523,659,784,1047].forEach((n,i)=>tone(n,.3,'triangle',.4,n,i*.15));
  if(crash>pk+.3){noise(.35,1400,.9);tone(120,.25,'sine',.7,40)}
  if(boost>0&&pb<=0)noise(1.2,3500,.5);
  if(repair>0&&Math.ceil(repair)!==pr)for(let i=0;i<5;i++)tone(900,.07,'sawtooth',.2,500,i*.1);
  if(pr&&repair<=0&&state==='race')tone(660,.3,'triangle',.5,1320);
  pc=c;ps=state;pk=crash;pb=boost;pr=repair>0?Math.ceil(repair):0;
}
function paintSnd(){$('sndBtn').textContent='Sonido: '+(muted?'no':'sí')}
function toggleSnd(){muted=!muted;if(ac)out.gain.value=muted?0:.5;paintSnd();try{localStorage.setItem('gp-mute',muted?'1':'0')}catch(e){}}
$('sndBtn').onclick=toggleSnd;
addEventListener('keydown',e=>{if((e.key==='m'||e.key==='M')&&!e.repeat&&e.target.tagName!=='INPUT')toggleSnd()});
paintSnd();
let pname='';
try{pname=localStorage.getItem('gp-name')||''}catch(e){}
$('name').value=pname;
$('name').oninput=()=>{pname=$('name').value.trim();try{localStorage.setItem('gp-name',pname)}catch(e){}};
$('name').onkeydown=e=>{if(e.key==='Enter')$('play').click()};
// el nombre se bloquea al pulsar Jugar
function lockName(){
  if(!pname)return;
  $('name').readOnly=true;$('name').style.opacity=.6;
  try{localStorage.setItem('gp-lock','1')}catch(e){}
}
try{if(localStorage.getItem('gp-lock'))lockName()}catch(e){}
let intro=true,garage=false,from='intro';
function showStats(tm){
  const bar=n=>'\u25a0'.repeat(n)+'\u25a1'.repeat(5-n),lv=(val,min,max)=>bar(1+Math.round((val-min)/(max-min)*4));
  $('stats').innerHTML='<b style="font-size:30px">'+tm.name+'</b><br>Velocidad '+lv(tm.top,.98,1.06)+'<br>Aceleración '+lv(tm.acc,.92,1.12)+'<br>Agarre '+lv(tm.grip,.9,1.15);
}
showStats(team);
document.querySelectorAll('[data-garage]').forEach(btn=>btn.onclick=()=>{
  from=intro?'intro':'menu';garage=intro=true;
  $(from).style.display='none';$('garage').style.display='flex';screens(false);
});
$('back').onclick=()=>{
  pick(TEAMS.indexOf(team));
  garage=false;intro=from==='intro';
  $('garage').style.display='none';$(from).style.display='flex';screens(!intro);
};
const screens=on=>['hud','pad','camBtn','car'].forEach(i=>$(i).style.visibility=on?'':'hidden');
$('menu').style.display='none';screens(false);
try{const b=+localStorage.getItem('gp3d-best');if(b)$('record').textContent='Tu mejor tiempo: '+clock(b)}catch(e){}
$('play').onclick=()=>{lockName();intro=false;$('intro').style.display='none';$('menu').style.display='flex';screens(true)};
$('play').focus();
// monedas: se ganan al terminar y sirven para comprar escuderías
const PRICE=[0,300,500,700,1000];
let coins=0,owned=[0],view=0;
try{
  coins=+localStorage.getItem('gp-coins')||0;
  owned=JSON.parse(localStorage.getItem('gp-owned'))||[0];
  view=+localStorage.getItem('gp-team')||0;
}catch(e){}
function saveWallet(){
  try{localStorage.setItem('gp-coins',coins);localStorage.setItem('gp-owned',JSON.stringify(owned));localStorage.setItem('gp-team',TEAMS.indexOf(team))}catch(e){}
}
function paintWallet(){
  $('wallet').textContent=$('wallet0').textContent='Monedas: '+coins;
  [...$('teams').children].forEach((b,i)=>{
    b.textContent=TEAMS[i].name+(owned.includes(i)?'':' (🔒 '+PRICE[i]+')');
    b.style.outline=i===view?'3px solid #fff':'';
  });
  const locked=!owned.includes(view),missing=PRICE[view]-coins;
  $('buy').style.display=locked?'':'none';
  $('buy').disabled=missing>0;$('buy').style.opacity=missing>0?.6:1;
  $('buy').textContent=missing>0?'Te faltan '+missing+' monedas':'Comprar por '+PRICE[view];
}
function pick(i){
  view=i;const tm=TEAMS[i];
  scene.remove(me);me=makeCar(tm.c,tm.a);showStats(tm);
  if(owned.includes(i)){team=tm;saveWallet()}
  paintWallet();
}
$('buy').onclick=()=>{
  if(coins<PRICE[view]||owned.includes(view))return;
  coins-=PRICE[view];owned.push(view);pick(view);
};
pick(owned.includes(view)?view:0);
reset();requestAnimationFrame(loop);
