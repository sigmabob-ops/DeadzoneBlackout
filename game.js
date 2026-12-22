
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

// DEADZONE: BLACKOUT
// Full FPS game with GLB soldier support

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x77847b);
scene.fog = new THREE.Fog(0x77847b, 22, 105);

const camera = new THREE.PerspectiveCamera(
  75, innerWidth / innerHeight, 0.1, 180
);
camera.position.set(0, 1.7, 7);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xb9c9c0, 0x263027, 2));

const sun = new THREE.DirectionalLight(0xffe4bd, 3);
sun.position.set(-20, 35, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

const material = (color, roughness = 0.9, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const concrete = material(0x626b63);
const dark = material(0x252d29);
const asphalt = material(0x343b37);
const glass = material(0x263c3b, 0.25, 0.5);

function box(w, h, d, mat, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d), mat
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// WORLD
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(180, 180), asphalt
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

for (let z = -70; z < 75; z += 12) {
  box(0.16, 0.025, 5, material(0xb7b49d), 0, 0.02, z);
}

for (let i = 0; i < 22; i++) {
  const side = i % 2 ? 1 : -1;
  const z = -62 + Math.floor(i / 2) * 12;
  const w = 7 + ((i * 7) % 5);
  const h = 9 + ((i * 11) % 10);

  const building = box(
    w, h, 8,
    i % 3 === 0 ? dark : concrete,
    side * (13 + w / 2), h / 2, z
  );

  for (let y = 2.2; y < h - 1; y += 2.8) {
    for (let x = -w / 2 + 1.4; x < w / 2 - 1; x += 2.5) {
      box(
        0.95, 1.15, 0.08, glass,
        building.position.x + x, y, z - 4.05
      );
    }
  }

  box(w + 0.3, 0.35, 8.3, dark,
    building.position.x, h + 0.15, z);
}

// COVER
for (let i = 0; i < 16; i++) {
  const z = -55 + i * 8;
  const x = i % 2 ? 5 : -5;
  box(2.2, 1.1, 1.2, material(0x8a806b), x, 0.55, z);
  box(2.5, 0.18, 1.3, dark, x, 1.15, z);
}

// WEAPON
scene.add(camera);

const weapon = new THREE.Group();
camera.add(weapon);

const gunMaterial = material(0x202824, 0.55, 0.55);
const gripMaterial = material(0x111714);

function gunPart(w, h, d, mat, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d), mat
  );
  mesh.position.set(x, y, z);
  weapon.add(mesh);
}

gunPart(0.16, 0.17, 0.72, gunMaterial, 0.28, -0.25, -0.58);
gunPart(0.11, 0.12, 0.45, gunMaterial, 0.28, -0.18, -0.98);
gunPart(0.12, 0.25, 0.18, gripMaterial, 0.28, -0.43, -0.48);
gunPart(0.08, 0.1, 0.3, gripMaterial, 0.28, -0.37, -0.72);

// REAL SOLDIER MODEL LOADER
const loader = new GLTFLoader();
let soldierTemplate = null;

loader.load(
  './infantry-soldier.glb',

  (gltf) => {
    soldierTemplate = gltf.scene;

    // Scale model to approximately human height
    const bounds = new THREE.Box3().setFromObject(soldierTemplate);
    const size = new THREE.Vector3();
    bounds.getSize(size);

    const scale = 1.8 / Math.max(size.y, 0.001);
    soldierTemplate.scale.setScalar(scale);

    soldierTemplate.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    console.log('REAL SOLDIER MODEL LOADED');
    enemies.forEach(addSoldierModel);
  },

  undefined,

  (error) => {
    console.error('Soldier model failed to load:', error);
    showMessage('SOLDIER MODEL NOT FOUND');
  }
);

// ENEMIES
const enemies = [];

function createEnemy(x, z) {
  const enemy = new THREE.Group();
  enemy.position.set(x, 0, z);
  scene.add(enemy);

  enemy.userData = {
    hp: 100,
    alive: true,
    shoot: 2 + Math.random() * 2
  };

  enemies.push(enemy);

  if (soldierTemplate) addSoldierModel(enemy);
  else addFallbackSoldier(enemy);
}

