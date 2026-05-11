import * as THREE from 'three';

export function createMouseMesh(color: number = 0x7df9c0): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color });

  const polyline = (pts: THREE.Vector3[]) => {
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  };
  const seg = (a: THREE.Vector3, b: THREE.Vector3) => polyline([a, b]);

  const ring = (
    center: THREE.Vector3,
    u: THREE.Vector3,
    v: THREE.Vector3,
    r: number,
    segs = 16,
  ) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(
        center.clone()
          .addScaledVector(u, r * Math.cos(a))
          .addScaledVector(v, r * Math.sin(a))
      );
    }
    polyline(pts);
  };

  // ── Body + Head (lofted along Z) ────────────────────────────────────────
  // Mouse faces -Z (snout forward); tail trails in +Z; up is +Y.
  // Each section is an ellipse with bottom resting at y=0, so the underside
  // is consistent. Neck pinch gives head/body separation.
  const body = [
    { z: -1.85, rx: 0.05, ry: 0.05 },  // nose tip
    { z: -1.62, rx: 0.16, ry: 0.14 },  // snout
    { z: -1.32, rx: 0.32, ry: 0.28 },  // mouth / lower face
    { z: -1.02, rx: 0.46, ry: 0.40 },  // cheeks (widest head)
    { z: -0.75, rx: 0.36, ry: 0.30 },  // neck pinch
    { z: -0.40, rx: 0.55, ry: 0.42 },  // shoulders
    { z:  0.00, rx: 0.68, ry: 0.50 },  // mid body (widest)
    { z:  0.42, rx: 0.62, ry: 0.45 },  // back
    { z:  0.82, rx: 0.40, ry: 0.30 },  // hindquarters
    { z:  1.10, rx: 0.18, ry: 0.14 },  // base of tail
  ];

  const RING_SEGS = 18;
  const sectionPt = (s: typeof body[0], a: number) =>
    new THREE.Vector3(s.rx * Math.cos(a), s.ry + s.ry * Math.sin(a), s.z);

  // Cross-section rings
  for (const s of body) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= RING_SEGS; i++) pts.push(sectionPt(s, (i / RING_SEGS) * Math.PI * 2));
    polyline(pts);
  }

  // Longitudinal lines
  const LONG = 10;
  for (let li = 0; li < LONG; li++) {
    const a = (li / LONG) * Math.PI * 2;
    for (let si = 0; si < body.length - 1; si++) {
      seg(sectionPt(body[si], a), sectionPt(body[si + 1], a));
    }
  }

  // ── Ears (cup-shaped, on top of the head) ───────────────────────────────
  // Each ear: outer rim + smaller inner ring (recessed) + connecting spokes.
  // The whole ear is oriented so its opening faces up-and-outward.
  const buildEar = (side: 1 | -1) => {
    const center = new THREE.Vector3(side * 0.28, 0.95, -1.00);
    // Outward direction (where the ear "opens" to)
    const N = new THREE.Vector3(side * 0.45, 0.85, -0.10).normalize();
    // Basis perpendicular to N
    const tmp = new THREE.Vector3(0, 0, 1);
    const U = new THREE.Vector3().crossVectors(N, tmp).normalize();
    const V = new THREE.Vector3().crossVectors(N, U).normalize();

    const Router = 0.30;
    const Rinner = 0.16;
    const depth = 0.10; // how deep the ear cup goes
    const innerCenter = center.clone().addScaledVector(N, -depth);

    ring(center, U, V, Router, 18);
    ring(innerCenter, U, V, Rinner, 14);

    // Spokes connecting outer rim to inner ring
    const SPOKES = 8;
    for (let i = 0; i < SPOKES; i++) {
      const a = (i / SPOKES) * Math.PI * 2;
      const outerPt = center.clone()
        .addScaledVector(U, Router * Math.cos(a))
        .addScaledVector(V, Router * Math.sin(a));
      const innerPt = innerCenter.clone()
        .addScaledVector(U, Rinner * Math.cos(a))
        .addScaledVector(V, Rinner * Math.sin(a));
      seg(outerPt, innerPt);
    }

    // Stem: short line from inner ring to head top
    const headTop = new THREE.Vector3(side * 0.20, body[3].ry * 1.92, body[3].z);
    seg(innerCenter, headTop);
  };
  buildEar(1);
  buildEar(-1);

  // ── Eyes (small rings on the face) ──────────────────────────────────────
  for (const side of [-1, 1] as const) {
    const eyeCenter = new THREE.Vector3(side * 0.30, 0.48, -1.18);
    const N = new THREE.Vector3(side * 0.7, 0.15, -0.7).normalize();
    const tmp = new THREE.Vector3(0, 1, 0);
    const U = new THREE.Vector3().crossVectors(N, tmp).normalize();
    const V = new THREE.Vector3().crossVectors(N, U).normalize();
    ring(eyeCenter, U, V, 0.06, 12);
  }

  // ── Nose tip ────────────────────────────────────────────────────────────
  // Tiny ring at the very front
  {
    const c = new THREE.Vector3(0, 0.06, -1.88);
    const U = new THREE.Vector3(1, 0, 0);
    const V = new THREE.Vector3(0, 1, 0);
    ring(c, U, V, 0.04, 10);
  }

  // ── Whiskers (3 per side from the snout) ────────────────────────────────
  for (const side of [-1, 1]) {
    const root = new THREE.Vector3(side * 0.09, 0.12, -1.55);
    const tips = [
      new THREE.Vector3(side * 0.55, 0.18, -1.65),
      new THREE.Vector3(side * 0.60, 0.10, -1.50),
      new THREE.Vector3(side * 0.50, 0.04, -1.35),
    ];
    for (const tip of tips) seg(root, tip);
  }

  // ── Tail (smooth curve with tapering rings) ─────────────────────────────
  const tailControls = [
    new THREE.Vector3( 0.00, 0.20, 1.10),  // base (continues from body)
    new THREE.Vector3( 0.00, 0.26, 1.45),
    new THREE.Vector3( 0.05, 0.36, 1.85),
    new THREE.Vector3( 0.12, 0.48, 2.25),
    new THREE.Vector3( 0.22, 0.58, 2.60),
    new THREE.Vector3( 0.32, 0.65, 2.90),
  ];
  const tailRadii = [0.12, 0.10, 0.078, 0.058, 0.038, 0.012];

  const tailCurve = new THREE.CatmullRomCurve3(tailControls);

  // Center spine of tail (smooth polyline)
  const TAIL_SAMPLES = 50;
  const spine: THREE.Vector3[] = [];
  for (let i = 0; i <= TAIL_SAMPLES; i++) spine.push(tailCurve.getPoint(i / TAIL_SAMPLES));
  polyline(spine);

  // Cross-section rings along tail
  for (let i = 0; i < tailControls.length; i++) {
    const t = i / (tailControls.length - 1);
    const c = tailCurve.getPoint(t);
    const tan = tailCurve.getTangent(t).normalize();
    const tmp = Math.abs(tan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const U = new THREE.Vector3().crossVectors(tan, tmp).normalize();
    const V = new THREE.Vector3().crossVectors(tan, U).normalize();
    ring(c, U, V, tailRadii[i], 10);
  }

  // ── Center on the body's mid-point so rotation feels natural ────────────
  // Body widest at z=0 already, so no translation needed; tail just trails.

  group.scale.setScalar(0.55);
  return group;
}
