import { computeRemainingMs } from "./pomodoro-engine.js";

// Badge text is limited to ~4 characters, so it shows whole minutes, not MM:SS.
export function updateBadge(state) {
  if (!state || state.phase === "idle") {
    chrome.action.setBadgeText({ text: "" });
    return;
  }
  const minutes = Math.max(1, Math.ceil(computeRemainingMs(state) / 60000));
  chrome.action.setBadgeText({ text: String(minutes) });
  chrome.action.setBadgeBackgroundColor({
    color: state.phase === "work" ? "#4f46e5" : "#16a34a",
  });
}
