import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x77847b);
scene.fog = new THREE.Fog(0x77847b, 22, 105);
const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .1, 180);
camera.position.set(0,1.7,7);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
document.body.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xb9c9c0,0x263027,2.0));
const sun=new THREE.DirectionalLight(0xffe4bd,3.2); sun.position.set(-20,35,15); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;scene.add(sun);

const mat=(color,roughness=0.9,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const concrete=mat(0x626b63), dark=mat(0x252d29), asphalt=mat(0x343b37), glass= new THREE.MeshStandardMaterial({color:0x263c3b,metalness:.5,roughness:.25}), sand=mat(0x8a806b);
function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),asphalt);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
// road markings and cover
for(let z=-70;z<75;z+=12){box(.16,.025,5,mat(0xb7b49d),0,.02,z)}
for(let i=0;i<22;i++){
 const side=i%2?1:-1, z=-62+Math.floor(i/2)*12;
 const w=7+((i*7)%5), h=9+((i*11)%10), d=8;
 const b=box(w,h,d,i%3===0?dark:concrete,side*(13+w/2),h/2,z);
 // window rows
 for(let yy=2.2;yy<h-1;yy+=2.8) for(let xx=-w/2+1.4;xx<w/2-1;xx+=2.5){
   const win=box(.95,1.15,.08,glass,b.position.x+xx,yy,z-d/2-.05);
 }
 // roof lip
 box(w+.3,.35,d+.3,dark,b.position.x,h+.15,z);
}
for(let i=0;i<16;i++){let z=-55+i*8;box(2.2,1.1,1.2,sand,(i%2?1:-1)*5,0.55,z);box(2.5,.18,1.3,dark,(i%2?1:-1)*5,1.15,z)}
// street lamps
for(let z=-48;z<50;z+=24){let x=z%48? -7:7;box(.13,5,.13,dark,x,2.5,z);box(1.1,.12,.25,sand,x+.45,5,z)}
// player weapon, simple first-person rifle model
const weapon=new THREE.Group();camera.add(weapon);scene.add(camera);
const gunmat=mat(0x202824,.55,.55), gripmat=mat(0x111714);
function gunbox(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);weapon.add(o);return o}
gunbox(.16,.17,.72,gunmat,.28,-.25,-.58);gunbox(.11,.12,.45,gunmat,.28,-.18,-.98);gunbox(.12,.25,.18,gripmat,.28,-.43,-.48);gunbox(.08,.1,.3,gripmat,.28,-.37,-.72);gunbox(.05,.05,.12,mat(0x71836b),.28,-.12,-.55);
weapon.position.set(.0,0,0);

const obstacles=[];
for(let i=0;i<12;i++){const x=(i%2?1:-1)*(8+(i%3)*2),z=-50+i*9;obstacles.push(new THREE.Box3(new THREE.Vector3(x-1,0,z-1),new THREE.Vector3(x+1,3,z+1)))}
const enemies=[];
function enemy(x,z){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const uniform=mat(0x343e37),skin=mat(0x9a8069),gear=mat(0x1a211d);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.65,4,8),uniform);body.position.y=1.15;body.castShadow=true;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),skin);head.position.y=1.82;head.castShadow=true;g.add(head);
 const helmet=new THREE.Mesh(new THREE.SphereGeometry(.26,12,8,0,Math.PI*2,0,Math.PI/2),gear);helmet.position.y=1.91;g.add(helmet);
 const gun=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.85),gear);gun.position.set(.35,1.28,-.15);g.add(gun);
 g.userData={hp:100,alive:true,shoot:1+Math.random()*2,homeX:x,homeZ:z};enemies.push(g);
}
[[-4,-18],[5,-26],[-10,-36],[10,-43],[-3,-53],[4,-62],[-14,-15],[14,-32]].forEach(p=>enemy(...p));

