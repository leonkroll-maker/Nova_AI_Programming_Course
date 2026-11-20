import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WORK_MS, BREAK_MS, idleState, startWork, pause, resume,
  finishPhase, computeRemainingMs, appendSession,
} from "../js/pomodoro-engine.js";

test("idle has zero remaining time", () => {
  assert.equal(computeRemainingMs(idleState(), 1000), 0);
});

test("startWork runs for 25 minutes", () => {
  const s = startWork(1000);
  assert.equal(s.phase, "work");
  assert.equal(computeRemainingMs(s, 1000), WORK_MS);
  assert.equal(computeRemainingMs(s, 1000 + 60000), WORK_MS - 60000);
  assert.equal(computeRemainingMs(s, 1000 + WORK_MS + 5), 0);
});

test("pause and resume keep the remaining time", () => {
  const s = startWork(0);
  const p = pause(s, 10 * 60000);
  assert.equal(p.status, "paused");
  assert.equal(computeRemainingMs(p, 99 * 60000), WORK_MS - 10 * 60000);
  const r = resume(p, 50 * 60000);
  assert.equal(r.status, "running");
  assert.equal(computeRemainingMs(r, 50 * 60000), WORK_MS - 10 * 60000);
});

test("pause/resume are no-ops in the wrong status", () => {
  const s = startWork(0);
  assert.equal(resume(s, 1), s);
  assert.equal(pause(idleState(), 1).phase, "idle");
  assert.equal(resume(idleState(), 1).phase, "idle");
});

test("finishing work yields a session and a break", () => {
  const s = startWork(0);
  const { state, completedSession } = finishPhase(s, WORK_MS);
  assert.equal(state.phase, "break");
  assert.equal(computeRemainingMs(state, WORK_MS), BREAK_MS);
  assert.equal(completedSession.id, s.sessionId);
  assert.equal(completedSession.durationMs, WORK_MS);
  assert.equal(completedSession.rating, null);
});

test("finishing break returns to idle without a session", () => {
  const { state } = finishPhase(startWork(0), WORK_MS);
  const res = finishPhase(state, WORK_MS + BREAK_MS);
  assert.equal(res.state.phase, "idle");
  assert.equal(res.completedSession, null);
});

test("finishing idle changes nothing", () => {
  const idle = idleState();
  const res = finishPhase(idle, 5);
  assert.equal(res.state, idle);
  assert.equal(res.completedSession, null);
});

test("appendSession caps the list at 500", () => {
  let list = [];
  for (let i = 0; i < 510; i++) list = appendSession(list, { id: i });
  assert.equal(list.length, 500);
  assert.equal(list[0].id, 10);
  assert.equal(list.at(-1).id, 509);
});
