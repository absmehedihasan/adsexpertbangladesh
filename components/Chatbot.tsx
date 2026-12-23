"use client";
import { useEffect, useRef, useState } from "react";

interface Msg { from: "bot" | "user"; text: string }
export default function Chatbot({ welcome, phone }: { welcome: string; phone: string }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && msgs.length === 0) setMsgs([{ from: "bot", text: welcome }]);
  }, [open, welcome, msgs.length]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, open]);

  async function send(text?: string) {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    setInput("");
    setMsgs((m) => [...m, { from: "user", text: message }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      setMsgs((m) => [...m, { from: "bot", text: data.reply || "দুঃখিত, উত্তর দিতে পারছি না। কল করুন: " + phone }]);
    } catch {
      setMsgs((m) => [...m, { from: "bot", text: "নেটওয়ার্ক সমস্যা হচ্ছে। সরাসরি কল/WhatsApp করুন: " + phone }]);
    } finally { setBusy(false); }
  }
  const quick = ["দাম কত?", "ডেলিভারি চার্জ কত?", "কীভাবে খাব?", "অর্ডার করব কীভাবে?"];
  return (
    <>
      <button className="chat-fab" onClick={() => setOpen(!open)} aria-label="AI চ্যাটবট">
        {open ? "✕" : "💬"}
        {!open && <span className="chat-fab-label">প্রশ্ন করুন</span>}
      </button>
      {open && (
        <div className="chat-box" role="dialog" aria-label="DiaTrust AI সহকারী">
          <div className="chat-head">
            <div><strong>DiaTrust AI সহকারী</strong><small>সাধারণত সঙ্গে সঙ্গে উত্তর দেয়</small></div>
            <button onClick={() => setOpen(false)} aria-label="বন্ধ করুন">✕</button>
          </div>
          <div className="chat-msgs">
            {msgs.map((m, i) => (
              <div key={i} className={"chat-msg " + m.from}>{m.text}</div>
            ))}
            {busy && <div className="chat-msg bot typing">লিখছে…</div>}
            <div ref={bottomRef} />
          </div>
          <div className="chat-quick">
            {quick.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}
          </div>
          <div className="chat-input">
            <input
              value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") send(); }}
              placeholder="প্রশ্ন লিখুন বা মোবাইল নাম্বার দিন…"
            />
            <button onClick={() => send()} disabled={busy}>পাঠান</button>
          </div>
          <p className="chat-note">নাম্বার দিলে আমাদের টিম কল করে বিস্তারিত জানাবে। নাম্বার ছাড়াও প্রশ্নের উত্তর পাবেন।</p>
        </div>
      )}
    </>
  );
}
