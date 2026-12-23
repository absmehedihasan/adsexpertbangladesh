import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { mutate } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { isBdPhone, normalizePhone, type Order } from "@/lib/types";
import { sendCapiEvent, sendToEcomDrive } from "@/lib/integrations";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const phone = normalizePhone(String(body.phone || ""));
  const address = String(body.address || "").trim();
  const quantity = Math.min(20, Math.max(1, Number(body.quantity) || 1));
  if (name.length < 2) return NextResponse.json({ ok: false, message: "আপনার নাম লিখুন।" }, { status: 400 });
  if (!isBdPhone(phone)) return NextResponse.json({ ok: false, message: "সঠিক ১১ ডিজিটের মোবাইল নাম্বার দিন (01 দিয়ে শুরু)।" }, { status: 400 });
  if (address.length < 8) return NextResponse.json({ ok: false, message: "সম্পূর্ণ ঠিকানা লিখুন।" }, { status: 400 });
  const ip = clientIp(req);
  let order: Order | null = null;
  let settingsRef: any = null;
  const blocked = await mutate(async (db) => {
    settingsRef = db.settings;
    if (db.blocklist.includes(ip)) return true;
    const product = db.products.find((p) => p.active) || db.products[0];
    const id = "DT" + Date.now().toString(36).toUpperCase() + crypto.randomBytes(2).toString("hex").toUpperCase();
    order = {
      id, productId: product.id, productName: product.name, name, phone, address,
      quantity, unitPrice: product.price, deliveryCharge: db.settings.deliveryCharge,
      discount: 0, total: product.price * quantity + db.settings.deliveryCharge,
      status: "new", ip, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      ecomStatus: db.settings.ecomEnabled ? "pending" : "off",
    };
    db.orders.unshift(order);
    if (body.sessionId) db.incompleteOrders = db.incompleteOrders.filter((i) => i.sessionId !== body.sessionId);
    return false;
  });
  if (blocked || !order)
    return NextResponse.json({ ok: false, message: "দুঃখিত, এই সংযোগ থেকে অর্ডার নেওয়া যাচ্ছে না। কল করুন: " + (settingsRef?.phone || "") }, { status: 403 });
  const o: Order = order;
  // CAPI + EcomDrive (ব্যর্থ হলেও অর্ডার সফল থাকবে, অবস্থা অর্ডারে লেখা হবে)
  if (settingsRef.events?.purchase) {
    sendCapiEvent(settingsRef, "Purchase", { order: o, ip, userAgent: req.headers.get("user-agent") || "" }).catch(() => {});
  }
  if (settingsRef.ecomEnabled) {
    const r = await sendToEcomDrive(settingsRef, o);
    await mutate((db) => {
      const found = db.orders.find((x) => x.id === o.id);
      if (found) { found.ecomStatus = r.ok ? "sent" : "failed"; found.ecomError = r.ok ? "" : r.message; }
    });
  }
  return NextResponse.json({ ok: true, order: o });
}
