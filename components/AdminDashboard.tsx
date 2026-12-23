"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatTaka, STATUS_LABELS, type OrderStatus } from "@/lib/types";

type Tab = "overview" | "orders" | "leads" | "products" | "fraud" | "settings" | "users";
const STATUS_LIST: OrderStatus[] = ["new", "confirmed", "preparing", "shipped", "delivered", "cancelled"];

async function act(body: any) {
  const res = await fetch("/api/admin/action", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return res.json();
}

export default function AdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [ordersOpen, setOrdersOpen] = useState(true);
  const [msg, setMsg] = useState("");
  const [fraudResult, setFraudResult] = useState<any>(null);
  const [invoice, setInvoice] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [productForm, setProductForm] = useState<any>(null);
  const [userForm, setUserForm] = useState({ username: "", password: "", role: "staff" });
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/data");
    if (res.status === 401) { router.push("/admin/login"); return; }
    const d = await res.json();
    setData(d); setSettings(d.settings);
  }, [router]);
  useEffect(() => { load(); }, [load]);

  async function doAct(body: any, reload = true) {
    const r = await act(body);
    setMsg(r.message || (r.ok ? "হয়ে গেছে।" : "হয়নি।"));
    if (reload) await load();
    return r;
  }
  const orders = useMemo(() => data?.orders || [], [data]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length, incomplete: data?.incompleteOrders?.length || 0 };
    for (const st of STATUS_LIST) c[st] = orders.filter((o: any) => o.status === st).length;
    return c;
  }, [data, orders]);
  const filteredOrders = orders.filter((o: any) =>
    (orderFilter === "all" || o.status === orderFilter) &&
    (!search || JSON.stringify(o).toLowerCase().includes(search.toLowerCase()))
  );
  if (!data) return <div className="dash-loading">ড্যাশবোর্ড লোড হচ্ছে…</div>;
  const isAdmin = data.session.role === "admin";
  const revenue = orders.filter((o: any) => o.status === "delivered").reduce((a: number, o: any) => a + o.total, 0);

  function invoiceText(o: any) {
    return [
      `${settings.brandName} — ইনভয়েস`, `Order ID: ${o.id}`,
      `তারিখ: ${new Date(o.createdAt).toLocaleString("bn-BD")}`,
      `কাস্টমার: ${o.name}`, `মোবাইল: ${o.phone}`, `ঠিকানা: ${o.address}`,
      `প্রোডাক্ট: ${o.productName} × ${o.quantity}`,
      `মূল্য: ${formatTaka(o.unitPrice * o.quantity)}`,
      `ডেলিভারি: ${o.deliveryCharge ? formatTaka(o.deliveryCharge) : "ফ্রি"}`,
      `ছাড়: ${formatTaka(o.discount || 0)}`, `সর্বমোট: ${formatTaka(o.total)}`,
      `পেমেন্ট: ক্যাশ অন ডেলিভারি`, `যোগাযোগ: ${settings.phone}`,
    ].join("\n");
  }
  function downloadInvoice(o: any) {
    const blob = new Blob([invoiceText(o)], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `invoice-${o.id}.txt`; a.click();
    URL.revokeObjectURL(a.href);
  }
  async function fraudCheck(phone: string) {
    setMsg("ফ্রড চেক হচ্ছে… (৩০–৪৫ সেকেন্ড লাগতে পারে)");
    const r = await act({ action: "fraudCheck", phone });
    setFraudResult(r.result || null);
    setMsg(r.message || "");
  }
  const waLink = (phone: string) => "https://wa.me/88" + String(phone).replace(/\D/g, "").replace(/^880/, "");

  const menu: { id: Tab; label: string }[] = [
    { id: "overview", label: "🏠 ওভারভিউ" },
    { id: "orders", label: `🧾 অর্ডার (${counts.all})` },
    { id: "leads", label: `💬 চ্যাটবট লিড (${data.leads.filter((l: any) => l.status === "new").length})` },
    { id: "products", label: "📦 প্রোডাক্ট ও ছবি" },
    { id: "fraud", label: "🛡️ ফ্রড ও IP ব্লক" },
    { id: "settings", label: "⚙️ সেটিংস ও প্রোফাইল" },
    { id: "users", label: "👥 ইউজার / স্টাফ" },
  ];

  return (
    <div className="dash">
      <aside className="sidebar">
        <div className="side-brand">DiaTrust<span>ড্যাশবোর্ড</span></div>
        <nav>
          {menu.map((m) => (
            <div key={m.id}>
              <button className={tab === m.id ? "active" : ""}
                onClick={() => { setTab(m.id); if (m.id === "orders") setOrdersOpen(!ordersOpen); }}>
                {m.label}
              </button>
              {m.id === "orders" && ordersOpen && (
                <div className="submenu">
                  <button className={orderFilter === "all" ? "active" : ""} onClick={() => { setTab("orders"); setOrderFilter("all"); }}>সব অর্ডার ({counts.all})</button>
                  {STATUS_LIST.map((st) => (
                    <button key={st} className={orderFilter === st ? "active" : ""}
                      onClick={() => { setTab("orders"); setOrderFilter(st); }}>
                      {STATUS_LABELS[st]} ({counts[st]})
                    </button>
                  ))}
                  <button className={orderFilter === "incomplete" ? "active" : ""}
                    onClick={() => { setTab("orders"); setOrderFilter("incomplete"); }}>
                    ⏳ ইনকমপ্লিট অর্ডার ({counts.incomplete})
                  </button>
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="side-user">
          <strong>{data.session.username}</strong>
          <small>{isAdmin ? "অ্যাডমিন" : "স্টাফ"} · ডেটাবেস: {data.dbMode === "mysql" ? "MySQL" : "সার্ভার ফাইল"}</small>
          <button onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); router.push("/admin/login"); }}>
            লগআউট
          </button>
        </div>
      </aside>

      <section className="dash-main">
        {msg && <div className="dash-msg" onClick={() => setMsg("")}>{msg} <span>✕</span></div>}

        {tab === "overview" && (
          <>
            <h1>ওভারভিউ</h1>
            <div className="stat-grid">
              <div className="stat"><span>মোট অর্ডার</span><strong>{counts.all}</strong></div>
              <div className="stat"><span>নতুন অর্ডার</span><strong>{counts.new}</strong></div>
              <div className="stat"><span>ইনকমপ্লিট</span><strong>{counts.incomplete}</strong></div>
              <div className="stat"><span>চ্যাটবট লিড</span><strong>{data.leads.length}</strong></div>
              <div className="stat"><span>ডেলিভারি সম্পন্ন আয়</span><strong>{formatTaka(revenue)}</strong></div>
              <div className="stat"><span>প্রোডাক্ট</span><strong>{data.products.length}</strong></div>
            </div>
            <h2>সাম্প্রতিক অর্ডার</h2>
            {orders.slice(0, 5).map((o: any) => (
              <div className="row-card" key={o.id}>
                <div><strong>{o.name}</strong> · {o.phone}<small>{o.id} · {new Date(o.createdAt).toLocaleString("bn-BD")}</small></div>
                <span className={"chip " + o.status}>{STATUS_LABELS[o.status as OrderStatus]}</span>
                <strong>{formatTaka(o.total)}</strong>
              </div>
            ))}
            {orders.length === 0 && <p className="muted">এখনো কোনো অর্ডার আসেনি।</p>}
          </>
        )}

        {tab === "orders" && (
          <>
            <h1>অর্ডার</h1>
            <div className="filter-row">
              <button className={orderFilter === "all" ? "active" : ""} onClick={() => setOrderFilter("all")}>সব ({counts.all})</button>
              {STATUS_LIST.map((st) => (
                <button key={st} className={orderFilter === st ? "active" : ""} onClick={() => setOrderFilter(st)}>
                  {STATUS_LABELS[st]} ({counts[st]})
                </button>
              ))}
              <button className={orderFilter === "incomplete" ? "active" : ""} onClick={() => setOrderFilter("incomplete")}>
                ⏳ ইনকমপ্লিট ({counts.incomplete})
              </button>
              <input placeholder="নাম/নাম্বার/Order ID খুঁজুন" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            {orderFilter !== "incomplete" && filteredOrders.map((o: any) => (
              <article className="order-card" key={o.id}>
                <div className="order-head">
                  <div><strong>{o.name}</strong> · <a href={`tel:+88${o.phone}`}>{o.phone}</a>
                    <small>{o.id} · {new Date(o.createdAt).toLocaleString("bn-BD")} · IP: {o.ip}</small></div>
                  <span className={"chip " + o.status}>{STATUS_LABELS[o.status as OrderStatus]}</span>
                </div>
                <p>{o.productName} × {o.quantity} — <strong>{formatTaka(o.total)}</strong> (ডেলিভারি {o.deliveryCharge ? formatTaka(o.deliveryCharge) : "ফ্রি"})</p>
                <p className="muted">{o.address}</p>
                {o.ecomStatus && o.ecomStatus !== "off" && (
                  <p className="muted">EcomDrive: {o.ecomStatus === "sent" ? "পাঠানো হয়েছে ✓" : o.ecomStatus}
                    {o.ecomError ? " — " + o.ecomError : ""}</p>
                )}
                <div className="order-actions">
                  <select value={o.status} onChange={(e) => doAct({ action: "updateOrderStatus", id: o.id, status: e.target.value })}>
                    {STATUS_LIST.map((st) => <option key={st} value={st}>{STATUS_LABELS[st]}</option>)}
                  </select>
                  <a className="btn small outline" href={`tel:+88${o.phone}`}>📞 কল</a>
                  <a className="btn small outline" href={waLink(o.phone)} target="_blank" rel="noreferrer">WhatsApp</a>
                  <button className="btn small outline" onClick={() => fraudCheck(o.phone)}>🛡️ ফ্রড চেক</button>
                  <button className="btn small outline" onClick={() => setInvoice(o)}>🧾 ইনভয়েস</button>
                  {settings.ecomEnabled && (
                    <button className="btn small outline" onClick={() => doAct({ action: "resendEcom", id: o.id })}>EcomDrive আবার পাঠান</button>
                  )}
                  <button className="btn small danger" onClick={() => doAct({ action: "blockIp", ip: o.ip })}>🚫 IP ব্লক</button>
                  <button className="btn small danger" onClick={() => { if (confirm("অর্ডার মুছবেন?")) doAct({ action: "deleteOrder", id: o.id }); }}>মুছুন</button>
                </div>
              </article>
            ))}
            {orderFilter !== "incomplete" && filteredOrders.length === 0 && <p className="muted">এই অবস্থায় কোনো অর্ডার নেই।</p>}

            {orderFilter === "incomplete" && data.incompleteOrders.map((o: any) => (
              <article className="order-card" key={o.id}>
                <div className="order-head">
                  <div><strong>{o.name || "নাম দেওয়া হয়নি"}</strong> · {o.phone || "নাম্বার নেই"}
                    <small>{new Date(o.updatedAt).toLocaleString("bn-BD")} · IP: {o.ip}</small></div>
                  <span className="chip incomplete">ইনকমপ্লিট</span>
                </div>
                <p className="muted">{o.address || "ঠিকানা দেওয়া হয়নি"} · পরিমাণ: {o.quantity}</p>
                <div className="order-actions">
                  {o.phone && <a className="btn small outline" href={`tel:+88${o.phone}`}>📞 কল</a>}
                  {o.phone && <a className="btn small outline" href={waLink(o.phone)} target="_blank" rel="noreferrer">WhatsApp</a>}
                  {o.phone && <button className="btn small outline" onClick={() => fraudCheck(o.phone)}>🛡️ ফ্রড চেক</button>}
                  <button className="btn small primary" onClick={() => doAct({ action: "convertIncomplete", id: o.id })}>✅ কনফার্ম অর্ডারে নিন</button>
                  <button className="btn small danger" onClick={() => doAct({ action: "blockIp", ip: o.ip })}>🚫 IP ব্লক</button>
                  <button className="btn small danger" onClick={() => doAct({ action: "deleteIncomplete", id: o.id })}>মুছুন</button>
                </div>
              </article>
            ))}
            {orderFilter === "incomplete" && data.incompleteOrders.length === 0 && <p className="muted">কোনো ইনকমপ্লিট অর্ডার নেই।</p>}
          </>
        )}

        {tab === "leads" && (
          <>
            <h1>💬 চ্যাটবট লিড (মোবাইল নাম্বার)</h1>
            <p className="muted">চ্যাটবটে ক্লায়েন্ট নাম্বার দিলে এখানে আসবে। কল করে বিস্তারিত জানিয়ে অর্ডার নিন।</p>
            {data.leads.map((l: any) => (
              <div className="row-card" key={l.id}>
                <div><strong>{l.phone}</strong><small>{new Date(l.createdAt).toLocaleString("bn-BD")} · {l.message}</small></div>
                <span className={"chip " + (l.status === "new" ? "new" : "delivered")}>
                  {l.status === "new" ? "নতুন" : "কল করা হয়েছে"}
                </span>
                <a className="btn small outline" href={`tel:+88${l.phone}`}>📞 কল</a>
                <a className="btn small outline" href={waLink(l.phone)} target="_blank" rel="noreferrer">WhatsApp</a>
                <button className="btn small outline"
                  onClick={() => doAct({ action: "leadStatus", id: l.id, status: l.status === "new" ? "contacted" : "new" })}>
                  {l.status === "new" ? "কল করা হয়েছে" : "নতুন করুন"}
                </button>
                <button className="btn small danger" onClick={() => doAct({ action: "deleteLead", id: l.id })}>মুছুন</button>
              </div>
            ))}
            {data.leads.length === 0 && <p className="muted">এখনো কোনো লিড আসেনি।</p>}
          </>
        )}

        {tab === "products" && (
          <>
            <h1>📦 প্রোডাক্ট ও ছবি</h1>
            {data.products.map((p: any) => (
              <div className="row-card" key={p.id}>
                {p.image && <img className="thumb" src={p.image} alt="" />}
                <div><strong>{p.name}</strong> · {formatTaka(p.price)}
                  <small>স্টক: {p.stock} {p.active ? "· ল্যান্ডিং পেজে দেখাচ্ছে ✓" : ""}</small></div>
                <button className="btn small outline" onClick={() => setProductForm({ ...p, galleryText: (p.gallery || []).join("\n") })}>এডিট</button>
                <button className="btn small danger" onClick={() => { if (confirm("প্রোডাক্ট মুছবেন?")) doAct({ action: "deleteProduct", id: p.id }); }}>মুছুন</button>
              </div>
            ))}
            <button className="btn primary" onClick={() => setProductForm({ name: "", price: 999, stock: 100, description: "", image: "", galleryText: "", active: false })}>
              + নতুন প্রোডাক্ট
            </button>
            {productForm && (
              <form className="form-card" onSubmit={async (e) => {
                e.preventDefault();
                const r = await doAct({ action: "saveProduct", product: {
                  ...productForm, gallery: productForm.galleryText.split("\n").map((x: string) => x.trim()).filter(Boolean),
                }});
                if (r.ok) setProductForm(null);
              }}>
                <label>নাম<input value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} required /></label>
                <label>দাম (৳)<input type="number" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} required /></label>
                <label>আগের দাম (ঐচ্ছিক)<input type="number" value={productForm.oldPrice || ""} onChange={(e) => setProductForm({ ...productForm, oldPrice: e.target.value })} /></label>
                <label>স্টক<input type="number" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} /></label>
                <label>বিবরণ<textarea value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} /></label>
                <label>প্রধান ছবির লিংক (URL)<input value={productForm.image} onChange={(e) => setProductForm({ ...productForm, image: e.target.value })} placeholder="https://…" /></label>
                <label>গ্যালারি ছবি (প্রতি লাইনে একটি URL)<textarea value={productForm.galleryText} onChange={(e) => setProductForm({ ...productForm, galleryText: e.target.value })} /></label>
                <label className="check"><input type="checkbox" checked={productForm.active}
                  onChange={(e) => setProductForm({ ...productForm, active: e.target.checked })} /> ল্যান্ডিং পেজে এই প্রোডাক্ট দেখান</label>
                <button className="btn primary">সেভ করুন</button>
              </form>
            )}
          </>
        )}

        {tab === "fraud" && settings && (
          <>
            <h1>🛡️ ফ্রড ও IP ব্লক</h1>
            <form className="form-card" onSubmit={async (e) => {
              e.preventDefault();
              if (!isAdmin) { setMsg("সেটিংস শুধু অ্যাডমিন বদলাতে পারবেন।"); return; }
              await doAct({ action: "saveSettings", settings });
            }}>
              <label>Provider
                <select value={settings.fraudProvider}
                  onChange={(e) => setSettings({ ...settings, fraudProvider: e.target.value })}>
                  <option value="smartpos">SmartPOS (ফ্রি প্ল্যানে Steadfast লক)</option>
                  <option value="fraudbd">Fraud BD</option>
                  <option value="frauddetect">FraudDetect</option>
                </select>
              </label>
              {(["smartpos", "fraudbd", "frauddetect"] as const).map((k) => (
                <label key={k}>{k === "smartpos" ? "SmartPOS" : k === "fraudbd" ? "Fraud BD" : "FraudDetect"} API key
                  {settings.hasFraudKeys?.[k] ? " (সেভ করা আছে — বদলাতে নতুন key বসান)" : ""}
                  <input type="password" autoComplete="off" placeholder="নিজের API key বসান"
                    value={settings.fraudKeys[k]}
                    onChange={(e) => setSettings({ ...settings, fraudKeys: { ...settings.fraudKeys, [k]: e.target.value } })} />
                </label>
              ))}
              <p className="muted">প্রতিটি provider-এর আলাদা key। সেভ করলেই সংযোগ যাচাই করে আসল কারণ বাংলায় জানিয়ে দেবে।</p>
              <button className="btn primary" disabled={!isAdmin}>সেভ ও সংযোগ যাচাই</button>
            </form>
            <div className="form-card">
              <h3>নাম্বার দিয়ে ফ্রড চেক</h3>
              <FraudManual onCheck={fraudCheck} />
            </div>
            <h2>ব্লক করা IP</h2>
            {data.blocklist.map((ip: string) => (
              <div className="row-card" key={ip}><strong>{ip}</strong>
                <button className="btn small outline" onClick={() => doAct({ action: "unblockIp", ip })}>ব্লক তুলুন</button>
              </div>
            ))}
            {data.blocklist.length === 0 && <p className="muted">কোনো IP ব্লক করা নেই।</p>}
          </>
        )}

        {tab === "settings" && settings && (
          <>
            <h1>⚙️ সেটিংস ও প্রোফাইল</h1>
            {!isAdmin && <p className="muted">সেটিংস দেখা যাবে, কিন্তু বদলাতে অ্যাডমিন লগইন লাগবে।</p>}
            <form className="form-card" onSubmit={async (e) => {
              e.preventDefault();
              await doAct({ action: "saveSettings", settings: {
                ...settings, benefits: settings.benefitsText !== undefined
                  ? settings.benefitsText.split("\n").map((x: string) => x.trim()).filter(Boolean)
                  : settings.benefits,
              }});
            }}>
              <h3>প্রোফাইল ও পেজের লেখা</h3>
              <label>ব্র্যান্ড নাম<input value={settings.brandName} onChange={(e) => setSettings({ ...settings, brandName: e.target.value })} /></label>
              <label>মোবাইল / কল নাম্বার<input value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} /></label>
              <label>WhatsApp নাম্বার<input value={settings.whatsapp} onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })} /></label>
              <label>ইমেইল<input value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} /></label>
              <label>ঠিকানা<input value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} /></label>
              <label>হেডলাইন<input value={settings.headline} onChange={(e) => setSettings({ ...settings, headline: e.target.value })} /></label>
              <label>সাব-হেডলাইন<textarea value={settings.subHeadline} onChange={(e) => setSettings({ ...settings, subHeadline: e.target.value })} /></label>
              <label>সুবিধা (প্রতি লাইনে একটি)<textarea
                value={settings.benefitsText ?? settings.benefits.join("\n")}
                onChange={(e) => setSettings({ ...settings, benefitsText: e.target.value })} /></label>
              <label>ফুটার লেখা<input value={settings.footerText} onChange={(e) => setSettings({ ...settings, footerText: e.target.value })} /></label>
              <label>লোগো URL<input value={settings.logo} onChange={(e) => setSettings({ ...settings, logo: e.target.value })} placeholder="https://…" /></label>
              <label>ডেলিভারি চার্জ (৳, ০ = ফ্রি)<input type="number" value={settings.deliveryCharge}
                onChange={(e) => setSettings({ ...settings, deliveryCharge: e.target.value })} /></label>

              <h3>Meta Pixel ও ট্র্যাকিং</h3>
              <label>Pixel ID<input value={settings.pixelId} onChange={(e) => setSettings({ ...settings, pixelId: e.target.value })} /></label>
              <label>Conversions API Token {settings.hasPixelToken ? "(সেভ করা আছে)" : ""}
                <input type="password" autoComplete="off" value={settings.pixelToken}
                  onChange={(e) => setSettings({ ...settings, pixelToken: e.target.value })} /></label>
              <label>Test Event Code<input value={settings.pixelTestEventCode}
                onChange={(e) => setSettings({ ...settings, pixelTestEventCode: e.target.value })} /></label>
              <label>TikTok Pixel ID<input value={settings.tiktokPixelId} onChange={(e) => setSettings({ ...settings, tiktokPixelId: e.target.value })} /></label>
              <label>GA4 Measurement ID<input value={settings.ga4Id} onChange={(e) => setSettings({ ...settings, ga4Id: e.target.value })} /></label>
              <label>GTM ID<input value={settings.gtmId} onChange={(e) => setSettings({ ...settings, gtmId: e.target.value })} /></label>
              <div className="check-grid">
                {(Object.keys(settings.events) as string[]).map((k) => (
                  <label className="check" key={k}>
                    <input type="checkbox" checked={settings.events[k]}
                      onChange={(e) => setSettings({ ...settings, events: { ...settings.events, [k]: e.target.checked } })} />
                    {k}
                  </label>
                ))}
              </div>
              <button type="button" className="btn outline" disabled={!isAdmin}
                onClick={() => doAct({ action: "testPixel" }, false)}>🧪 Test Event পাঠান</button>

              <h3>EcomDrive কানেকশন</h3>
              <label className="check"><input type="checkbox" checked={settings.ecomEnabled}
                onChange={(e) => setSettings({ ...settings, ecomEnabled: e.target.checked })} /> EcomDrive চালু করুন</label>
              <label>Webhook / API URL<input value={settings.ecomUrl}
                onChange={(e) => setSettings({ ...settings, ecomUrl: e.target.value })}
                placeholder="EcomDrive onboarding থেকে পাওয়া URL" /></label>
              <label>API Key {settings.hasEcomApiKey ? "(সেভ করা আছে)" : ""}
                <input type="password" autoComplete="off" value={settings.ecomApiKey}
                  onChange={(e) => setSettings({ ...settings, ecomApiKey: e.target.value })} /></label>
              <p className="muted">EcomDrive অ্যাকাউন্ট নিলে তাদের onboarding থেকে Webhook/API URL ও key নিয়ে এখানে বসান। নতুন অর্ডার অটোমেটিক যাবে; ব্যর্থ হলে অর্ডারে কারণ দেখাবে ও আবার পাঠানো যাবে।</p>

              <h3>AI Chatbot</h3>
              <label className="check"><input type="checkbox" checked={settings.chatbotEnabled}
                onChange={(e) => setSettings({ ...settings, chatbotEnabled: e.target.checked })} /> ওয়েবসাইটে chatbot দেখান</label>
              <label>স্বাগত বার্তা<textarea value={settings.chatbotWelcome}
                onChange={(e) => setSettings({ ...settings, chatbotWelcome: e.target.value })} /></label>

              <button className="btn primary big" disabled={!isAdmin}>সব সেটিংস সেভ করুন</button>
            </form>
          </>
        )}

        {tab === "users" && (
          <>
            <h1>👥 ইউজার / স্টাফ</h1>
            <p className="muted">স্টাফ একই লগইন পেজ থেকে নিজের ইউজারনেম/পাসওয়ার্ড দিয়ে ঢুকবে। স্টাফ নিজে অ্যাকাউন্ট খুলতে পারবে না — অ্যাডমিন তৈরি করে দেবেন।</p>
            {data.users.map((u: any) => (
              <div className="row-card" key={u.id}>
                <div><strong>{u.username}</strong><small>{u.role === "admin" ? "অ্যাডমিন" : "স্টাফ"} · {u.active ? "সক্রিয়" : "বন্ধ"}</small></div>
                <button className="btn small outline" disabled={!isAdmin}
                  onClick={() => doAct({ action: "updateUser", id: u.id, active: !u.active })}>
                  {u.active ? "বন্ধ করুন" : "চালু করুন"}
                </button>
                <button className="btn small outline" disabled={!isAdmin}
                  onClick={() => { const p = prompt("নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"); if (p) doAct({ action: "updateUser", id: u.id, password: p }); }}>
                  পাসওয়ার্ড বদলান
                </button>
                <button className="btn small danger" disabled={!isAdmin}
                  onClick={() => { if (confirm("ইউজার মুছবেন?")) doAct({ action: "deleteUser", id: u.id }); }}>মুছুন</button>
              </div>
            ))}
            {isAdmin && (
              <form className="form-card" onSubmit={async (e) => {
                e.preventDefault();
                const r = await doAct({ action: "createUser", ...userForm });
                if (r.ok) setUserForm({ username: "", password: "", role: "staff" });
              }}>
                <h3>নতুন ইউজার তৈরি করুন</h3>
                <label>ইউজারনেম<input value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} required /></label>
                <label>পাসওয়ার্ড<input type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} required /></label>
                <label>ভূমিকা
                  <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
                    <option value="staff">স্টাফ</option><option value="admin">অ্যাডমিন</option>
                  </select>
                </label>
                <button className="btn primary">ইউজার তৈরি করুন</button>
              </form>
            )}
          </>
        )}
      </section>

      {fraudResult && (
        <div className="modal-bg" onClick={() => setFraudResult(null)}>
          <div className="modal wide" onClick={(e) => e.stopPropagation()}>
            <h3>🛡️ ফ্রড চেক — {fraudResult.phone}</h3>
            {fraudResult.ok ? (
              <>
                <p><strong>{fraudResult.verdict}</strong></p>
                {fraudResult.rate !== null && <p>মোট {fraudResult.total} পার্সেল · সফল {fraudResult.success} · বাতিল {fraudResult.cancel} · সফলতার হার {fraudResult.rate}%</p>}
                {fraudResult.message && <p className="muted">{fraudResult.message}</p>}
                <div className="courier-grid">
                  {fraudResult.couriers.map((c: any) => (
                    <div className="courier" key={c.courier}>
                      <strong>{c.courier}</strong>
                      {c.locked ? <span>পেইড প্ল্যানে লক 🔒</span>
                        : c.total === null ? <span>হিস্ট্রি নেই</span>
                        : <span>মোট {c.total} · সফল {c.success ?? "—"} · বাতিল {c.cancel ?? "—"}{c.rate !== null ? ` · ${c.rate}%` : ""}{c.rating ? ` · ${c.rating}` : ""}</span>}
                    </div>
                  ))}
                </div>
              </>
            ) : <p className="form-msg">{fraudResult.message}</p>}
            <button className="btn ghost full" onClick={() => setFraudResult(null)}>বন্ধ করুন</button>
          </div>
        </div>
      )}

      {invoice && (
        <div className="modal-bg" onClick={() => setInvoice(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>🧾 ইনভয়েস — {invoice.id}</h3>
            <pre className="invoice">{invoiceText(invoice)}</pre>
            <button className="btn primary full" onClick={() => downloadInvoice(invoice)}>ডাউনলোড করুন</button>
            <button className="btn outline full" onClick={() => { navigator.clipboard?.writeText(invoiceText(invoice)); setMsg("ইনভয়েস কপি হয়েছে।"); }}>কপি করুন</button>
            <button className="btn outline full" onClick={() => window.print()}>প্রিন্ট করুন</button>
            <button className="btn ghost full" onClick={() => setInvoice(null)}>বন্ধ করুন</button>
          </div>
        </div>
      )}
    </div>
  );
}

function FraudManual({ onCheck }: { onCheck: (phone: string) => void }) {
  const [phone, setPhone] = useState("");
  return (
    <div className="inline-form">
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
      <button className="btn primary" onClick={() => onCheck(phone)}>চেক করুন</button>
    </div>
  );
}