function addSoldierModel(enemy) {
  if (enemy.userData.model || !soldierTemplate) return;

  const model = soldierTemplate.clone(true);

  model.position.set(0, 0, 0);

  enemy.add(model);
  enemy.userData.model = model;

  console.log('Soldier added to battlefield');
}

function addFallbackSoldier(enemy) {
  const uniform = material(0x343e37);
  const skin = material(0x9a8069);

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.38, 0.65, 4, 8),
    uniform
  );
  body.position.y = 1.15;
  enemy.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 12, 10),
    skin
  );
  head.position.y = 1.82;
  enemy.add(head);
}

[
  [-4, -18], [5, -26], [-10, -36],
  [10, -43], [-3, -53], [4, -62],
  [-14, -15], [14, -32]
].forEach(([x, z]) => createEnemy(x, z));

// GAME STATE
let health = 100;
let ammo = 30;
let reserve = 120;
let kills = 0;
let reloading = false;
let fireCooldown = 0;
let gameOver = false;

const keys = {};
let yaw = 0;
let pitch = 0;

const isMobile = () =>
  matchMedia('(hover:none)').matches || innerWidth < 700;

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyR') reload();
});

addEventListener('keyup', e => keys[e.code] = false);

// DESKTOP MOUSE
renderer.domElement.addEventListener('click', () => {
  if (!isMobile() &&
      document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock();
  }
});

addEventListener('mousemove', e => {
  if (document.pointerLockElement === renderer.domElement) {
    yaw -= e.movementX * 0.002;
    pitch -= e.movementY * 0.002;
    pitch = THREE.MathUtils.clamp(pitch, -1.35, 1.35);
  }
});

// MOBILE MOVEMENT
let mobileMove = { x: 0, y: 0 };

const joystick = document.querySelector('#joystick');
const stick = document.querySelector('#stick');

function moveJoystick(e) {
  const rect = joystick.getBoundingClientRect();
  const dx = e.clientX - (rect.left + rect.width / 2);
  const dy = e.clientY - (rect.top + rect.height / 2);
  const len = Math.hypot(dx, dy);
  const scale = Math.min(1, 48 / (len || 1));

  mobileMove = {
    x: dx / 48 * scale,
    y: dy / 48 * scale
  };

  stick.style.transform =
    `translate(${mobileMove.x * 42}px, ${mobileMove.y * 42}px)`;
}

joystick.addEventListener('pointerdown', e => {
  joystick.setPointerCapture(e.pointerId);
  moveJoystick(e);
});

joystick.addEventListener('pointermove', e => {
  if (e.buttons) moveJoystick(e);
});

function resetJoystick() {
  mobileMove = { x: 0, y: 0 };
  stick.style.transform = '';
}

joystick.addEventListener('pointerup', resetJoystick);
joystick.addEventListener('pointercancel', resetJoystick);

// MOBILE LOOK
let lookId = null;
let lastX = 0;
let lastY = 0;

renderer.domElement.addEventListener('pointerdown', e => {
  if (isMobile() && e.clientX > innerWidth * 0.38) {
    lookId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture(e.pointerId);
  }
});

renderer.domElement.addEventListener('pointermove', e => {
  if (lookId === e.pointerId) {
    yaw -= (e.clientX - lastX) * 0.006;
    pitch -= (e.clientY - lastY) * 0.006;

    pitch = THREE.MathUtils.clamp(pitch, -1.35, 1.35);
    lastX = e.clientX;
    lastY = e.clientY;
  }
});

renderer.domElement.addEventListener('pointerup', () => {
  lookId = null;
});

// FIRING
let firing = false;

const fireButton = document.querySelector('#fireBtn');
fireButton.addEventListener('pointerdown', e => {
  e.preventDefault();
  firing = true;
});

['pointerup', 'pointercancel', 'pointerleave'].forEach(event => {
  fireButton.addEventListener(event, () => firing = false);
});

document.querySelector('#reloadBtn')
  .addEventListener('click', reload);

// START
document.querySelector('#startBtn').addEventListener('click', () => {
  document.querySelector('#boot').classList.add('hidden');
  document.querySelector('#hud').classList.remove('hidden');

  if (!isMobile()) {
    renderer.domElement.requestPointerLock();
  }

  showMessage('MISSION ACTIVE');
});

