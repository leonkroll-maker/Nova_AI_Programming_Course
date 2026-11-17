// Pure Pomodoro state transitions: no DOM, no chrome.*.
// Time is stored as an absolute phaseStartedAt + phaseDurationMs, never as a
// ticking counter, so any context (even a freshly woken service worker) can
// recompute the remaining time.

export const WORK_MS = 25 * 60 * 1000;
export const BREAK_MS = 5 * 60 * 1000;
export const MAX_SESSIONS = 500;

export function idleState() {
  return {
    phase: "idle",
    status: "paused",
    phaseStartedAt: null,
    phaseDurationMs: 0,
    remainingMsAtPause: null,
    sessionId: null,
    sessionStartedAt: null,
  };
}

export function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function computeRemainingMs(s, now = Date.now()) {
  if (s.phase === "idle") return 0;
  if (s.status === "paused") return s.remainingMsAtPause ?? 0;
  return Math.max(0, s.phaseDurationMs - (now - s.phaseStartedAt));
}

export function startWork(now = Date.now()) {
  return {
    phase: "work",
    status: "running",
    phaseStartedAt: now,
    phaseDurationMs: WORK_MS,
    remainingMsAtPause: null,
    sessionId: generateId(),
    sessionStartedAt: now,
  };
}

function startBreak(now) {
  return {
    phase: "break",
    status: "running",
    phaseStartedAt: now,
    phaseDurationMs: BREAK_MS,
    remainingMsAtPause: null,
    sessionId: null,
    sessionStartedAt: null,
  };
}

export function pause(s, now = Date.now()) {
  if (s.status !== "running") return s;
  return {
    ...s,
    status: "paused",
    remainingMsAtPause: computeRemainingMs(s, now),
    phaseStartedAt: null,
  };
}

export function resume(s, now = Date.now()) {
  if (s.status !== "paused" || s.phase === "idle") return s;
  return {
    ...s,
    status: "running",
    phaseStartedAt: now,
    phaseDurationMs: s.remainingMsAtPause ?? s.phaseDurationMs,
    remainingMsAtPause: null,
  };
}

export function finishPhase(s, now = Date.now()) {
  if (s.phase === "work") {
    return {
      state: startBreak(now),
      completedSession: {
        id: s.sessionId,
        startedAt: s.sessionStartedAt,
        endedAt: now,
        durationMs: now - s.sessionStartedAt,
        rating: null,
        distraction: null,
        ratedAt: null,
      },
    };
  }
  if (s.phase === "break") {
    return { state: idleState(), completedSession: null };
  }
  return { state: s, completedSession: null };
}

// Appends a completed session and keeps only the most recent MAX_SESSIONS.
export function appendSession(sessions, session) {
  return [...(sessions || []), session].slice(-MAX_SESSIONS);
}
