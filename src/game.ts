import * as THREE from 'three';

// Uniform random quaternion using Shoemake's method (1992)
export function randomQuaternion(): THREE.Quaternion {
  const u1 = Math.random();
  const u2 = Math.random() * Math.PI * 2;
  const u3 = Math.random() * Math.PI * 2;
  const s1 = Math.sqrt(1 - u1);
  const s2 = Math.sqrt(u1);
  return new THREE.Quaternion(
    s1 * Math.sin(u2),
    s1 * Math.cos(u2),
    s2 * Math.sin(u3),
    s2 * Math.cos(u3),
  ).normalize();
}

// Angular distance between two orientations in radians [0, π]
export function angularDistance(a: THREE.Quaternion, b: THREE.Quaternion): number {
  const dot = Math.abs(a.dot(b));
  return 2 * Math.acos(Math.min(dot, 1));
}

// 0–1000 points; perfect = 1000, opposite = 0
export function computeScore(playerQ: THREE.Quaternion, targetQ: THREE.Quaternion): number {
  const theta = angularDistance(playerQ, targetQ);
  return Math.round(1000 * (1 - theta / Math.PI));
}

export interface RoundState {
  round: number;
  totalScore: number;
  bestRoundScore: number | null;
  targetQ: THREE.Quaternion;
  submitted: boolean;
}

export function newRound(prev?: RoundState): RoundState {
  return {
    round: prev ? prev.round + 1 : 1,
    totalScore: prev ? prev.totalScore : 0,
    bestRoundScore: prev ? prev.bestRoundScore : null,
    targetQ: randomQuaternion(),
    submitted: false,
  };
}
