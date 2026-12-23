import crypto from "crypto";
import type { Order, Settings } from "./types";
import { normalizePhone } from "./types";

function sha256(v: string) { return crypto.createHash("sha256").update(v.trim().toLowerCase()).digest("hex"); }

/** Meta Conversions API (server-side). Token ড্যাশবোর্ড সেটিংস বা .env থেকে। */
export async function sendCapiEvent(
  settings: Settings, eventName: string,
  opts: { order?: Order; ip?: string; userAgent?: string; test?: boolean; eventId?: string }
): Promise<{ ok: boolean; message: string }> {
  const pixelId = settings.pixelId || process.env.META_PIXEL_ID || "";
  const token = settings.pixelToken || process.env.META_CONVERSIONS_API_TOKEN || "";
  if (!pixelId || !token)
    return { ok: false, message: "Pixel ID বা Conversions API token বসানো নেই।" };
  const userData: Record<string, unknown> = {};
  if (opts.order?.phone) userData.ph = [sha256("88" + normalizePhone(opts.order.phone))];
  if (opts.order?.name) userData.fn = [sha256(opts.order.name.split(" ")[0])];
  if (opts.ip && opts.ip !== "unknown") userData.client_ip_address = opts.ip;
  if (opts.userAgent) userData.client_user_agent = opts.userAgent;
  const body: Record<string, unknown> = {
    data: [{
      event_name: eventName,
      event_time: Math.floor(Date.now() / 1000),
      event_id: opts.eventId || opts.order?.id || crypto.randomUUID(),
      action_source: "website",
      user_data: userData,
      custom_data: opts.order
        ? { currency: "BDT", value: opts.order.total, content_name: opts.order.productName, order_id: opts.order.id }
        : { currency: "BDT", value: 999 },
    }],
  };
  const testCode = settings.pixelTestEventCode;
  if (opts.test && testCode) body.test_event_code = testCode;
  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    );
    const json: any = await res.json().catch(() => null);
    if (res.ok) return { ok: true, message: `Meta-তে ${eventName} ইভেন্ট পাঠানো হয়েছে।` };
    return { ok: false, message: `Meta API ত্রুটি: ${json?.error?.message || res.status}` };
  } catch {
    return { ok: false, message: "Meta সার্ভারে পৌঁছানো যাচ্ছে না।" };
  }
}

/** EcomDrive webhook/API-তে অর্ডার পাঠানো (URL/key EcomDrive onboarding থেকে)। */
export async function sendToEcomDrive(
  settings: Settings, order: Order
): Promise<{ ok: boolean; message: string }> {
  if (!settings.ecomEnabled) return { ok: false, message: "EcomDrive সংযোগ বন্ধ আছে।" };
  if (!settings.ecomUrl) return { ok: false, message: "EcomDrive Webhook/API URL বসানো নেই।" };
  try {
    const res = await fetch(settings.ecomUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(settings.ecomApiKey ? { Authorization: `Bearer ${settings.ecomApiKey}`, "X-Api-Key": settings.ecomApiKey } : {}),
      },
      body: JSON.stringify({
        order_id: order.id, customer_name: order.name, customer_phone: order.phone,
        customer_address: order.address, product_name: order.productName,
        quantity: order.quantity, unit_price: order.unitPrice,
        delivery_charge: order.deliveryCharge, total: order.total,
        payment_method: "cod", status: order.status, created_at: order.createdAt,
      }),
    });
    if (res.ok) return { ok: true, message: "EcomDrive-এ অর্ডার পাঠানো হয়েছে।" };
    return { ok: false, message: `EcomDrive উত্তর দিয়েছে HTTP ${res.status} — URL/key যাচাই করুন।` };
  } catch {
    return { ok: false, message: "EcomDrive সার্ভারে পৌঁছানো যাচ্ছে না।" };
  }
}
