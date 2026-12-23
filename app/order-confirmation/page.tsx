import { Suspense } from "react";
import OrderConfirmation from "@/components/OrderConfirmation";
export default function OrderConfirmationPage() {
  return <Suspense fallback={<div className="dash-loading">লোড হচ্ছে…</div>}><OrderConfirmation /></Suspense>;
}
