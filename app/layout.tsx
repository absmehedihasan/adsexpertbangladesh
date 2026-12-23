import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "DiaTrust ক্যাপসুল — প্রাকৃতিকভাবে ডায়াবেটিস নিয়ন্ত্রণে রাখুন",
  description:
    "প্রাকৃতিক উপাদানে তৈরি DiaTrust ক্যাপসুল রক্তে শর্করার মাত্রা ঠিক রাখতে এবং সুস্থ জীবনযাপন করতে সাহায্য করে। সারাদেশে ক্যাশ অন ডেলিভারি, ফ্রি ডেলিভারি।",
  openGraph: {
    title: "DiaTrust ক্যাপসুল — প্রাকৃতিকভাবে ডায়াবেটিস নিয়ন্ত্রণে রাখুন",
    description:
      "সারাদেশে ক্যাশ অন ডেলিভারি। অগ্রিম টাকা লাগবে না, প্রোডাক্ট হাতে পেয়ে চেক করে টাকা পরিশোধ করুন।",
    type: "website",
    locale: "bn_BD",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
