// Pomodoro widget UI + rating modal. The UI only writes pomodoro.state;
// the service worker owns alarms and the badge.

import { get, set } from "./storage.js";
import {
  idleState,
  startWork,
  pause,
  resume,
  finishPhase,
  computeRemainingMs,
  appendSession,
} from "./pomodoro-engine.js";
import { renderWeeklyChart } from "./pomodoro-chart.js";

const PHASE_LABELS = { idle: "Ready", work: "Focus", break: "Break" };

export async function init(container) {
  container.hidden = false;
  container.innerHTML = `
    <p id="pomodoro-phase" class="widget-phase"></p>
    <p id="pomodoro-countdown" class="widget-countdown"></p>
    <div class="widget-controls">
      <button id="pomodoro-start" type="button">Start</button>
      <button id="pomodoro-pause" type="button" hidden>Pause</button>
      <button id="pomodoro-resume" type="button" hidden>Resume</button>
      <button id="pomodoro-skip" type="button" hidden>Skip</button>
    </div>
    <details id="pomodoro-weekly-toggle">
      <summary>This week</summary>
      <div id="pomodoro-weekly"></div>
    </details>`;

  const phaseEl = container.querySelector("#pomodoro-phase");
  const countdownEl = container.querySelector("#pomodoro-countdown");
  const startBtn = container.querySelector("#pomodoro-start");
  const pauseBtn = container.querySelector("#pomodoro-pause");
  const resumeBtn = container.querySelector("#pomodoro-resume");
  const skipBtn = container.querySelector("#pomodoro-skip");
  const weeklyEl = container.querySelector("#pomodoro-weekly");

  const modal = document.getElementById("rating-modal");
  const ratingButtons = modal.querySelectorAll("#rating-scale button");
  const distractionInput = modal.querySelector("#distraction-input");
  const submitBtn = modal.querySelector("#rating-submit");

  let state = idleState();
  let selectedRating = null;

  function render() {
    const idle = state.phase === "idle";
    const ms = computeRemainingMs(state);
    const total = Math.ceil(ms / 1000);
    const mm = String(Math.floor(total / 60)).padStart(2, "0");
    const ss = String(total % 60).padStart(2, "0");
    phaseEl.textContent = PHASE_LABELS[state.phase];
    countdownEl.textContent = `${mm}:${ss}`;
    startBtn.hidden = !idle;
    pauseBtn.hidden = idle || state.status !== "running";
    resumeBtn.hidden = idle || state.status !== "paused";
    skipBtn.hidden = idle;
  }

  async function renderChart() {
    const stored = await get("pomodoro.sessions");
    renderWeeklyChart(weeklyEl, stored["pomodoro.sessions"] || []);
  }

  async function writeState(newState) {
    state = newState;
    render();
    await set({ "pomodoro.state": newState });
  }

  startBtn.addEventListener("click", () => writeState(startWork(Date.now())));
  pauseBtn.addEventListener("click", () => writeState(pause(state, Date.now())));
  resumeBtn.addEventListener("click", () => writeState(resume(state, Date.now())));

  // Skip ends the current phase immediately through the normal finishPhase path.
  skipBtn.addEventListener("click", async () => {
    const { state: next, completedSession } = finishPhase(state, Date.now());
    const updates = { "pomodoro.state": next };
    if (completedSession) {
      const stored = await get("pomodoro.sessions");
      updates["pomodoro.sessions"] = appendSession(
        stored["pomodoro.sessions"],
        completedSession
      );
      updates["pomodoro.pendingRating"] = completedSession.id;
    }
    state = next;
    render();
    await set(updates);
  });

  // Rating modal
  function openModal() {
    selectedRating = null;
    distractionInput.value = "";
    ratingButtons.forEach((b) => b.classList.remove("selected"));
    modal.hidden = false;
  }

  ratingButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRating = Number(btn.dataset.rating);
      ratingButtons.forEach((b) => b.classList.toggle("selected", b === btn));
    });
  });

  submitBtn.addEventListener("click", async () => {
    const stored = await get(["pomodoro.sessions", "pomodoro.pendingRating"]);
    const id = stored["pomodoro.pendingRating"];
    const sessions = (stored["pomodoro.sessions"] || []).map((s) =>
      s.id === id
        ? {
            ...s,
            rating: selectedRating,
            distraction: distractionInput.value.trim() || null,
            ratedAt: Date.now(),
          }
        : s
    );
    await set({ "pomodoro.sessions": sessions, "pomodoro.pendingRating": null });
    renderChart();
    modal.hidden = true;
  });

  // Keep every open tab in sync.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes["pomodoro.state"]?.newValue) {
      state = changes["pomodoro.state"].newValue;
      render();
    }
    if (changes["pomodoro.pendingRating"]?.newValue) openModal();
    if (changes["pomodoro.sessions"]) renderChart();
  });

  const stored = await get([
    "pomodoro.state",
    "pomodoro.pendingRating",
  ]);
  state = stored["pomodoro.state"] || idleState();
  render();
  renderChart();
  if (stored["pomodoro.pendingRating"]) openModal();
  setInterval(render, 1000);
}
