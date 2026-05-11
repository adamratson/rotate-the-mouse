import * as THREE from 'three';
import { createMouseMesh } from './mouse-mesh';

export interface Viewport {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  mouse: THREE.Group;
  renderer: THREE.WebGLRenderer;
}

const CANVAS_SIZE = 320;

function makeViewport(canvas: HTMLCanvasElement, color: number): Viewport {
  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(CANVAS_SIZE, CANVAS_SIZE);
  renderer.setClearColor(0x080810, 1);

  const scene = new THREE.Scene();

  // Subtle ambient + directional light (even wireframes benefit from slight tint)
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(3, 5, 5);
  scene.add(dir);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 1.2, 4.5);
  camera.lookAt(0, 0, 0);

  const mouse = createMouseMesh(color);
  scene.add(mouse);

  // Reference axes (thin, low-opacity)
  const axesMat = (c: number) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.18 });
  const axis = (a: THREE.Vector3, b: THREE.Vector3, mat: THREE.LineBasicMaterial) => {
    const g = new THREE.BufferGeometry().setFromPoints([a, b]);
    scene.add(new THREE.Line(g, mat));
  };
  axis(new THREE.Vector3(-3, 0, 0), new THREE.Vector3(3, 0, 0), axesMat(0xff4444));
  axis(new THREE.Vector3(0, -3, 0), new THREE.Vector3(0, 3, 0), axesMat(0x44ff44));
  axis(new THREE.Vector3(0, 0, -3), new THREE.Vector3(0, 0, 3), axesMat(0x4488ff));

  return { scene, camera, mouse, renderer };
}

export function createViewports(): { target: Viewport; player: Viewport } {
  const targetCanvas = document.getElementById('canvas-target') as HTMLCanvasElement;
  const playerCanvas = document.getElementById('canvas-player') as HTMLCanvasElement;

  return {
    target: makeViewport(targetCanvas, 0xff6b6b),
    player: makeViewport(playerCanvas, 0x7df9c0),
  };
}

export function renderAll(target: Viewport, player: Viewport) {
  target.renderer.render(target.scene, target.camera);
  player.renderer.render(player.scene, player.camera);
}
