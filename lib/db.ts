import fs from "fs";
import path from "path";
import type { DbState, Settings } from "./types";

/**
 * ডেটা লেয়ার:
 * - .env-এ DB_HOST/DB_NAME/DB_USER/DB_PASSWORD থাকলে MySQL ব্যবহার হবে
 *   (আগে database.sql phpMyAdmin-এ import করতে হবে)।
 * - না থাকলে সার্ভারের data/db.json ফাইলে persistent storage (লোকাল/VPS টেস্ট)।
 * localStorage ব্যবহার হয় না — সব ডেটা সার্ভারে থাকে।
 */
const IMAGES = [
  "https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-10-11-at-1.40.45-AM-9-1024x768.jpeg",
  "https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-11-04-at-9.23.12-PM-1024x1024.jpeg",
  "https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-10-11-at-11.39.36-PM.jpeg",
  "https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-09-29-at-11.53.09-PM-300x300-1.webp",
];
export const DEFAULT_SETTINGS: Settings = {
  brandName: "DiaTrust", phone: "01822418613", whatsapp: "01822418613",
  email: "", address: "",
  headline: "প্রাকৃতিকভাবে ডায়াবেটিস নিয়ন্ত্রণে রাখুন",
  subHeadline: "DiaTrust ক্যাপসুল রক্তে শর্করার মাত্রা ঠিক রাখতে সাহায্য করে। সারাদেশে ফ্রি ডেলিভারি, ক্যাশ অন ডেলিভারি — অগ্রিম টাকা লাগবে না।",
  benefits: [
    "রক্তে শর্করার মাত্রা নিয়ন্ত্রণে সাহায্য করে",
    "প্রাকৃতিক উপাদানে তৈরি",
    "প্রতিদিন সকালে খালি পেটে মাত্র একটি ট্যাবলেট",
    "সারাদেশে ফ্রি ডেলিভারি ও ক্যাশ অন ডেলিভারি",
  ],
  footerText: "DiaTrust — আপনার সুস্থ জীবনের সঙ্গী",
  logo: "", heroImage: IMAGES[0], deliveryCharge: 0,
  pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || "", pixelToken: "", pixelTestEventCode: "",
  tiktokPixelId: "", ga4Id: "", gtmId: "",
  events: { pageView: true, viewContent: true, addToCart: true, initiateCheckout: true, purchase: true },
  fraudProvider: "smartpos",
  fraudKeys: { smartpos: "", fraudbd: "", frauddetect: "" },
  ecomEnabled: false, ecomUrl: "", ecomApiKey: "",
  chatbotEnabled: true,
  chatbotWelcome: "আসসালামু আলাইকুম! আমি DiaTrust-এর সহকারী। প্রোডাক্ট, দাম, ডেলিভারি বা অর্ডার সম্পর্কে যেকোনো প্রশ্ন করুন। চাইলে আপনার মোবাইল নাম্বারটি দিন, আমাদের টিম কল করে বিস্তারিত জানিয়ে দেবে।",
};
export function seedState(): DbState {
  return {
    products: [{
      id: "diatrust-1", name: "DiaTrust ক্যাপসুল", price: 999, stock: 100,
      description: "প্রাকৃতিক উপাদানে তৈরি DiaTrust ক্যাপসুল। প্রতিদিন সকালে খালি পেটে একটি করে ট্যাবলেট সেবন করুন।",
      image: IMAGES[0], gallery: IMAGES, active: true,
    }],
    orders: [], incompleteOrders: [], leads: [], users: [], blocklist: [],
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
function mergeSettings(s: Partial<Settings> | undefined): Settings {
  const d = structuredClone(DEFAULT_SETTINGS);
  if (!s) return d;
  return { ...d, ...s, events: { ...d.events, ...(s.events || {}) },
    fraudKeys: { ...d.fraudKeys, ...(s.fraudKeys || {}) } };
}
function normalize(state: Partial<DbState>): DbState {
  const seed = seedState();
  return {
    products: Array.isArray(state.products) && state.products.length ? state.products : seed.products,
    orders: state.orders || [], incompleteOrders: state.incompleteOrders || [],
    leads: state.leads || [], users: state.users || [], blocklist: state.blocklist || [],
    settings: mergeSettings(state.settings),
  };
}

/* ---------- MySQL ---------- */
function mysqlConfigured() {
  return Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
}
let pool: any = null;
async function getPool() {
  if (pool) return pool;
  const mysql = (await import("mysql2/promise")).default;
  pool = mysql.createPool({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || "", waitForConnections: true, connectionLimit: 5,
    charset: "utf8mb4",
  });
  return pool;
}
const TABLES: Record<string, string> = {
  products: "products", orders: "orders", incompleteOrders: "incomplete_orders",
  leads: "leads", users: "dashboard_users",
};
async function loadMysql(): Promise<DbState> {
  const db = await getPool();
  const state: any = { blocklist: [] };
  for (const [key, table] of Object.entries(TABLES)) {
    const [rows]: any = await db.query(`SELECT data FROM \`${table}\` ORDER BY created_at DESC`);
    state[key] = rows.map((r: any) => (typeof r.data === "string" ? JSON.parse(r.data) : r.data));
  }
  const [srows]: any = await db.query("SELECT data FROM settings WHERE id=1");
  if (srows.length) state.settings = typeof srows[0].data === "string" ? JSON.parse(srows[0].data) : srows[0].data;
  const [brows]: any = await db.query("SELECT ip FROM blocklist");
  state.blocklist = brows.map((r: any) => r.ip);
  // products DESC order would flip seed; keep insertion order for products/users
  state.products.reverse(); state.users.reverse();
  return normalize(state);
}
async function saveMysql(state: DbState): Promise<void> {
  const db = await getPool();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    for (const [key, table] of Object.entries(TABLES)) {
      await conn.query(`DELETE FROM \`${table}\``);
      const items: any[] = (state as any)[key] || [];
      for (const item of items) {
        await conn.query(
          `INSERT INTO \`${table}\` (id, phone, status, data, created_at) VALUES (?,?,?,?,?)`,
          [String(item.id), item.phone || item.username || "", item.status || (item.active === false ? "inactive" : "active"),
           JSON.stringify(item), item.createdAt ? new Date(item.createdAt) : new Date()]
        );
      }
    }
    await conn.query(
      "INSERT INTO settings (id, data) VALUES (1, ?) ON DUPLICATE KEY UPDATE data=VALUES(data)",
      [JSON.stringify(state.settings)]
    );
    await conn.query("DELETE FROM blocklist");
    for (const ip of state.blocklist) await conn.query("INSERT IGNORE INTO blocklist (ip) VALUES (?)", [ip]);
    await conn.commit();
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}

/* ---------- File fallback ---------- */
function dataFile() {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
  return path.join(dir, "db.json");
}
function loadFile(): DbState {
  try {
    const raw = fs.readFileSync(dataFile(), "utf8");
    return normalize(JSON.parse(raw));
  } catch { return seedState(); }
}
function saveFile(state: DbState) {
  const file = dataFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, file);
}

/* ---------- Public API (serialized writes) ---------- */
let queue: Promise<unknown> = Promise.resolve();
export async function loadDb(): Promise<DbState> {
  if (mysqlConfigured()) {
    try { return await loadMysql(); }
    catch (e) { console.error("MySQL load failed, using file fallback:", e); }
  }
  return loadFile();
}
export async function saveDb(state: DbState): Promise<void> {
  if (mysqlConfigured()) { await saveMysql(state); return; }
  saveFile(state);
}
/** Read-modify-write একসাথে, যাতে একই সময়ে দুই অর্ডার ডেটা না হারায়। */
export function mutate<T>(fn: (state: DbState) => T | Promise<T>): Promise<T> {
  const run = async () => {
    const state = await loadDb();
    const result = await fn(state);
    await saveDb(state);
    return result;
  };
  const p = queue.then(run, run);
  queue = p.catch(() => undefined);
  return p;
}
export function dbMode(): string { return mysqlConfigured() ? "mysql" : "file"; }
