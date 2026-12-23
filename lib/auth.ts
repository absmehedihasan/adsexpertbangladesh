import crypto from "crypto";
import type { NextRequest } from "next/server";
import type { Role } from "./types";

export interface Session { username: string; role: Role; exp: number }
export const SESSION_COOKIE = "diatrust_session";
function secret(): string { return process.env.ADMIN_SESSION_SECRET || ""; }
export function authConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && secret().length >= 16);
}
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  return `scrypt:${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [, salt, hash] = stored.split(":");
    return crypto.timingSafeEqual(crypto.scryptSync(password, salt, 64), Buffer.from(hash, "hex"));
  } catch { return false; }
}
function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}
export function createSessionToken(username: string, role: Role): string {
  const payload = Buffer.from(JSON.stringify({
    username, role, exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
export function parseSessionToken(token: string | undefined): Session | null {
  if (!token || !secret()) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    return s.username && s.exp > Date.now() ? s : null;
  } catch { return null; }
}
export function getSession(req: NextRequest): Session | null {
  return parseSessionToken(req.cookies.get(SESSION_COOKIE)?.value);
}
export function checkAdminEnv(username: string, password: string): boolean {
  const u = process.env.ADMIN_USERNAME || "admin";
  const p = process.env.ADMIN_PASSWORD || "";
  if (!p) return false;
  const eq = (a: string, b: string) =>
    a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  return eq(username, u) && eq(password, p);
}
export function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}
