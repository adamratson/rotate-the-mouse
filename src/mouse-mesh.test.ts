import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createMouseMesh } from './mouse-mesh';

describe('createMouseMesh', () => {
  it('returns a THREE.Group', () => {
    const mesh = createMouseMesh();
    expect(mesh).toBeInstanceOf(THREE.Group);
  });

  it('has many child line objects (body + features)', () => {
    const mesh = createMouseMesh();
    // body rings (10) + longitudinals + ears + tail + whiskers + eyes + nose
    expect(mesh.children.length).toBeGreaterThan(30);
  });

  it('all children are Line objects', () => {
    const mesh = createMouseMesh();
    for (const child of mesh.children) {
      expect(child).toBeInstanceOf(THREE.Line);
    }
  });

  it('applies a uniform scale', () => {
    const mesh = createMouseMesh();
    expect(mesh.scale.x).toBeCloseTo(mesh.scale.y, 10);
    expect(mesh.scale.y).toBeCloseTo(mesh.scale.z, 10);
    expect(mesh.scale.x).toBeGreaterThan(0);
  });

  it('accepts a custom colour without throwing', () => {
    expect(() => createMouseMesh(0xff0000)).not.toThrow();
    expect(() => createMouseMesh(0x000000)).not.toThrow();
    expect(() => createMouseMesh(0xffffff)).not.toThrow();
  });

  it('default colour differs from a custom colour', () => {
    const def = createMouseMesh();
    const red = createMouseMesh(0xff0000);
    const defMat = (def.children[0] as THREE.Line).material as THREE.LineBasicMaterial;
    const redMat = (red.children[0] as THREE.Line).material as THREE.LineBasicMaterial;
    expect(defMat.color.getHex()).not.toBe(redMat.color.getHex());
  });

  it('all child geometries have at least 2 positions', () => {
    const mesh = createMouseMesh();
    for (const child of mesh.children) {
      const line = child as THREE.Line;
      const pos = line.geometry.getAttribute('position');
      expect(pos.count).toBeGreaterThanOrEqual(2);
    }
  });
});
