"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const d = await res.json();
      if (!d.ok) { setMsg(d.message || "লগইন হয়নি।"); return; }
      router.push("/admin");
    } catch { setMsg("নেটওয়ার্ক সমস্যা — আবার চেষ্টা করুন।"); }
    finally { setBusy(false); }
  }
  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-mark big-mark">D</div>
        <h1>DiaTrust ড্যাশবোর্ড</h1>
        <p className="muted">অ্যাডমিন ও স্টাফ — একই লগইন</p>
        <label>ইউজারনেম
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label>পাসওয়ার্ড
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                 autoComplete="current-password" required />
        </label>
        {msg && <p className="form-msg">{msg}</p>}
        <button className="btn primary big full" disabled={busy}>{busy ? "লগইন হচ্ছে…" : "লগইন করুন"}</button>
        <a href="/" className="muted center">← ওয়েবসাইটে ফিরুন</a>
      </form>
    </main>
  );
}
