// RoomCheck entry point.
// Today: boots three.js and renders a spinning test cube so the setup works.
// Later: globe → city → hotel → room flow wired together from here.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

const canvas = document.getElementById('scene');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e1014);

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(3, 2.5, 3);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(3, 4, 2);
scene.add(light, new THREE.AmbientLight(0x6ea8ff, 0.6));

// Spinning test cube — will be replaced by the globe.
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0x6ea8ff, roughness: 0.4 })
);
scene.add(cube);

const hint = document.getElementById('hint');
hint.textContent = 'RoomCheck runs — drag to orbit, scroll to zoom.';

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop(() => {
  cube.rotation.y += 0.01;
  cube.rotation.x += 0.004;
  controls.update();
  renderer.render(scene, camera);
});
