"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Chatbot from "./Chatbot";
import { formatTaka, STATUS_LABELS, type OrderStatus } from "@/lib/types";

declare global { interface Window { fbq?: any; ttq?: any; gtag?: any; dataLayer?: any[] } }

const FALLBACK = {
  product: {
    id: "diatrust-1", name: "DiaTrust ক্যাপসুল", price: 999, stock: 100,
    description: "প্রাকৃতিক উপাদানে তৈরি DiaTrust ক্যাপসুল। প্রতিদিন সকালে খালি পেটে একটি করে ট্যাবলেট সেবন করুন।",
    image: "https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-10-11-at-1.40.45-AM-9-1024x768.jpeg",
    gallery: [] as string[], active: true,
  },
  settings: {
    brandName: "DiaTrust", phone: "01822418613", whatsapp: "01822418613", email: "", address: "",
    headline: "প্রাকৃতিকভাবে ডায়াবেটিস নিয়ন্ত্রণে রাখুন",
    subHeadline: "সারাদেশে ফ্রি ডেলিভারি, ক্যাশ অন ডেলিভারি — অগ্রিম টাকা লাগবে না।",
    benefits: ["রক্তে শর্করার মাত্রা নিয়ন্ত্রণে সাহায্য করে", "প্রাকৃতিক উপাদানে তৈরি",
      "প্রতিদিন সকালে খালি পেটে মাত্র একটি ট্যাবলেট", "সারাদেশে ফ্রি ডেলিভারি ও ক্যাশ অন ডেলিভারি"],
    footerText: "DiaTrust — আপনার সুস্থ জীবনের সঙ্গী", logo: "", heroImage: "",
    deliveryCharge: 0, pixelId: "", tiktokPixelId: "", ga4Id: "", gtmId: "",
    events: { pageView: true, viewContent: true, addToCart: true, initiateCheckout: true, purchase: true },
    chatbotEnabled: true,
    chatbotWelcome: "আসসালামু আলাইকুম! প্রোডাক্ট, দাম, ডেলিভারি বা অর্ডার সম্পর্কে যেকোনো প্রশ্ন করুন। চাইলে মোবাইল নাম্বারটি দিন, আমাদের টিম কল করবে।",
  },
};

