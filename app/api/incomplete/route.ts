import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { mutate } from "@/lib/db";
import { clientIp } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const sessionId = String(body.sessionId || "").slice(0, 80);
  if (!sessionId) return NextResponse.json({ ok: false }, { status: 400 });
  const name = String(body.name || "").trim().slice(0, 120);
  const phone = String(body.phone || "").trim().slice(0, 20);
  const address = String(body.address || "").trim().slice(0, 500);
  if (!name && !phone && !address) return NextResponse.json({ ok: true });
  const ip = clientIp(req);
  await mutate((db) => {
    if (db.blocklist.includes(ip)) return;
    const now = new Date().toISOString();
    const existing = db.incompleteOrders.find((i) => i.sessionId === sessionId);
    if (existing) {
      existing.name = name; existing.phone = phone; existing.address = address;
      existing.quantity = Math.max(1, Number(body.quantity) || 1);
      existing.ip = ip; existing.updatedAt = now;
    } else {
      db.incompleteOrders.unshift({
        id: crypto.randomUUID(), sessionId, name, phone, address,
        quantity: Math.max(1, Number(body.quantity) || 1), ip,
        createdAt: now, updatedAt: now,
      });
    }
    db.incompleteOrders = db.incompleteOrders.slice(0, 500);
  });
  return NextResponse.json({ ok: true });
}
