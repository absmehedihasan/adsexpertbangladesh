import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { loadDb, mutate } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import { checkFraud, verifyFraudKey } from "@/lib/fraud";
import { sendCapiEvent, sendToEcomDrive } from "@/lib/integrations";
import { isBdPhone, normalizePhone, type FraudProvider, type OrderStatus } from "@/lib/types";
export const dynamic = "force-dynamic";

const ADMIN_ONLY = new Set(["saveSettings", "createUser", "updateUser", "deleteUser", "testPixel"]);
function bad(message: string, status = 400) {
  return NextResponse.json({ ok: false, message }, { status });
}

export async function POST(req: NextRequest) {
  const session = getSession(req);
  if (!session) return bad("লগইন করুন।", 401);
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");
  if (ADMIN_ONLY.has(action) && session.role !== "admin")
    return bad("এই কাজ শুধু অ্যাডমিন করতে পারবেন।", 403);

  try {
    switch (action) {
      case "updateOrderStatus": {
        const status = body.status as OrderStatus;
        await mutate((db) => {
          const o = db.orders.find((x) => x.id === body.id);
          if (o) { o.status = status; o.updatedAt = new Date().toISOString(); }
        });
        return NextResponse.json({ ok: true, message: "অর্ডারের অবস্থা আপডেট হয়েছে।" });
      }
      case "deleteOrder":
        await mutate((db) => { db.orders = db.orders.filter((x) => x.id !== body.id); });
        return NextResponse.json({ ok: true, message: "অর্ডার মুছে ফেলা হয়েছে।" });
      case "convertIncomplete": {
        let created: any = null;
        await mutate((db) => {
          const inc = db.incompleteOrders.find((x) => x.id === body.id);
          if (!inc) return;
          const product = db.products.find((p) => p.active) || db.products[0];
          created = {
            id: "DT" + Date.now().toString(36).toUpperCase() + crypto.randomBytes(2).toString("hex").toUpperCase(),
            productId: product.id, productName: product.name,
            name: inc.name || "নাম দেওয়া হয়নি", phone: normalizePhone(inc.phone),
            address: inc.address || "ঠিকানা দেওয়া হয়নি", quantity: inc.quantity || 1,
            unitPrice: product.price, deliveryCharge: db.settings.deliveryCharge, discount: 0,
            total: product.price * (inc.quantity || 1) + db.settings.deliveryCharge,
            status: "confirmed", ip: inc.ip,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
            ecomStatus: db.settings.ecomEnabled ? "pending" : "off",
          };
          db.orders.unshift(created);
          db.incompleteOrders = db.incompleteOrders.filter((x) => x.id !== body.id);
        });
        if (!created) return bad("ইনকমপ্লিট অর্ডার পাওয়া যায়নি।", 404);
        return NextResponse.json({ ok: true, message: `কনফার্ম অর্ডারে নেওয়া হয়েছে। Order ID: ${created.id}` });
      }
      case "deleteIncomplete":
        await mutate((db) => { db.incompleteOrders = db.incompleteOrders.filter((x) => x.id !== body.id); });
        return NextResponse.json({ ok: true, message: "ইনকমপ্লিট অর্ডার মুছে ফেলা হয়েছে।" });
      case "saveProduct": {
        const p = body.product || {};
        if (!String(p.name || "").trim() || !(Number(p.price) > 0))
          return bad("প্রোডাক্টের নাম ও সঠিক দাম দিন।");
        await mutate((db) => {
          const product = {
            id: p.id || crypto.randomUUID(), name: String(p.name).trim(),
            price: Number(p.price), oldPrice: Number(p.oldPrice) || undefined,
            stock: Math.max(0, Number(p.stock) || 0),
            description: String(p.description || ""), image: String(p.image || ""),
            gallery: Array.isArray(p.gallery) ? p.gallery.filter(Boolean) : [],
            active: Boolean(p.active),
          };
          const i = db.products.findIndex((x) => x.id === product.id);
          if (i >= 0) db.products[i] = product; else db.products.push(product);
          if (product.active) db.products.forEach((x) => { if (x.id !== product.id) x.active = false; });
          if (!db.products.some((x) => x.active)) db.products[0].active = true;
        });
        return NextResponse.json({ ok: true, message: "প্রোডাক্ট সেভ হয়েছে, ল্যান্ডিং পেজে দেখা যাবে।" });
      }
      case "deleteProduct":
        await mutate((db) => {
          if (db.products.length > 1) db.products = db.products.filter((x) => x.id !== body.id);
          if (!db.products.some((x) => x.active) && db.products[0]) db.products[0].active = true;
        });
        return NextResponse.json({ ok: true, message: "প্রোডাক্ট মুছে ফেলা হয়েছে।" });
      case "saveSettings": {
        const s = body.settings || {};
        let verifyMsg = "";
        await mutate((db) => {
          const cur = db.settings;
          const next = { ...cur, ...s };
          // ফাঁকা secret মানে আগেরটাই থাকবে (ড্যাশবোর্ডে secret দেখানো হয় না)
          if (!s.pixelToken) next.pixelToken = cur.pixelToken;
          if (!s.ecomApiKey) next.ecomApiKey = cur.ecomApiKey;
          next.fraudKeys = { ...cur.fraudKeys };
          for (const k of ["smartpos", "fraudbd", "frauddetect"] as FraudProvider[]) {
            if (s.fraudKeys?.[k]) next.fraudKeys[k] = String(s.fraudKeys[k]).trim();
          }
          next.deliveryCharge = Math.max(0, Number(s.deliveryCharge) || 0);
          db.settings = next;
        });
        // provider/key বদলালে সঙ্গে সঙ্গে সংযোগ যাচাই
        const db = await loadDb();
        const provider = db.settings.fraudProvider;
        const key = db.settings.fraudKeys[provider];
        if (key) {
          const v = await verifyFraudKey(provider, key);
          verifyMsg = v.message;
        }
        return NextResponse.json({
          ok: true,
          message: "সেটিংস সেভ হয়েছে।" + (verifyMsg ? " ফ্রড চেকার: " + verifyMsg : ""),
        });
      }
      case "fraudCheck": {
        const phone = normalizePhone(String(body.phone || ""));
        if (!isBdPhone(phone)) return bad("সঠিক মোবাইল নাম্বার নেই, ফ্রড চেক করা যাবে না।");
        const db = await loadDb();
        const provider = db.settings.fraudProvider;
        const result = await checkFraud(provider, db.settings.fraudKeys[provider], phone);
        return NextResponse.json({ ok: result.ok, result, message: result.message || result.verdict });
      }
      case "fraudVerify": {
        const db = await loadDb();
        const provider = (body.provider || db.settings.fraudProvider) as FraudProvider;
        const key = String(body.key || "").trim() || db.settings.fraudKeys[provider];
        const v = await verifyFraudKey(provider, key);
        return NextResponse.json({ ok: v.ok, message: v.message });
      }
      case "blockIp":
        await mutate((db) => {
          const ip = String(body.ip || "").trim();
          if (ip && ip !== "unknown" && !db.blocklist.includes(ip)) db.blocklist.push(ip);
        });
        return NextResponse.json({ ok: true, message: "IP ব্লক করা হয়েছে।" });
      case "unblockIp":
        await mutate((db) => { db.blocklist = db.blocklist.filter((x) => x !== body.ip); });
        return NextResponse.json({ ok: true, message: "IP ব্লক তুলে দেওয়া হয়েছে।" });
      case "createUser": {
        const username = String(body.username || "").trim();
        const password = String(body.password || "");
        if (username.length < 3) return bad("ইউজারনেম কমপক্ষে ৩ অক্ষরের হতে হবে।");
        if (password.length < 6) return bad("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
        let exists = false;
        await mutate((db) => {
          if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) { exists = true; return; }
          db.users.push({
            id: crypto.randomUUID(), username,
            role: body.role === "admin" ? "admin" : "staff",
            passwordHash: hashPassword(password), active: true,
            createdAt: new Date().toISOString(),
          });
        });
        if (exists) return bad("এই ইউজারনেম আগেই আছে।");
        return NextResponse.json({ ok: true, message: `ইউজার “${username}” তৈরি হয়েছে। সে একই লগইন পেজ থেকে ঢুকতে পারবে।` });
      }
      case "updateUser": {
        await mutate((db) => {
          const u = db.users.find((x) => x.id === body.id);
          if (!u) return;
          if (typeof body.active === "boolean") u.active = body.active;
          if (body.role === "admin" || body.role === "staff") u.role = body.role;
          if (body.password && String(body.password).length >= 6)
            u.passwordHash = hashPassword(String(body.password));
        });
        return NextResponse.json({ ok: true, message: "ইউজার আপডেট হয়েছে।" });
      }
      case "deleteUser":
        await mutate((db) => { db.users = db.users.filter((x) => x.id !== body.id); });
        return NextResponse.json({ ok: true, message: "ইউজার মুছে ফেলা হয়েছে।" });
      case "leadStatus":
        await mutate((db) => {
          const l = db.leads.find((x) => x.id === body.id);
          if (l) l.status = body.status === "contacted" ? "contacted" : "new";
        });
        return NextResponse.json({ ok: true, message: "লিড আপডেট হয়েছে।" });
      case "deleteLead":
        await mutate((db) => { db.leads = db.leads.filter((x) => x.id !== body.id); });
        return NextResponse.json({ ok: true, message: "লিড মুছে ফেলা হয়েছে।" });
      case "testPixel": {
        const db = await loadDb();
        const r = await sendCapiEvent(db.settings, "PageView", { test: true });
        return NextResponse.json({ ok: r.ok, message: r.message });
      }
      case "resendEcom": {
        const db = await loadDb();
        const order = db.orders.find((x) => x.id === body.id);
        if (!order) return bad("অর্ডার পাওয়া যায়নি।", 404);
        const r = await sendToEcomDrive(db.settings, order);
        await mutate((state) => {
          const o = state.orders.find((x) => x.id === body.id);
          if (o) { o.ecomStatus = r.ok ? "sent" : "failed"; o.ecomError = r.ok ? "" : r.message; }
        });
        return NextResponse.json({ ok: r.ok, message: r.message });
      }
      default:
        return bad("অজানা অ্যাকশন।");
    }
  } catch (e) {
    console.error("admin action error", e);
    return bad("সার্ভারে সমস্যা হয়েছে। ডেটাবেস সংযোগ (.env) যাচাই করে আবার চেষ্টা করুন।", 500);
  }
}
