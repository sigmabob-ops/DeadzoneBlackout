import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

loader.load(
  loader.load(
  'infantry-soldier.glb',

  function (gltf) {
    const soldier = gltf.scene;

    soldier.scale.set(1, 1, 1);
    soldier.position.set(0, 0, -10);

    soldier.traverse(function (object) {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    scene.add(soldier);

    console.log('Soldier loaded successfully!');
  },

  undefined,

  function (error) {
    console.error('Soldier failed to load:', error);
  }
);
