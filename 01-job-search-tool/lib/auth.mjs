import crypto from "node:crypto";
import { db } from "./db.mjs";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const COOKIE_NAME = "sid";

const INSERT_SESSION = db.prepare(
  `INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`
);
const GET_SESSION = db.prepare(`
  SELECT s.expires_at, u.id, u.email
  FROM sessions s
  JOIN users u ON u.id = s.user_id
  WHERE s.token = ?
`);
const DELETE_SESSION = db.prepare(`DELETE FROM sessions WHERE token = ?`);

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { hash, salt };
}

export function verifyPassword(password, hash, salt) {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  INSERT_SESSION.run(token, userId, now.toISOString(), expiresAt.toISOString());
  return token;
}

export function destroySession(token) {
  if (token) DELETE_SESSION.run(token);
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      // ignore malformed cookie values instead of failing the whole request
    }
  }
  return cookies;
}

export function getSessionToken(req) {
  return parseCookies(req)[COOKIE_NAME] || null;
}

export function getSessionUser(req) {
  const token = getSessionToken(req);
  if (!token) return null;
  const row = GET_SESSION.get(token);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    DELETE_SESSION.run(token);
    return null;
  }
  return { id: row.id, email: row.email };
}

// Set COOKIE_SECURE=1 when serving over HTTPS (e.g. behind a reverse proxy).
const secureFlag = () => (process.env.COOKIE_SECURE === "1" ? "; Secure" : "");

export function setSessionCookie(res, token) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureFlag()}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag()}`);
}
