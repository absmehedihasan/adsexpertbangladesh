"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatTaka, STATUS_LABELS, type OrderStatus } from "@/lib/types";
export default function OrderConfirmation() {
  const params = useSearchParams();
  const id = params.get("id") || "";
  const phone = params.get("phone") || "";
  const [order, setOrder] = useState<any>(null);
  const [msg, setMsg] = useState("লোড হচ্ছে…");
  useEffect(() => {
    fetch(`/api/track?id=${encodeURIComponent(id)}&phone=${encodeURIComponent(phone)}`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) setOrder(d.order); else setMsg(d.message); })
      .catch(() => setMsg("নেটওয়ার্ক সমস্যা।"));
  }, [id, phone]);
  return (
    <main className="confirm-page">
      <div className="confirm-card">
        <div className="confirm-ico">✅</div>
        <h1>ধন্যবাদ! আপনার অর্ডার গৃহীত হয়েছে</h1>
        {order ? (
          <>
            <p>আপনার Order ID: <strong className="order-id">{order.id}</strong></p>
            <p className="muted">এই ID ও আপনার মোবাইল নাম্বার দিয়ে ওয়েবসাইটের “অর্ডার ট্র্যাক করুন” থেকে অর্ডারের অবস্থা দেখতে পারবেন। আমরা শীঘ্রই কল করে কনফার্ম করব।</p>
            <div className="summary">
              <div><span>{order.productName} × {order.quantity}</span><span>{formatTaka(order.unitPrice * order.quantity)}</span></div>
              <div><span>ডেলিভারি</span><span>{order.deliveryCharge ? formatTaka(order.deliveryCharge) : "ফ্রি"}</span></div>
              <div className="total"><span>সর্বমোট (ক্যাশ অন ডেলিভারি)</span><span>{formatTaka(order.total)}</span></div>
              <div><span>অবস্থা</span><span>{STATUS_LABELS[order.status as OrderStatus]}</span></div>
            </div>
          </>
        ) : <p>{msg}</p>}
        <a className="btn primary big full" href="/">ওয়েবসাইটে ফিরুন</a>
      </div>
    </main>
  );
}
