import type { Product, Settings } from "./types";
import { formatTaka, isBdPhone, normalizePhone } from "./types";

/**
 * AI Chatbot:
 * - .env-এ AI_API_KEY থাকলে OpenAI-compatible API দিয়ে উত্তর (AI_API_URL, AI_MODEL বদলানো যায়)।
 * - key না থাকলে বিল্ট-ইন বাংলা নিয়ম-ভিত্তিক উত্তর — সাইট কখনো ভাঙবে না।
 * - ক্লায়েন্ট মোবাইল নাম্বার দিলে সেটি lead হিসেবে সংরক্ষণের জন্য ফেরত দেওয়া হয়।
 */
export interface ChatReply { reply: string; leadPhone: string | null }

export function extractPhone(text: string): string | null {
  const bn = "০১২৩৪৫৬৭৮৯";
  const converted = text.replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
  const m = converted.match(/(?:\+?880|0)1[3-9]\d{8}/);
  if (!m) return null;
  const p = normalizePhone(m[0]);
  return isBdPhone(p) ? p : null;
}

function ruleReply(message: string, settings: Settings, product: Product): string {
  const q = message.toLowerCase();
  const phone = settings.phone;
  const askNumber = " বিস্তারিত জানতে চাইলে আপনার মোবাইল নাম্বারটি দিন, আমাদের টিম কল করে জানিয়ে দেবে।";
  const has = (...words: string[]) => words.some((w) => q.includes(w));

  if (has("ইনসুলিন", "ওষুধ বন্ধ", "গর্ভবতী", "স্তন্যদান", "পার্শ্বপ্রতিক্রিয়া", "side effect"))
    return `চলমান ওষুধ বা ইনসুলিন নিজে থেকে বন্ধ করবেন না। ${product.name} ওষুধের বিকল্প নয়। গর্ভাবস্থা, স্তন্যদান বা অন্য ওষুধ চলমান থাকলে সেবনের আগে চিকিৎসকের পরামর্শ নিন। নির্দিষ্ট চিকিৎসা-পরামর্শ আমি দিতে পারি না — আমাদের টিমের সঙ্গে কথা বলুন: ${phone}।`;

  if (has("দাম", "price", "কত টাকা", "মূল্য"))
    return `${product.name}-এর দাম ${formatTaka(product.price)}। সারাদেশে ডেলিভারি সম্পূর্ণ ফ্রি, আর ক্যাশ অন ডেলিভারি — প্রোডাক্ট হাতে পেয়ে টাকা পরিশোধ করবেন, অগ্রিম লাগবে না। অর্ডার করতে এই পেজের ফর্মটি পূরণ করুন।${askNumber}`;
  if (has("ডেলিভারি", "delivery", "পৌঁছ", "কুরিয়ার", "চার্জ"))
    return `সারাদেশে ডেলিভারি সম্পূর্ণ ফ্রি। ক্যাশ অন ডেলিভারিতে প্রোডাক্ট হাতে পেয়ে চেক করে তারপর টাকা দেবেন। সাধারণত ২–৪ কর্মদিবসে পৌঁছে যায়।${askNumber}`;
  if (has("ক্যাশ", "cod", "অগ্রিম", "বিকাশ", "পেমেন্ট", "payment"))
    return `আমাদের এখানে ক্যাশ অন ডেলিভারি — কোনো অগ্রিম টাকা লাগবে না। প্রোডাক্ট হাতে পেয়ে তারপর ${formatTaka(product.price)} পরিশোধ করবেন।`;
  if (has("খাব", "সেবন", "ব্যবহার", "নিয়ম", "কয়টা", "কখন", "খালি পেট"))
    return `প্রতিদিন সকালে খালি পেটে একটি করে ট্যাবলেট সেবন করবেন। নিয়মিত সেবনে ভালো ফল পাওয়া যায়। আপনার বিশেষ কোনো শারীরিক অবস্থা থাকলে চিকিৎসকের পরামর্শ নেওয়া ভালো।`;
  if (has("অর্ডার", "order", "কিন", "নিতে চাই", "কিভাবে পাব"))
    return `অর্ডার করা খুব সহজ — এই পেজের অর্ডার ফর্মে আপনার নাম, মোবাইল নাম্বার ও ঠিকানা দিয়ে “অর্ডার করুন” বাটনে ক্লিক করুন। আমরাই কল করে কনফার্ম করব। চাইলে সরাসরি কল করুন: ${phone}। অথবা এখানেই আপনার মোবাইল নাম্বারটি দিন, আমরাই কল করব।`;
  if (has("ট্র্যাক", "track", "অর্ডার কোথায়", "পৌঁছেছে"))
    return `অর্ডার ট্র্যাক করতে পেজের উপরে “অর্ডার ট্র্যাক করুন” বাটনে ক্লিক করে আপনার Order ID ও মোবাইল নাম্বার দিন। Order ID অর্ডারের পর কনফার্মেশন পেজে পাবেন। সমস্যা হলে কল করুন: ${phone}।`;
  if (has("কাজ করে", "উপকার", "ভালো হবে", "সারবে", "কমবে", "ডায়াবেটিস", "শর্করা", "সুগার"))
    return `${product.name} প্রাকৃতিক উপাদানে তৈরি, যা রক্তে শর্করার মাত্রা নিয়ন্ত্রণে রাখতে সাহায্য করে। তবে এটি ওষুধের বিকল্প নয় — আপনার চলমান চিকিৎসা বা ইনসুলিন বন্ধ করবেন না, প্রয়োজনে চিকিৎসকের পরামর্শ নিন। বিস্তারিত জানতে কল করুন: ${phone}।${askNumber}`;
  if (has("পার্শ্বপ্রতিক্রিয়া", "side effect", "ক্ষতি", "নিরাপদ", "গর্ভবতী", "বাচ্চা"))
    return `প্রাকৃতিক উপাদানে তৈরি হলেও গর্ভাবস্থা, স্তন্যদান বা অন্য ওষুধ চলমান থাকলে সেবনের আগে চিকিৎসকের পরামর্শ নিন। নির্দিষ্ট চিকিৎসা-পরামর্শ আমি দিতে পারি না — আমাদের টিমের সঙ্গে কথা বলুন: ${phone}।`;
  if (has("কল", "নাম্বার", "যোগাযোগ", "whatsapp", "হোয়াটসঅ্যাপ", "ফোন"))
    return `আমাদের কল/WhatsApp নাম্বার: ${phone}। অথবা আপনার মোবাইল নাম্বারটি এখানে দিন, আমরাই কল করে বিস্তারিত জানিয়ে দেব।`;
  if (has("অফার", "ছাড়", "discount"))
    return `বর্তমানে ${product.name} পাচ্ছেন ${formatTaka(product.price)}-এ, সঙ্গে সারাদেশে ফ্রি ডেলিভারি।${askNumber}`;
  if (has("ধন্যবাদ", "thanks", "ঠিক আছে"))
    return `আপনাকেও ধন্যবাদ! আর কিছু জানতে চাইলে জিজ্ঞেস করুন। অর্ডার করতে চাইলে আপনার মোবাইল নাম্বারটি দিন, আমরাই কল করব।`;
  if (has("হ্যালো", "আসসালামু", "hello", "hi", "সালাম"))
    return `ওয়ালাইকুম আসসালাম! ${product.name} সম্পর্কে দাম, ডেলিভারি, সেবনবিধি বা অর্ডার — যেকোনো প্রশ্ন করুন। চাইলে আপনার মোবাইল নাম্বারটি দিন, আমাদের টিম কল করে বিস্তারিত জানিয়ে দেবে।`;
  return `আপনার প্রশ্নের জন্য ধন্যবাদ। ${product.name}-এর দাম ${formatTaka(product.price)}, সারাদেশে ফ্রি ডেলিভারি ও ক্যাশ অন ডেলিভারি। এই বিষয়ে সঠিক তথ্যের জন্য আমাদের টিমের সঙ্গে কথা বলুন: ${phone} (কল/WhatsApp)। অথবা আপনার মোবাইল নাম্বারটি এখানে দিন, আমরাই কল করে উত্তর দেব।`;
}

