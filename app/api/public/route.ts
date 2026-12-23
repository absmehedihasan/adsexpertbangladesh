import { NextResponse } from "next/server";
import { loadDb } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  const db = await loadDb();
  const s = db.settings;
  const product = db.products.find((p) => p.active) || db.products[0];
  return NextResponse.json({
    product,
    settings: {
      brandName: s.brandName, phone: s.phone, whatsapp: s.whatsapp, email: s.email,
      address: s.address, headline: s.headline, subHeadline: s.subHeadline,
      benefits: s.benefits, footerText: s.footerText, logo: s.logo, heroImage: s.heroImage,
      deliveryCharge: s.deliveryCharge, pixelId: s.pixelId, tiktokPixelId: s.tiktokPixelId,
      ga4Id: s.ga4Id, gtmId: s.gtmId, events: s.events,
      chatbotEnabled: s.chatbotEnabled, chatbotWelcome: s.chatbotWelcome,
    },
  });
}
