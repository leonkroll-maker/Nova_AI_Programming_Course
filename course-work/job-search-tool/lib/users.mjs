import crypto from "node:crypto";
import { db } from "./db.mjs";
import { hashPassword } from "./auth.mjs";

const INSERT_USER = db.prepare(
  `INSERT INTO users (id, email, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?)`
);
const FIND_BY_EMAIL = db.prepare(`SELECT * FROM users WHERE email = ? COLLATE NOCASE`);

export function createUser(email, password) {
  if (FIND_BY_EMAIL.get(email)) {
    throw new Error("Email already registered");
  }
  const { hash, salt } = hashPassword(password);
  const user = {
    id: crypto.randomUUID(),
    email,
    password_hash: hash,
    password_salt: salt,
    created_at: new Date().toISOString(),
  };
  INSERT_USER.run(user.id, user.email, user.password_hash, user.password_salt, user.created_at);
  return user;
}

export function findUserByEmail(email) {
  return FIND_BY_EMAIL.get(email) || null;
}

export function toPublicUser(user) {
  return { id: user.id, email: user.email };
}
