import './style.css';
import { createViewports, renderAll } from './scene';
import { attachArcball } from './arcball';
import { newRound, computeScore, angularDistance } from './game';
import type { RoundState } from './game';

// --- DOM refs ---
const elRound = document.getElementById('round-num')!;
const elTotal = document.getElementById('total-score')!;
const elBest = document.getElementById('best-score')!;
const elFeedback = document.getElementById('feedback')!;
const elFeedbackScore = document.getElementById('feedback-score')!;
const elFeedbackDelta = document.getElementById('feedback-delta')!;
const btnSubmit = document.getElementById('btn-submit') as HTMLButtonElement;
const btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
const btnNext = document.getElementById('btn-next') as HTMLButtonElement;

// --- Scene setup ---
const { target, player } = createViewports();

// --- Game state ---
let state: RoundState = newRound();

function applyRound() {
  target.mouse.quaternion.copy(state.targetQ);
  player.mouse.quaternion.identity();
  elRound.textContent = String(state.round);
  elTotal.textContent = String(state.totalScore);
  elBest.textContent = state.bestRoundScore !== null ? String(state.bestRoundScore) : '—';
  elFeedback.style.display = 'none';
  btnSubmit.disabled = false;
  renderAll(target, player);
}

applyRound();

// --- Arcball on player canvas ---
const playerCanvas = document.getElementById('canvas-player') as HTMLCanvasElement;
attachArcball(playerCanvas, player.mouse, () => {
  renderAll(target, player);
});

// --- Submit ---
btnSubmit.addEventListener('click', () => {
  if (state.submitted) return;
  state.submitted = true;
  btnSubmit.disabled = true;

  const score = computeScore(player.mouse.quaternion, state.targetQ);
  const deltaRad = angularDistance(player.mouse.quaternion, state.targetQ);
  const deltaDeg = Math.round((deltaRad * 180) / Math.PI);

  state.totalScore += score;
  if (state.bestRoundScore === null || score > state.bestRoundScore) {
    state.bestRoundScore = score;
  }

  elTotal.textContent = String(state.totalScore);
  elBest.textContent = String(state.bestRoundScore);

  // Show feedback
  elFeedbackScore.textContent = `+${score} pts`;
  elFeedbackDelta.textContent = `${deltaDeg}° off from target`;
  elFeedback.style.display = 'flex';

  // Animate player mouse toward target to show correct answer
  animateToTarget();
});

// --- Reset player rotation ---
btnReset.addEventListener('click', () => {
  if (state.submitted) return;
  player.mouse.quaternion.identity();
  renderAll(target, player);
});

// --- Next round ---
btnNext.addEventListener('click', () => {
  state = newRound(state);
  applyRound();
});

// --- Animate player mesh toward target after submit ---
function animateToTarget() {
  const start = player.mouse.quaternion.clone();
  const end = state.targetQ.clone();
  const duration = 900;
  const t0 = performance.now();

  function step(now: number) {
    const t = Math.min((now - t0) / duration, 1);
    const ease = 1 - Math.pow(1 - t, 3); // cubic ease-out
    player.mouse.quaternion.slerpQuaternions(start, end, ease);
    renderAll(target, player);
    if (t < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

// --- Idle render loop (keeps axes visible) ---
function loop() {
  renderAll(target, player);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
