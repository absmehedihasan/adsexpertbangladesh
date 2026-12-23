import type { FraudProvider } from "./types";
import { normalizePhone } from "./types";

export interface CourierStat {
  courier: string; total: number | null; success: number | null;
  cancel: number | null; rate: number | null; locked?: boolean; rating?: string;
}
export interface FraudResult {
  ok: boolean; provider: FraudProvider; phone: string;
  couriers: CourierStat[]; total: number; success: number; cancel: number;
  rate: number | null; verdict: string; message?: string;
}
const COURIERS = ["steadfast", "pathao", "redx", "paperfly", "carrybee"];
const LABELS: Record<string, string> = {
  steadfast: "Steadfast", pathao: "Pathao", redx: "RedX",
  paperfly: "Paperfly", carrybee: "CarryBee",
};
function num(v: any): number | null {
  const n = Number(v);
  return v === null || v === undefined || v === "" || Number.isNaN(n) ? null : n;
}
async function fetchJson(url: string, init: RequestInit, timeoutMs = 45000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
    const text = await res.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch { /* non-json */ }
    return { status: res.status, json, text };
  } finally { clearTimeout(t); }
}
export function banglaFraudError(provider: FraudProvider, status: number, body: any): string {
  const msg = String(body?.message || body?.error || "").toLowerCase();
  if (msg.includes("invalid api key") || status === 401)
    return "API key ভুল বা মেয়াদ শেষ। provider-এর ড্যাশবোর্ড থেকে সঠিক key কপি করে আবার বসান।";
  if (msg.includes("verif") && msg.includes("email"))
    return "provider অ্যাকাউন্টে ইমেইল ভেরিফিকেশন বাকি আছে। আগে ইমেইল ভেরিফাই করুন।";
  if (msg.includes("activ") || msg.includes("plan") || msg.includes("subscription") || msg.includes("payment"))
    return "provider অ্যাকাউন্ট অ্যাক্টিভেশন বা সক্রিয় প্ল্যান বাকি আছে। অ্যাক্টিভেশন/প্ল্যান সম্পন্ন না করলে সঠিক key দিলেও API উত্তর দেবে না।";
  if (status === 403)
    return provider === "smartpos"
      ? "API key এই ডোমেইনে অনুমোদিত নয় (Domain Lock) অথবা key বাতিল। SmartPOS ড্যাশবোর্ডে ডোমেইন লক চেক করুন।"
      : "API key গ্রহণ করা হয়নি — key ভুল, ইমেইল ভেরিফাই বাকি, অথবা অ্যাকাউন্ট অ্যাক্টিভেশন/সক্রিয় প্ল্যান বাকি থাকতে পারে। provider অ্যাকাউন্টে ঢুকে যাচাই করুন।";
  if (status === 429) return "আজকের/এই মুহূর্তের চেকের সীমা শেষ (rate limit)। কিছুক্ষণ পরে আবার চেষ্টা করুন বা প্ল্যান আপগ্রেড করুন।";
  if (status >= 500) return "provider-এর সার্ভারে সমস্যা হচ্ছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।";
  return `provider API উত্তর দেয়নি (HTTP ${status})। key ও অ্যাকাউন্টের অবস্থা যাচাই করে আবার চেষ্টা করুন।`;
}
function parseCourier(name: string, raw: any): CourierStat {
  const d = raw?.data && typeof raw.data === "object" ? raw.data : raw || {};
  const total = num(d.total ?? d.total_parcel ?? d.totalParcel ?? d.parcels);
  const success = num(d.success ?? d.delivered ?? d.success_parcel ?? d.delivered_parcel);
  const cancel = num(d.cancel ?? d.cancelled ?? d.canceled ?? d.returned ?? d.cancel_parcel);
  let rate = num(d.deliveredPercentage ?? d.success_rate ?? d.successRate ?? d.rate ?? d.percentage);
  if (rate === null && total && success !== null && total > 0) rate = Math.round((success / total) * 10000) / 100;
  return {
    courier: LABELS[name] || name, total, success, cancel, rate,
    locked: Boolean(raw?.locked || d.locked),
    rating: d.rating || raw?.rating || undefined,
  };
}
function finalize(provider: FraudProvider, phone: string, couriers: CourierStat[]): FraudResult {
  const usable = couriers.filter((c) => !c.locked && c.total !== null);
  const total = usable.reduce((a, c) => a + (c.total || 0), 0);
  const success = usable.reduce((a, c) => a + (c.success || 0), 0);
  const cancel = usable.reduce((a, c) => a + (c.cancel || 0), 0);
  const rate = total > 0 ? Math.round((success / total) * 10000) / 100 : null;
  let verdict = "কোনো কুরিয়ার হিস্ট্রি পাওয়া যায়নি — নতুন কাস্টমার হতে পারেন, কল করে কনফার্ম করুন।";
  if (rate !== null && total > 0) {
    if (rate >= 80) verdict = "ভালো কাস্টমার — ডেলিভারি সফলতার হার বেশি, নিশ্চিন্তে পাঠাতে পারেন।";
    else if (rate >= 50) verdict = "মাঝারি ঝুঁকি — পাঠানোর আগে কল করে কনফার্ম করুন।";
    else verdict = "উচ্চ ঝুঁকি — অগ্রিম ডেলিভারি চার্জ নিয়ে তারপর পাঠানো ভালো।";
  }
  const locked = couriers.filter((c) => c.locked).map((c) => c.courier);
  return {
    ok: true, provider, phone, couriers, total, success, cancel, rate, verdict,
    message: locked.length
      ? `${locked.join(", ")} এই প্ল্যানে লক করা আছে (পেইড প্ল্যান লাগবে), তাই ওই হিস্ট্রি দেখানো যাচ্ছে না।`
      : undefined,
  };
}
function fail(provider: FraudProvider, phone: string, message: string): FraudResult {
  return { ok: false, provider, phone, couriers: [], total: 0, success: 0, cancel: 0, rate: null, verdict: "", message };
}

