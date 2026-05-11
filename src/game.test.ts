import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { randomQuaternion, angularDistance, computeScore, newRound } from './game';

describe('randomQuaternion', () => {
  it('returns a unit quaternion', () => {
    const q = randomQuaternion();
    expect(q.length()).toBeCloseTo(1, 10);
  });

  it('all components are finite', () => {
    const q = randomQuaternion();
    expect(isFinite(q.x) && isFinite(q.y) && isFinite(q.z) && isFinite(q.w)).toBe(true);
  });

  it('produces different values on successive calls', () => {
    const keys = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const q = randomQuaternion();
      keys.add(`${q.x.toFixed(8)},${q.w.toFixed(8)}`);
    }
    expect(keys.size).toBeGreaterThan(1);
  });
});

describe('angularDistance', () => {
  it('is 0 for identical quaternions', () => {
    const q = new THREE.Quaternion(0.5, 0.5, 0.5, 0.5).normalize();
    expect(angularDistance(q, q)).toBeCloseTo(0, 10);
  });

  it('is 0 for q and its negation (same physical orientation)', () => {
    const q = new THREE.Quaternion(0.3, 0.5, 0.2, 0.7).normalize();
    const neg = new THREE.Quaternion(-q.x, -q.y, -q.z, -q.w);
    expect(angularDistance(q, neg)).toBeCloseTo(0, 10);
  });

  it('is π for a 180° rotation away from identity', () => {
    const identity = new THREE.Quaternion(0, 0, 0, 1);
    const flip = new THREE.Quaternion(0, 1, 0, 0); // 180° around Y
    expect(angularDistance(identity, flip)).toBeCloseTo(Math.PI, 10);
  });

  it('is π/2 for a 90° rotation away from identity', () => {
    const identity = new THREE.Quaternion(0, 0, 0, 1);
    const r90y = new THREE.Quaternion(0, Math.sin(Math.PI / 4), 0, Math.cos(Math.PI / 4));
    expect(angularDistance(identity, r90y)).toBeCloseTo(Math.PI / 2, 10);
  });

  it('is symmetric: d(a,b) === d(b,a)', () => {
    const a = randomQuaternion();
    const b = randomQuaternion();
    expect(angularDistance(a, b)).toBeCloseTo(angularDistance(b, a), 10);
  });

  it('always returns a value in [0, π]', () => {
    for (let i = 0; i < 30; i++) {
      const d = angularDistance(randomQuaternion(), randomQuaternion());
      expect(d).toBeGreaterThanOrEqual(0);
      expect(d).toBeLessThanOrEqual(Math.PI + 1e-10);
    }
  });
});

describe('computeScore', () => {
  it('returns 1000 for a perfect match', () => {
    const q = new THREE.Quaternion(0, 0, 0, 1);
    expect(computeScore(q, q)).toBe(1000);
  });

  it('returns 1000 for q vs its negation (same orientation)', () => {
    const q = new THREE.Quaternion(0, 0, 0, 1);
    const neg = new THREE.Quaternion(0, 0, 0, -1);
    expect(computeScore(q, neg)).toBe(1000);
  });

  it('returns 0 for a 180° mismatch', () => {
    const identity = new THREE.Quaternion(0, 0, 0, 1);
    const flip = new THREE.Quaternion(0, 1, 0, 0);
    expect(computeScore(identity, flip)).toBe(0);
  });

  it('returns 500 for a 90° mismatch', () => {
    const identity = new THREE.Quaternion(0, 0, 0, 1);
    const r90y = new THREE.Quaternion(0, Math.sin(Math.PI / 4), 0, Math.cos(Math.PI / 4));
    expect(computeScore(identity, r90y)).toBe(500);
  });

  it('always returns an integer', () => {
    for (let i = 0; i < 50; i++) {
      const s = computeScore(randomQuaternion(), randomQuaternion());
      expect(Number.isInteger(s)).toBe(true);
    }
  });

  it('always returns a value in [0, 1000]', () => {
    for (let i = 0; i < 50; i++) {
      const s = computeScore(randomQuaternion(), randomQuaternion());
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1000);
    }
  });

  it('is symmetric: score(a,b) === score(b,a)', () => {
    const a = randomQuaternion();
    const b = randomQuaternion();
    expect(computeScore(a, b)).toBe(computeScore(b, a));
  });
});

describe('newRound', () => {
  it('starts at round 1 with zero score and no best', () => {
    const state = newRound();
    expect(state.round).toBe(1);
    expect(state.totalScore).toBe(0);
    expect(state.bestRoundScore).toBeNull();
    expect(state.submitted).toBe(false);
  });

  it('generates a normalized targetQ', () => {
    const { targetQ } = newRound();
    expect(targetQ.length()).toBeCloseTo(1, 10);
  });

  it('increments round number', () => {
    const first = newRound();
    const second = newRound(first);
    const third = newRound(second);
    expect(second.round).toBe(2);
    expect(third.round).toBe(3);
  });

  it('carries totalScore forward', () => {
    const first = newRound();
    const withScore = { ...first, totalScore: 850, bestRoundScore: 850 };
    const second = newRound(withScore);
    expect(second.totalScore).toBe(850);
  });

  it('carries bestRoundScore forward', () => {
    const first = newRound();
    const withBest = { ...first, bestRoundScore: 920 };
    const second = newRound(withBest);
    expect(second.bestRoundScore).toBe(920);
  });

  it('always starts submitted as false', () => {
    const submitted = { ...newRound(), submitted: true };
    const next = newRound(submitted);
    expect(next.submitted).toBe(false);
  });

  it('generates a different targetQ each round', () => {
    const a = newRound();
    const b = newRound(a);
    const sameX = Math.abs(a.targetQ.x - b.targetQ.x) < 1e-12;
    const sameW = Math.abs(a.targetQ.w - b.targetQ.w) < 1e-12;
    expect(sameX && sameW).toBe(false);
  });
});