const raycaster=new THREE.Raycaster();let health=100,ammo=30,reserve=120,kills=0,reloading=false,fireCooldown=0,hitTimer=0,gameOver=false;
const keys={};let yaw=0,pitch=0;camera.rotation.order='YXZ';
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR')reload()});
addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{if(!isMobile()&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock();});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.002;pitch-=e.movementY*.002;pitch=THREE.MathUtils.clamp(pitch,-1.35,1.35)}});
let mobileMove={x:0,y:0},lookTouch=null;
const isMobile=()=>matchMedia('(hover:none)').matches||innerWidth<700;
const joy=document.querySelector('#joystick'),stick=document.querySelector('#stick');
joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);moveJoy(e)});
joy.addEventListener('pointermove',e=>{if(e.buttons)moveJoy(e)});
function moveJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),scale=Math.min(1,48/(len||1));mobileMove={x:dx/48*scale,y:dy/48*scale};stick.style.transform=`translate(${mobileMove.x*42}px,${mobileMove.y*42}px)`}
function resetJoy(){mobileMove={x:0,y:0};stick.style.transform=''}
joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);
let lookId=null,lastX=0,lastY=0;
renderer.domElement.addEventListener('pointerdown',e=>{if(isMobile()&&e.clientX>innerWidth*.38){lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)}});
renderer.domElement.addEventListener('pointermove',e=>{if(lookId===e.pointerId){yaw-=(e.clientX-lastX)*.006;pitch-=(e.clientY-lastY)*.006;pitch=THREE.MathUtils.clamp(pitch,-1.35,1.35);lastX=e.clientX;lastY=e.clientY}});
renderer.domElement.addEventListener('pointerup',()=>lookId=null);
let firing=false;document.querySelector('#fireBtn').addEventListener('pointerdown',e=>{e.preventDefault();firing=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>document.querySelector('#fireBtn').addEventListener(ev,()=>firing=false));
document.querySelector('#reloadBtn').addEventListener('click',reload);
document.querySelector('#startBtn').addEventListener('click',()=>{document.querySelector('#boot').classList.add('hidden');document.querySelector('#hud').classList.remove('hidden');if(!isMobile())renderer.domElement.requestPointerLock();showMessage('MISSION ACTIVE')});
function showMessage(t){const el=document.querySelector('#message');el.textContent=t;el.style.opacity=1;clearTimeout(showMessage.t);showMessage.t=setTimeout(()=>el.style.opacity=0,1600)}
function reload(){if(reloading||ammo===30||reserve<=0)return;reloading=true;document.querySelector('#reloadText').textContent='RELOADING';setTimeout(()=>{let n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n;reloading=false;document.querySelector('#reloadText').textContent='';updateHud()},1050)}
function updateHud(){document.querySelector('#health').textContent=Math.max(0,Math.round(health));document.querySelector('#ammo').textContent=ammo;document.querySelector('#kills').textContent=kills}
function shoot(){if(fireCooldown>0||reloading||gameOver)return;if(ammo<=0){showMessage('MAGAZINE EMPTY');return}ammo--;fireCooldown=.13;weapon.position.z=.07;setTimeout(()=>weapon.position.z=0,55);raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const targets=enemies.filter(e=>e.userData.alive);const hits=raycaster.intersectObjects(targets,true);if(hits.length){let obj=hits[0].object;while(obj.parent&&!obj.userData.alive)obj=obj.parent;if(obj.userData.alive){obj.userData.hp-=50;hitTimer=.12;document.querySelector('#hitmarker').classList.add('show');if(obj.userData.hp<=0){obj.userData.alive=false;scene.remove(obj);kills++;showMessage('HOSTILE DOWN')} }}updateHud()}
addEventListener('mousedown',e=>{if(e.button===0&&!isMobile()&&document.querySelector('#boot').classList.contains('hidden'))shoot()});
function damage(){health-=8;document.querySelector('#damageFlash').style.opacity=.22;setTimeout(()=>document.querySelector('#damageFlash').style.opacity=0,100);updateHud();if(health<=0){gameOver=true;showMessage('OPERATOR DOWN · RELOAD PAGE')}}
const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);fireCooldown-=dt;hitTimer-=dt;if(hitTimer<=0)document.querySelector('#hitmarker').classList.remove('show');
 camera.rotation.set(pitch,yaw,0,'YXZ');
 if(!gameOver&&document.querySelector('#boot').classList.contains('hidden')){
  let forward=(keys.KeyW?1:0)-(keys.KeyS?1:0)-mobileMove.y,strafe=(keys.KeyD?1:0)-(keys.KeyA?1:0)+mobileMove.x;
  const move=new THREE.Vector3(strafe,0,-forward);if(move.length()>1)move.normalize();move.applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.addScaledVector(move,5.5*dt);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-9,9);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-70,12);camera.position.y=1.7;
  if(firing)shoot();
  enemies.forEach(e=>{if(!e.userData.alive)return;e.userData.shoot-=dt;const dx=camera.position.x-e.position.x,dz=camera.position.z-e.position.z,dist=Math.hypot(dx,dz);e.lookAt(camera.position.x,0,camera.position.z);if(dist<25&&e.userData.shoot<=0){e.userData.shoot=2.2+Math.random()*1.8;if(Math.random()>.25)damage()}});
 }
 document.querySelector('#ammo').textContent=ammo;renderer.render(scene,camera)}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
