// Daily goal widget: one goal + an If-Then plan per local calendar day.

import { get, set } from "./storage.js";
import { dateKey } from "./dates.js";

const DEBOUNCE_MS = 400;
const ROLLOVER_CHECK_MS = 5 * 60 * 1000;

export function init(container) {
  container.innerHTML = `
    <p id="yesterday-goal" class="faded" hidden></p>
    <input id="goal-input" class="text-input goal-input" type="text" maxlength="120" placeholder="What is your one goal today?">
    <div class="if-then-row">
      <span>If</span>
      <input id="if-input" class="text-input if-then-input" type="text" placeholder="this happens">
      <span>then I will</span>
      <input id="then-input" class="text-input if-then-input" type="text" placeholder="do this">
    </div>
    <label id="goal-label" class="done-label">
      <input id="goal-done" type="checkbox">
      <svg class="checkmark" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M4 12.5 L10 18 L20 6" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
      </svg>
      <span>Done</span>
    </label>`;

  const goalInput = container.querySelector("#goal-input");
  const ifInput = container.querySelector("#if-input");
  const thenInput = container.querySelector("#then-input");
  const doneBox = container.querySelector("#goal-done");
  const doneLabel = container.querySelector("#goal-label");
  const yesterdayEl = container.querySelector("#yesterday-goal");

  let currentKey = dateKey(new Date());
  let timer = null;

  function keyFor(date) {
    return `intentions.${dateKey(date)}`;
  }

  function apply(entry) {
    const e = entry || {};
    goalInput.value = e.goal || "";
    ifInput.value = e.ifThen?.ifPart || "";
    thenInput.value = e.ifThen?.thenPart || "";
    doneBox.checked = !!e.done;
    doneLabel.classList.toggle("done", !!e.done);
    goalInput.classList.toggle("done", !!e.done);
  }

  async function loadToday() {
    currentKey = dateKey(new Date());
    const stored = await get(`intentions.${currentKey}`);
    apply(stored[`intentions.${currentKey}`]);
  }

  async function loadYesterday() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const key = keyFor(d);
    const stored = await get(key);
    const goal = stored[key]?.goal;
    if (goal) {
      yesterdayEl.textContent = `Yesterday: ${goal}`;
      yesterdayEl.hidden = false;
    } else {
      yesterdayEl.hidden = true;
    }
  }

  async function persist() {
    const entry = {
      goal: goalInput.value,
      ifThen: { ifPart: ifInput.value, thenPart: thenInput.value },
      done: doneBox.checked,
      updatedAt: Date.now(),
    };
    await set({ [`intentions.${currentKey}`]: entry });
  }

  function schedulePersist() {
    clearTimeout(timer);
    timer = setTimeout(persist, DEBOUNCE_MS);
  }

  for (const input of [goalInput, ifInput, thenInput]) {
    input.addEventListener("input", schedulePersist);
  }
  doneBox.addEventListener("change", () => {
    doneLabel.classList.toggle("done", doneBox.checked);
    goalInput.classList.toggle("done", doneBox.checked);
    schedulePersist();
  });

  // Keep multiple open tabs in sync.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    const change = changes[`intentions.${currentKey}`];
    if (change && change.newValue) apply(change.newValue);
  });

  // Midnight rollover: reload when the local date changes.
  setInterval(() => {
    if (dateKey(new Date()) !== currentKey) {
      loadToday();
      loadYesterday();
    }
  }, ROLLOVER_CHECK_MS);

  loadToday();
  loadYesterday();
}