export async function verifyFraudKey(provider: FraudProvider, key: string): Promise<{ ok: boolean; message: string }> {
  if (!key.trim()) return { ok: false, message: "API key ফাঁকা — provider অনুযায়ী নিজের key বসান।" };
  try {
    if (provider === "smartpos") {
      const r = await fetchJson("https://fraudchecker.smartposbd.com/api/v1/quota", {
        headers: { "X-API-KEY": key.trim(), Accept: "application/json" },
      }, 20000);
      if (r.status >= 200 && r.status < 300)
        return { ok: true, message: "SmartPOS সংযোগ ঠিক আছে, API key গৃহীত হয়েছে।" };
      return { ok: false, message: banglaFraudError(provider, r.status, r.json) };
    }
    if (provider === "fraudbd") {
      const r = await fetchJson("https://fraudbd.com/api/check-api-connection", {
        method: "POST",
        headers: { api_key: key.trim(), "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({}),
      }, 20000);
      if (r.status >= 200 && r.status < 300 && r.json?.status !== false)
        return { ok: true, message: "Fraud BD সংযোগ ঠিক আছে, API key গৃহীত হয়েছে।" };
      return { ok: false, message: banglaFraudError(provider, r.status, r.json) };
    }
    // FraudDetect-এর আলাদা connection endpoint নেই; ভুল key দিলে check-এ 401 আসে।
    // এখানে শুধু ফরম্যাট যাচাই করে সেভ করা হয়, আসল যাচাই প্রথম চেকেই হবে।
    if (key.trim().length < 10)
      return { ok: false, message: "FraudDetect API key খুব ছোট মনে হচ্ছে — ড্যাশবোর্ড থেকে পুরো key কপি করুন।" };
    return { ok: true, message: "FraudDetect key সেভ হয়েছে। প্রথম ফ্রড চেকেই সংযোগ যাচাই হয়ে যাবে।" };
  } catch {
    return { ok: false, message: "provider সার্ভারে পৌঁছানো যাচ্ছে না (নেটওয়ার্ক/টাইমআউট)। কিছুক্ষণ পরে আবার সেভ করে দেখুন।" };
  }
}

export async function checkFraud(provider: FraudProvider, key: string, rawPhone: string): Promise<FraudResult> {
  const phone = normalizePhone(rawPhone);
  if (!key.trim())
    return fail(provider, phone, "এই provider-এর API key বসানো নেই। ফ্রড ও IP ব্লক ট্যাবে গিয়ে provider সিলেক্ট করে নিজের key বসিয়ে সেভ করুন।");
  try {
    if (provider === "smartpos") {
      const r = await fetchJson("https://fraudchecker.smartposbd.com/api/v1/fraud-check", {
        method: "POST",
        headers: { "X-API-KEY": key.trim(), "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ phone }),
      });
      if (r.status < 200 || r.status >= 300) return fail(provider, phone, banglaFraudError(provider, r.status, r.json));
      const root = r.json?.response || r.json?.data || r.json || {};
      return finalize(provider, phone, COURIERS.map((c) => parseCourier(c, root[c])));
    }
    if (provider === "fraudbd") {
      const r = await fetchJson("https://fraudbd.com/api/check-courier-info", {
        method: "POST",
        headers: { api_key: key.trim(), "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ phone_number: phone }),
      });
      if (r.status < 200 || r.status >= 300 || r.json?.status === false)
        return fail(provider, phone, banglaFraudError(provider, r.status, r.json));
      const root = r.json?.data || r.json?.couriers || r.json || {};
      const couriers = COURIERS.map((c) => parseCourier(c, root[c] || root[c + "_courier"]));
      return finalize(provider, phone, couriers);
    }
    const r = await fetchJson("https://connect.chowdhury.bd/api/v1/check", {
      method: "POST",
      headers: { "X-Api-Key": key.trim(), "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ phone }),
    });
    if (r.status < 200 || r.status >= 300) return fail(provider, phone, banglaFraudError(provider, r.status, r.json));
    const root = r.json?.data || r.json || {};
    return finalize(provider, phone, COURIERS.map((c) => parseCourier(c, root[c])));
  } catch {
    return fail(provider, phone, "courier API উত্তর দেয়নি (টাইমআউট/নেটওয়ার্ক)। কিছুক্ষণ পরে আবার চেষ্টা করুন।");
  }
}
