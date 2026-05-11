import * as THREE from 'three';

// Maps a 2D canvas point to a point on a virtual trackball sphere.
function projectOnSphere(x: number, y: number, canvas: HTMLCanvasElement): THREE.Vector3 {
  const rect = canvas.getBoundingClientRect();
  const nx = (2 * (x - rect.left) / rect.width) - 1;
  const ny = 1 - (2 * (y - rect.top) / rect.height);
  const r2 = nx * nx + ny * ny;
  return r2 <= 1
    ? new THREE.Vector3(nx, ny, Math.sqrt(1 - r2))
    : new THREE.Vector3(nx, ny, 0).normalize();
}

export function attachArcball(canvas: HTMLCanvasElement, target: THREE.Object3D, onChange: () => void) {
  let dragging = false;
  let prev = new THREE.Vector3();
  const baseQuat = new THREE.Quaternion();

  const getPoint = (e: MouseEvent | Touch) =>
    projectOnSphere(e.clientX, e.clientY, canvas);

  const onDown = (e: MouseEvent | Touch) => {
    dragging = true;
    prev = getPoint(e);
    baseQuat.copy(target.quaternion);
  };

  const onMove = (e: MouseEvent | Touch) => {
    if (!dragging) return;
    const curr = getPoint(e);

    // Rotation axis is cross product of the two sphere points
    const axis = new THREE.Vector3().crossVectors(prev, curr);
    if (axis.lengthSq() < 1e-10) return;

    const angle = prev.angleTo(curr) * 2.5; // multiply for faster feel
    const delta = new THREE.Quaternion().setFromAxisAngle(axis.normalize(), angle);

    // Apply delta in world space on top of base orientation
    target.quaternion.copy(delta.multiply(baseQuat));
    onChange();
  };

  const onUp = () => { dragging = false; };

  canvas.addEventListener('mousedown', (e) => { e.preventDefault(); onDown(e); });
  window.addEventListener('mousemove', (e) => onMove(e));
  window.addEventListener('mouseup', onUp);

  canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onDown(e.touches[0]); }, { passive: false });
  window.addEventListener('touchmove', (e) => { if (dragging) { e.preventDefault(); onMove(e.touches[0]); } }, { passive: false });
  window.addEventListener('touchend', onUp);
}
