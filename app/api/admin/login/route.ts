import { NextRequest, NextResponse } from "next/server";
import { loadDb } from "@/lib/db";
import { authConfigured, checkAdminEnv, createSessionToken, verifyPassword, SESSION_COOKIE } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  if (!authConfigured())
    return NextResponse.json({ ok: false, message: "সার্ভারে ADMIN_PASSWORD ও ADMIN_SESSION_SECRET সেট করা নেই। .env ফাইলে বসিয়ে সার্ভার রিস্টার্ট করুন।" }, { status: 500 });
  const body = await req.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  const password = String(body.password || "");
  let role: "admin" | "staff" | null = null;
  if (checkAdminEnv(username, password)) role = "admin";
  else {
    const db = await loadDb();
    const user = db.users.find((u) => u.username.toLowerCase() === username.toLowerCase() && u.active);
    if (user && verifyPassword(password, user.passwordHash)) role = user.role;
  }
  if (!role)
    return NextResponse.json({ ok: false, message: "ইউজারনেম বা পাসওয়ার্ড ভুল।" }, { status: 401 });
  const res = NextResponse.json({ ok: true, username, role });
  res.cookies.set(SESSION_COOKIE, createSessionToken(username, role), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
    secure: req.headers.get("x-forwarded-proto") === "https" || req.nextUrl.protocol === "https:",
  });
  return res;
}
