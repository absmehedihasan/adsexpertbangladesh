import { NextRequest, NextResponse } from "next/server";
import { loadDb } from "@/lib/db";
import { normalizePhone } from "@/lib/types";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const id = (req.nextUrl.searchParams.get("id") || "").trim().toUpperCase();
  const phone = normalizePhone(req.nextUrl.searchParams.get("phone") || "");
  if (!id || !phone)
    return NextResponse.json({ ok: false, message: "Order ID ও মোবাইল নাম্বার দুটোই দিন।" }, { status: 400 });
  const db = await loadDb();
  const order = db.orders.find((o) => o.id.toUpperCase() === id && normalizePhone(o.phone) === phone);
  if (!order)
    return NextResponse.json({ ok: false, message: "এই Order ID ও নাম্বারে কোনো অর্ডার পাওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।" }, { status: 404 });
  return NextResponse.json({ ok: true, order });
}
