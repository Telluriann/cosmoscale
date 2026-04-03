import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const loadingEl = document.getElementById('loading');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio ?? 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.02);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  2000
);
camera.position.set(0, 2, 8);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 1, 0);
controls.update();

scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const dir = new THREE.DirectionalLight(0xffffff, 0.6);
dir.position.set(5, 10, 7);
scene.add(dir);

// A tiny bit of ground reference (subtle, optional).
const grid = new THREE.GridHelper(24, 24, 0x1a2a3b, 0x0c1220);
grid.material.opacity = 0.35;
grid.material.transparent = true;
grid.position.y = 0;
scene.add(grid);

function createStarfield({
  count = 12000,
  radius = 900,
  minRadius = 80,
  size = 1.15,
} = {}) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const r = Math.cbrt(Math.random()) * (radius - minRadius) + minRadius;
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random() * 2 - 1;
    const phi = Math.acos(u);

    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.cos(phi);
    const z = r * Math.sin(phi) * Math.sin(theta);

    const idx = i * 3;
    positions[idx + 0] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = z;

    const t = Math.random();
    color.setHSL(0.58 + (t - 0.5) * 0.08, 0.25, 0.75 + (t - 0.5) * 0.18);
    colors[idx + 0] = color.r;
    colors[idx + 1] = color.g;
    colors[idx + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();

  const material = new THREE.PointsMaterial({
    size,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  return new THREE.Points(geometry, material);
}

const stars = createStarfield();
scene.add(stars);

function createPlanet({ radius, color, emissive, roughness, metalness } = {}) {
  const geometry = new THREE.SphereGeometry(radius, 48, 32);
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.35,
    roughness,
    metalness,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// Simple "solar system" style orbits (no textures needed).
const system = new THREE.Group();
system.position.set(0, 1, 0);
scene.add(system);

const planetA = createPlanet({
  radius: 0.75,
  color: 0x7bdcff,
  emissive: 0x153040,
  roughness: 0.35,
  metalness: 0.05,
});

const planetB = createPlanet({
  radius: 0.45,
  color: 0xb48bff,
  emissive: 0x1b1030,
  roughness: 0.55,
  metalness: 0.08,
});

const planetC = createPlanet({
  radius: 0.3,
  color: 0xffb86b,
  emissive: 0x2f1608,
  roughness: 0.6,
  metalness: 0.02,
});

system.add(planetA, planetB, planetC);

const rimLight = new THREE.PointLight(0x9ccfff, 1.15, 30, 2.0);
rimLight.position.set(-4, 4, -3);
scene.add(rimLight);

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio ?? 1, 2));
}
window.addEventListener('resize', onResize, { passive: true });

const clock = new THREE.Clock();
let firstFrame = true;
function animate() {
  requestAnimationFrame(animate);

  const dt = clock.getDelta();
  stars.rotation.y += dt * 0.02;
  stars.rotation.x += dt * 0.005;

  const t = clock.getElapsedTime();
  system.rotation.y = t * 0.18;

  planetA.position.set(Math.cos(t * 0.45) * 2.2, 0.2 + Math.sin(t * 0.7) * 0.12, Math.sin(t * 0.45) * 2.2);
  planetA.rotation.y += dt * 0.25;

  planetB.position.set(Math.cos(t * 0.7 + 1.7) * 3.6, 0.6 + Math.sin(t * 0.9) * 0.18, Math.sin(t * 0.7 + 1.7) * 3.6);
  planetB.rotation.y += dt * 0.4;

  planetC.position.set(Math.cos(t * 1.05 - 0.8) * 1.4, 1.2 + Math.sin(t * 1.1) * 0.2, Math.sin(t * 1.05 - 0.8) * 1.4);
  planetC.rotation.y += dt * 0.8;

  controls.update();
  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    if (loadingEl) {
      loadingEl.classList.add('hidden');
      window.setTimeout(() => loadingEl.remove(), 520);
    }
  }
}
animate();