// HUD
function showMessage(text) {
  const el = document.querySelector('#message');
  el.textContent = text;
  el.style.opacity = 1;

  clearTimeout(showMessage.timer);

  showMessage.timer = setTimeout(() => {
    el.style.opacity = 0;
  }, 1600);
}

function updateHUD() {
  document.querySelector('#health').textContent =
    Math.max(0, Math.round(health));

  document.querySelector('#ammo').textContent = ammo;
  document.querySelector('#kills').textContent = kills;
}

function reload() {
  if (reloading || ammo === 30 || reserve <= 0) return;

  reloading = true;
  document.querySelector('#reloadText').textContent = 'RELOADING';

  setTimeout(() => {
    const amount = Math.min(30 - ammo, reserve);
    ammo += amount;
    reserve -= amount;
    reloading = false;

    document.querySelector('#reloadText').textContent = '';
    updateHUD();
  }, 1100);
}

// SHOOTING
const raycaster = new THREE.Raycaster();

function shoot() {
  if (fireCooldown > 0 || reloading || gameOver) return;

  if (ammo <= 0) {
    showMessage('MAGAZINE EMPTY');
    return;
  }

  ammo--;
  fireCooldown = 0.16;

  weapon.position.z = 0.07;
  setTimeout(() => weapon.position.z = 0, 60);

  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

  const targets = enemies.filter(e => e.userData.alive);
  const objects = [];

  targets.forEach(enemy => {
    enemy.traverse(obj => {
      if (obj.isMesh) objects.push(obj);
    });
  });

  const hits = raycaster.intersectObjects(objects, false);

  if (hits.length) {
    let enemy = hits[0].object;

    while (enemy.parent && !enemies.includes(enemy)) {
      enemy = enemy.parent;
    }

    if (enemies.includes(enemy) && enemy.userData.alive) {
      enemy.userData.hp -= 50;

      const marker = document.querySelector('#hitmarker');
      marker.classList.add('show');

      setTimeout(() => marker.classList.remove('show'), 120);

      if (enemy.userData.hp <= 0) {
        enemy.userData.alive = false;
        scene.remove(enemy);
        kills++;
        showMessage('HOSTILE DOWN');
      }
    }
  }

  updateHUD();
}

// DAMAGE
function damage() {
  if (gameOver) return;

  health -= 8;

  const flash = document.querySelector('#damageFlash');
  flash.style.opacity = 0.22;

  setTimeout(() => flash.style.opacity = 0, 100);

  updateHUD();

  if (health <= 0) {
    gameOver = true;
    showMessage('OPERATOR DOWN - RELOAD PAGE');
  }
}

addEventListener('mousedown', e => {
  if (
    e.button === 0 &&
    !isMobile() &&
    document.querySelector('#boot').classList.contains('hidden')
  ) shoot();
});

// MAIN GAME LOOP
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.04);
  fireCooldown -= dt;

  camera.rotation.set(pitch, yaw, 0, 'YXZ');

  if (!gameOver &&
      document.querySelector('#boot').classList.contains('hidden')) {

    let forward =
      (keys.KeyW ? 1 : 0) -
      (keys.KeyS ? 1 : 0) -
      mobileMove.y;

    let strafe =
      (keys.KeyD ? 1 : 0) -
      (keys.KeyA ? 1 : 0) +
      mobileMove.x;

    const move = new THREE.Vector3(strafe, 0, -forward);

    if (move.length() > 1) move.normalize();

    move.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

    camera.position.addScaledVector(move, 5.5 * dt);

    camera.position.x = THREE.MathUtils.clamp(
      camera.position.x, -9, 9
    );

    camera.position.z = THREE.MathUtils.clamp(
      camera.position.z, -70, 12
    );

    camera.position.y = 1.7;

    if (firing) shoot();

    enemies.forEach(enemy => {
      if (!enemy.userData.alive) return;

      enemy.userData.shoot -= dt;

      const dx = camera.position.x - enemy.position.x;
      const dz = camera.position.z - enemy.position.z;
      const distance = Math.hypot(dx, dz);

      enemy.lookAt(camera.position.x, 0, camera.position.z);

      if (distance < 25 && enemy.userData.shoot <= 0) {
        enemy.userData.shoot = 2.2 + Math.random() * 1.8;

        if (Math.random() > 0.25) damage();
      }
    });
  }

  renderer.render(scene, camera);
}

animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
