import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { loadDb, mutate } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { chatAnswer } from "@/lib/chatbot";
export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const message = String(body.message || "").trim().slice(0, 1000);
  if (!message) return NextResponse.json({ ok: false, message: "প্রশ্ন লিখুন।" }, { status: 400 });
  const db = await loadDb();
  if (!db.settings.chatbotEnabled)
    return NextResponse.json({ ok: true, reply: `চ্যাটবট এখন বন্ধ আছে। কল/WhatsApp করুন: ${db.settings.phone}` });
  const product = db.products.find((p) => p.active) || db.products[0];
  const { reply, leadPhone } = await chatAnswer(message, db.settings, product);
  if (leadPhone) {
    const ip = clientIp(req);
    await mutate((state) => {
      const existing = state.leads.find((l) => l.phone === leadPhone && l.status === "new");
      if (existing) { existing.message = message; existing.createdAt = new Date().toISOString(); }
      else state.leads.unshift({
        id: crypto.randomUUID(), phone: leadPhone, name: "", message,
        source: "chatbot", status: "new", ip, createdAt: new Date().toISOString(),
      });
      state.leads = state.leads.slice(0, 1000);
    });
  }
  return NextResponse.json({ ok: true, reply, leadSaved: Boolean(leadPhone) });
}
