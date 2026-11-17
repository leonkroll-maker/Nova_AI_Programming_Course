// Service worker: the single owner of chrome.alarms and the toolbar badge.
// The UI only writes pomodoro.state; this worker reacts to it.

import { get, set } from "./js/storage.js";
import { updateBadge } from "./js/badge.js";
import {
  computeRemainingMs,
  finishPhase,
  appendSession,
} from "./js/pomodoro-engine.js";

const PHASE_ALARM = "pomodoro";
const TICK_ALARM = "pomodoro-badge-tick";

async function scheduleAlarms(state) {
  await chrome.alarms.clear(PHASE_ALARM);
  await chrome.alarms.clear(TICK_ALARM);
  if (!state || state.phase === "idle" || state.status !== "running") return;
  chrome.alarms.create(PHASE_ALARM, {
    when: Date.now() + computeRemainingMs(state),
  });
  chrome.alarms.create(TICK_ALARM, { periodInMinutes: 1 });
}

async function handlePhaseAlarm() {
  const stored = await get("pomodoro.state");
  const state = stored["pomodoro.state"];
  if (!state || state.phase === "idle") return;

  const { state: newState, completedSession } = finishPhase(state, Date.now());
  const updates = { "pomodoro.state": newState };
  if (completedSession) {
    const existing = await get("pomodoro.sessions");
    updates["pomodoro.sessions"] = appendSession(
      existing["pomodoro.sessions"],
      completedSession
    );
    updates["pomodoro.pendingRating"] = completedSession.id;
  }
  await set(updates);
  await scheduleAlarms(newState);
  updateBadge(newState);
}

async function handleTickAlarm() {
  const stored = await get("pomodoro.state");
  const state = stored["pomodoro.state"];
  if (!state || state.status !== "running") {
    chrome.alarms.clear(TICK_ALARM);
    return;
  }
  updateBadge(state);
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === PHASE_ALARM) handlePhaseAlarm();
  else if (alarm.name === TICK_ALARM) handleTickAlarm();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  const change = changes["pomodoro.state"];
  if (change && change.newValue) {
    scheduleAlarms(change.newValue);
    updateBadge(change.newValue);
  }
});

async function init() {
  const stored = await get("pomodoro.state");
  const state = stored["pomodoro.state"];
  if (state) {
    await scheduleAlarms(state);
    updateBadge(state);
  }
}

chrome.runtime.onInstalled.addListener(init);
chrome.runtime.onStartup.addListener(init);