async function aiReply(message: string, settings: Settings, product: Product): Promise<string | null> {
  const key = process.env.AI_API_KEY;
  if (!key) return null;
  const url = process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions";
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const system = [
    `তুমি ${settings.brandName} ওয়েবসাইটের বাংলা সহকারী। শুধু বাংলায়, সংক্ষেপে ও ভদ্রভাবে উত্তর দাও।`,
    `প্রোডাক্ট: ${product.name}, দাম ${product.price} টাকা, সারাদেশে ফ্রি ডেলিভারি, ক্যাশ অন ডেলিভারি (অগ্রিম লাগে না)।`,
    `সেবনবিধি: প্রতিদিন সকালে খালি পেটে একটি ট্যাবলেট। কল/WhatsApp: ${settings.phone}।`,
    `ওয়েবসাইট/প্রোডাক্ট সম্পর্কে যেকোনো প্রশ্নের উত্তর দাও। অজানা তথ্য বানাবে না।`,
    `নির্দিষ্ট চিকিৎসা-পরামর্শ দেবে না; ওষুধ/ইনসুলিন বন্ধ করতে বলবে না; প্রয়োজনে চিকিৎসক ও ${settings.phone} নম্বরে যোগাযোগ করতে বলবে।`,
    `সুযোগমতো ক্লায়েন্টের মোবাইল নাম্বার চাইবে যাতে টিম কল করতে পারে, কিন্তু নাম্বার ছাড়াও প্রশ্নের উত্তর দেবে।`,
  ].join("\n");
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(url, {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model, temperature: 0.4, max_tokens: 400,
        messages: [{ role: "system", content: system }, { role: "user", content: message }],
      }),
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const json: any = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    return typeof text === "string" && text.trim() ? text.trim() : null;
  } catch { return null; }
}

export async function chatAnswer(
  message: string, settings: Settings, product: Product
): Promise<ChatReply> {
  const leadPhone = extractPhone(message);
  if (leadPhone && message.replace(/\D/g, "").length <= 15) {
    return {
      leadPhone,
      reply: `ধন্যবাদ! আপনার নাম্বার ${leadPhone} পেয়েছি। আমাদের টিম শীঘ্রই কল করে ${product.name} সম্পর্কে বিস্তারিত জানিয়ে অর্ডার কনফার্ম করবে। এর মধ্যে আর কোনো প্রশ্ন থাকলে জিজ্ঞেস করুন।`,
    };
  }
  const ai = await aiReply(message, settings, product);
  let reply = ai || ruleReply(message, settings, product);
  if (leadPhone) reply += `\n\nআপনার নাম্বার ${leadPhone} সংরক্ষণ করেছি — আমাদের টিম কল করে বিস্তারিত জানিয়ে দেবে।`;
  return { reply, leadPhone };
}
