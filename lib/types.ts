export type OrderStatus = "new" | "confirmed" | "preparing" | "shipped" | "delivered" | "cancelled";
export type FraudProvider = "smartpos" | "fraudbd" | "frauddetect";
export type Role = "admin" | "staff";

export interface Product {
  id: string; name: string; price: number; oldPrice?: number; stock: number;
  description: string; image: string; gallery: string[]; active: boolean;
}
export interface Order {
  id: string; productId: string; productName: string; name: string; phone: string;
  address: string; quantity: number; unitPrice: number; deliveryCharge: number;
  discount: number; total: number; status: OrderStatus; ip: string;
  createdAt: string; updatedAt: string; ecomStatus?: string; ecomError?: string;
  note?: string;
}
export interface IncompleteOrder {
  id: string; sessionId: string; name: string; phone: string; address: string;
  quantity: number; ip: string; createdAt: string; updatedAt: string;
}
export interface Lead {
  id: string; phone: string; name: string; message: string; source: string;
  status: "new" | "contacted"; ip: string; createdAt: string;
}
export interface DashboardUser {
  id: string; username: string; role: Role; passwordHash: string;
  active: boolean; createdAt: string;
}
export interface Settings {
  brandName: string; phone: string; whatsapp: string; email: string; address: string;
  headline: string; subHeadline: string; benefits: string[]; footerText: string;
  logo: string; heroImage: string; deliveryCharge: number;
  pixelId: string; pixelToken: string; pixelTestEventCode: string;
  tiktokPixelId: string; ga4Id: string; gtmId: string;
  events: { pageView: boolean; viewContent: boolean; addToCart: boolean; initiateCheckout: boolean; purchase: boolean };
  fraudProvider: FraudProvider;
  fraudKeys: Record<FraudProvider, string>;
  ecomEnabled: boolean; ecomUrl: string; ecomApiKey: string;
  chatbotEnabled: boolean; chatbotWelcome: string;
}
export interface DbState {
  products: Product[]; orders: Order[]; incompleteOrders: IncompleteOrder[];
  leads: Lead[]; users: DashboardUser[]; blocklist: string[]; settings: Settings;
}
export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "নতুন অর্ডার", confirmed: "কনফার্ম করা হয়েছে", preparing: "প্রস্তুত হচ্ছে",
  shipped: "ডেলিভারিতে পাঠানো হয়েছে", delivered: "ডেলিভারি সম্পন্ন", cancelled: "বাতিল",
};
export function normalizePhone(phone: string): string {
  const bn = "০১২৩৪৫৬৭৮৯";
  let p = String(phone || "").replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
  p = p.replace(/\D/g, "");
  if (p.startsWith("880")) p = "0" + p.slice(3);
  return p;
}
export function isBdPhone(phone: string): boolean {
  return /^01[3-9]\d{8}$/.test(normalizePhone(phone));
}
export function formatTaka(n: number): string {
  return "৳" + Number(n || 0).toLocaleString("bn-BD");
}