function loadScript(src: string) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement("script");
  s.src = src; s.async = true; document.head.appendChild(s);
}
function initPixels(s: any, product: any) {
  if (s.pixelId && !window.fbq) {
    window.fbq = function (...args: any[]) { (window.fbq.queue = window.fbq.queue || []).push(args); };
    loadScript("https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", s.pixelId);
    if (s.events?.pageView) window.fbq("track", "PageView");
    if (s.events?.viewContent)
      window.fbq("track", "ViewContent", { content_name: product.name, value: product.price, currency: "BDT" });
  }
  if (s.ga4Id) {
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${s.ga4Id}`);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function (...args: any[]) { window.dataLayer!.push(args); };
    window.gtag("js", new Date()); window.gtag("config", s.ga4Id);
  }
  if (s.gtmId) loadScript(`https://www.googletagmanager.com/gtm.js?id=${s.gtmId}`);
}

export default function LandingPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(FALLBACK);
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [track, setTrack] = useState({ id: "", phone: "" });
  const [trackResult, setTrackResult] = useState<any>(null);
  const [trackMsg, setTrackMsg] = useState("");
  const [imgIdx, setImgIdx] = useState(0);
  const sessionId = useRef("");
  const tiltRef = useRef<HTMLDivElement>(null);

  const product = data.product;
  const s = data.settings;
  const gallery: string[] = useMemo(
    () => (product.gallery?.length ? product.gallery : [product.image]).filter(Boolean),
    [product]
  );
  const total = product.price * qty + (s.deliveryCharge || 0);

  useEffect(() => {
    sessionId.current = sessionStorage.getItem("dt_session") ||
      Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem("dt_session", sessionId.current);
    fetch("/api/public").then((r) => r.json()).then((d) => {
      if (d.product) { setData(d); initPixels(d.settings, d.product); }
    }).catch(() => {});
  }, []);

  // ইনকমপ্লিট অর্ডার ক্যাপচার (ফর্ম আংশিক পূরণ হলেই)
  useEffect(() => {
    if (!form.name && !form.phone && !form.address) return;
    const t = setTimeout(() => {
      fetch("/api/incomplete", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionId.current, ...form, quantity: qty }),
      }).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [form, qty]);

  function onTilt(e: React.MouseEvent) {
    const el = tiltRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) scale(1.02)`;
  }
  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    if (s.events?.initiateCheckout) window.fbq?.("track", "InitiateCheckout", { value: total, currency: "BDT" });
    try {
      const res = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, quantity: qty, sessionId: sessionId.current }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) { setMsg(d.message || "অর্ডার হয়নি, আবার চেষ্টা করুন।"); return; }
      if (s.events?.purchase)
        window.fbq?.("track", "Purchase", { value: d.order.total, currency: "BDT" }, { eventID: d.order.id });
      router.push(`/order-confirmation?id=${encodeURIComponent(d.order.id)}&phone=${encodeURIComponent(d.order.phone)}`);
    } catch { setMsg("নেটওয়ার্ক সমস্যা — আবার চেষ্টা করুন অথবা কল করুন: " + s.phone); }
    finally { setBusy(false); }
  }
  async function submitTrack(e: React.FormEvent) {
    e.preventDefault(); setTrackMsg(""); setTrackResult(null);
    const res = await fetch(`/api/track?id=${encodeURIComponent(track.id)}&phone=${encodeURIComponent(track.phone)}`);
    const d = await res.json();
    if (!d.ok) setTrackMsg(d.message); else setTrackResult(d.order);
  }
  const wa = "https://wa.me/88" + String(s.whatsapp || s.phone).replace(/\D/g, "").replace(/^880/, "");

  return (
    <main>
      <header className="topbar">
        <div className="wrap topbar-in">
          <a className="brand" href="#">
            {s.logo ? <img src={s.logo} alt={s.brandName} /> : <span className="brand-mark">D</span>}
            <span>{s.brandName}</span>
          </a>
          <nav className="top-actions">
            <button className="btn ghost" onClick={() => setTrackOpen(true)}>📦 অর্ডার ট্র্যাক করুন</button>
            <button className="btn ghost" onClick={() => setCallOpen(true)}>📞 কল করুন</button>
            <a className="btn primary" href="#order">অর্ডার করুন</a>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy reveal">
            <span className="badge">সারাদেশে ফ্রি ডেলিভারি · ক্যাশ অন ডেলিভারি</span>
            <h1>{s.headline}</h1>
            <p className="lead">{s.subHeadline}</p>
            <ul className="benefits">
              {s.benefits.map((b: string) => <li key={b}>✓ {b}</li>)}
            </ul>
            <div className="price-row">
              <span className="price">{formatTaka(product.price)}</span>
              {product.oldPrice ? <span className="old-price">{formatTaka(product.oldPrice)}</span> : null}
              <span className="free-del">ডেলিভারি ফ্রি</span>
            </div>
            <div className="hero-cta">
              <a className="btn primary big pulse" href="#order">এখনই অর্ডার করুন</a>
              <button className="btn outline big" onClick={() => setCallOpen(true)}>কল করুন {s.phone}</button>
            </div>
            <p className="trust">অগ্রিম টাকা লাগবে না · প্রোডাক্ট হাতে পেয়ে চেক করে টাকা দিন</p>
          </div>
          <div className="hero-visual">
            <div className="product-3d" ref={tiltRef} onMouseMove={onTilt}
                 onMouseLeave={() => { if (tiltRef.current) tiltRef.current.style.transform = ""; }}>
              <img src={gallery[imgIdx] || product.image} alt={product.name} />
              <span className="shine" />
            </div>
            {gallery.length > 1 && (
              <div className="thumbs">
                {gallery.map((g, i) => (
                  <button key={g + i} className={i === imgIdx ? "active" : ""} onClick={() => setImgIdx(i)}>
                    <img src={g} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="wrap section">
        <h2>কেন {s.brandName} বেছে নেবেন?</h2>
        <div className="cards">
          {s.benefits.map((b: string, i: number) => (
            <article className="card reveal" key={b}><span className="card-ico">{["🌿", "💚", "☀️", "🚚"][i % 4]}</span><p>{b}</p></article>
          ))}
        </div>
        <div className="usage card">
          <h3>সেবনবিধি</h3>
          <p>{product.description}</p>
          <p className="warn">বিশেষ শারীরিক অবস্থা থাকলে বা অন্য ওষুধ চলমান থাকলে চিকিৎসকের পরামর্শ নিন। চলমান চিকিৎসা বন্ধ করবেন না।</p>
        </div>
      </section>

      <section className="wrap section" id="order">
        <div className="order-box">
          <h2>অর্ডার করতে ফর্মটি পূরণ করুন</h2>
          <p className="muted">আমরা কল করে কনফার্ম করব। ক্যাশ অন ডেলিভারি — অগ্রিম লাগবে না।</p>
          <form onSubmit={submitOrder}>
            <label>আপনার নাম
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                     placeholder="যেমন: মোহাম্মদ রহিম" required />
            </label>
            <label>মোবাইল নাম্বার
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                     placeholder="01XXXXXXXXX" inputMode="tel" required />
            </label>
            <label>সম্পূর্ণ ঠিকানা
              <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="বাসা/হোল্ডিং, রোড, এলাকা, জেলা" required />
            </label>
            <div className="qty-row">
              <span>পরিমাণ</span>
              <div className="qty">
                <button type="button" className="qty-minus" aria-label="কমান"
                        onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
                <strong>{qty}</strong>
                <button type="button" className="qty-plus" aria-label="বাড়ান"
                        onClick={() => setQty(Math.min(20, qty + 1))}>+</button>
              </div>
            </div>
            <div className="summary">
              <div><span>{product.name} × {qty}</span><span>{formatTaka(product.price * qty)}</span></div>
              <div><span>ডেলিভারি চার্জ</span><span>{s.deliveryCharge ? formatTaka(s.deliveryCharge) : "ফ্রি"}</span></div>
              <div className="total"><span>সর্বমোট</span><span>{formatTaka(total)}</span></div>
            </div>
            {msg && <p className="form-msg">{msg}</p>}
            <button className="btn primary big full pulse" disabled={busy}>
              {busy ? "অর্ডার হচ্ছে…" : `অর্ডার করুন — ${formatTaka(total)}`}
            </button>
          </form>
        </div>
      </section>

      <footer className="footer">
        <div className="wrap">
          <p><strong>{s.brandName}</strong> · কল/WhatsApp: {s.phone}</p>
          <p>{s.footerText}</p>
          <a className="admin-link" href="/admin/login">🔐 অ্যাডমিন / স্টাফ লগইন</a>
        </div>
      </footer>

      <div className="sticky-bar">
        <button onClick={() => setCallOpen(true)}>📞 কল</button>
        <a href={wa} target="_blank" rel="noreferrer">WhatsApp</a>
        <a className="sticky-order" href="#order">অর্ডার করুন</a>
      </div>

      {callOpen && (
        <div className="modal-bg" onClick={() => setCallOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>আমাদের কল করুন</h3>
            <p className="call-number">{s.phone}</p>
            <a className="btn primary big full" href={`tel:+88${s.phone}`}>এখনই কল করুন</a>
            <button className="btn outline full" onClick={() => navigator.clipboard?.writeText(s.phone)}>নাম্বার কপি করুন</button>
            <a className="btn outline full" href={wa} target="_blank" rel="noreferrer">WhatsApp-এ মেসেজ করুন</a>
            <button className="btn ghost full" onClick={() => setCallOpen(false)}>বন্ধ করুন</button>
          </div>
        </div>
      )}

      {trackOpen && (
        <div className="modal-bg" onClick={() => setTrackOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>📦 অর্ডার ট্র্যাক করুন</h3>
            <form onSubmit={submitTrack}>
              <label>Order ID
                <input value={track.id} onChange={(e) => setTrack({ ...track, id: e.target.value })}
                       placeholder="যেমন: DTXXXXXX" required />
              </label>
              <label>মোবাইল নাম্বার
                <input value={track.phone} onChange={(e) => setTrack({ ...track, phone: e.target.value })}
                       placeholder="অর্ডারের নাম্বারটি দিন" required />
              </label>
              {trackMsg && <p className="form-msg">{trackMsg}</p>}
              <button className="btn primary full">ট্র্যাক করুন</button>
            </form>
            {trackResult && (
              <div className="track-result">
                <p><strong>{trackResult.productName}</strong> · {formatTaka(trackResult.total)}</p>
                <ol className="timeline">
                  {(["new", "confirmed", "preparing", "shipped", "delivered"] as OrderStatus[]).map((st) => {
                    const order = ["new", "confirmed", "preparing", "shipped", "delivered"];
                    const done = order.indexOf(st) <= order.indexOf(trackResult.status);
                    return <li key={st} className={done ? "done" : ""}>{STATUS_LABELS[st]}</li>;
                  })}
                </ol>
                {trackResult.status === "cancelled" && <p className="form-msg">এই অর্ডারটি বাতিল করা হয়েছে।</p>}
              </div>
            )}
            <button className="btn ghost full" onClick={() => setTrackOpen(false)}>বন্ধ করুন</button>
          </div>
        </div>
      )}

      {s.chatbotEnabled && <Chatbot welcome={s.chatbotWelcome} phone={s.phone} />}
    </main>
  );
}
