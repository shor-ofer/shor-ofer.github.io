// Rotating 3D cube behind the counter number (three.js).
import { Scene, PerspectiveCamera, WebGLRenderer, BoxGeometry, EdgesGeometry, MeshStandardMaterial,
         LineBasicMaterial, Mesh, LineSegments, AmbientLight, DirectionalLight } from './lib/three.min.js';

const canvas = document.getElementById('cube');
const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new Scene();
const camera = new PerspectiveCamera(40, 1, 0.1, 100);
camera.position.z = 5;

const geo = new BoxGeometry(1.6, 1.6, 1.6);
const cube = new Mesh(geo, new MeshStandardMaterial({
  color: 0xa5b4fc, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.85 }));
cube.add(new LineSegments(new EdgesGeometry(geo), new LineBasicMaterial({ color: 0x4f46e5 })));
scene.add(cube);

scene.add(new AmbientLight(0xffffff, 1.2));
const sun = new DirectionalLight(0xffffff, 2.2);
sun.position.set(3, 4, 5);
scene.add(sun);

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// Spin a little faster for a moment after each tap on "Count +1".
let boost = 0;
document.getElementById('inc').addEventListener('click', () => { boost = 1; });

let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  const speed = 1 + boost * 6;
  boost = Math.max(0, boost - dt * 2);
  cube.rotation.x += 0.5 * speed * dt;
  cube.rotation.y += 0.8 * speed * dt;
  renderer.render(scene, camera);
});
