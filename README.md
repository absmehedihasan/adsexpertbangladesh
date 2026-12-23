# DiaTrust — ল্যান্ডিং পেজ + ড্যাশবোর্ড (Next.js / Node.js)

প্রিমিয়াম ল্যান্ডিং পেজ, অর্ডার সিস্টেম, অ্যাডমিন/স্টাফ ড্যাশবোর্ড, ফ্রড চেকার,
Meta Pixel + Conversions API, EcomDrive সংযোগ এবং **AI Chatbot** (ক্লায়েন্টের
মোবাইল নাম্বার নিয়ে ড্যাশবোর্ডে লিড হিসেবে রাখে) — সব একসাথে।

- প্রোডাক্ট: DiaTrust ক্যাপসুল — **৳999**, সারাদেশে **ফ্রি ডেলিভারি**, **ক্যাশ অন ডেলিভারি**
- কল/WhatsApp: **01822418613**
- সেবনবিধি: প্রতিদিন সকালে খালি পেটে একটি ট্যাবলেট

---

## ফিচারসমূহ

**ল্যান্ডিং পেজ:** 3D প্রোডাক্ট মোশন (ভাসমান + মাউসে টিল্ট + শাইন), ছবির গ্যালারি,
পরিষ্কার পরিমাণ +/− বাটন, কল পপআপ, মোবাইলে sticky কল/WhatsApp/অর্ডার বার,
ক্লিক করলেই খোলে এমন অর্ডার ট্র্যাকার, অর্ডার কনফার্মেশন পেজ (Order ID সহ),
আংশিক ফর্ম পূরণ হলেই ইনকমপ্লিট অর্ডার ধরা পড়ে, **AI Chatbot** — ওয়েবসাইট সম্পর্কে
যেকোনো প্রশ্নের বাংলায় উত্তর দেয় এবং ক্লায়েন্টের মোবাইল নাম্বার চায়; নাম্বার পেলে
ড্যাশবোর্ডের “চ্যাটবট লিড”-এ সংরক্ষণ হয় (নাম্বার ছাড়াও উত্তর চলে)।

**ড্যাশবোর্ড** (`/admin/login` — অ্যাডমিন ও স্টাফ একই লগইন):
অর্ডার সাব-মেনু (সব/নতুন/কনফার্ম/প্রস্তুত/ডেলিভারিতে/সম্পন্ন/বাতিল/ইনকমপ্লিট, সংখ্যাসহ),
প্রতি অর্ডারে ইনভয়েস (ডাউনলোড/কপি/প্রিন্ট), ফ্রড চেক, IP ব্লক, কল/WhatsApp,
প্রোডাক্ট ও ছবি এডিট, সেটিংস/প্রোফাইল/পেজের লেখা এডিট, স্টাফ ইউজার তৈরি,
ইনকমপ্লিট থেকে কনফার্ম অর্ডার, চ্যাটবট লিড, Meta Pixel ID/Token/Test Event Code,
EcomDrive সংযোগ সেটিংস।

**ফ্রড চেকার:** SmartPOS / Fraud BD / FraudDetect — প্রতিটি provider-এর আলাদা API key,
সেভ করলেই সংযোগ যাচাই, ভুল হলে আসল কারণ বাংলায় (key ভুল / ইমেইল ভেরিফাই বাকি /
অ্যাক্টিভেশন বা প্ল্যান বাকি / Domain Lock / rate limit)। SmartPOS ফ্রি প্ল্যানে
Steadfast লক থাকলে সেটাও স্পষ্ট দেখায়।

---

## হোস্টিংয়ে বসানোর ধাপ (cPanel) — সহজ বাংলায়

> **গুরুত্বপূর্ণ:** এটি Node.js অ্যাপ। শুধু `public_html`-এ ফাইল extract করলেই
> চলবে না — cPanel-এর **Setup Node.js App** থেকে অ্যাপ চালু করতে হবে।
> হোস্টিংয়ে Node.js সাপোর্ট আছে কিনা আগে নিশ্চিত হোন।

### ধাপ ১ — zip আপলোড ও extract
1. cPanel → **File Manager** খুলুন।
2. ডোমেইনের ফোল্ডারে যান (সাধারণত `public_html`, সাবডোমেইন হলে তার ফোল্ডার)।
3. **Upload** করে `diatrust-nextjs.zip` আপলোড করুন।
4. zip ফাইলে ডান-ক্লিক → **Extract** করুন। ফাইলগুলো যেন সরাসরি ওই ফোল্ডারেই থাকে
   (ভেতরে আরেকটা ফোল্ডার হলে Application root-এ সেই ফোল্ডারের পথ দিন)।

### ধাপ ২ — MySQL ডেটাবেস তৈরি ও SQL import
1. cPanel → **MySQL Databases** → নতুন Database তৈরি করুন (যেমন `diatrust`)।
2. নতুন MySQL User তৈরি করে শক্ত পাসওয়ার্ড দিন।
3. **Add User To Database** → ওই User-কে Database-এ **ALL PRIVILEGES** দিন।
4. cPanel → **phpMyAdmin** → বামে আপনার Database সিলেক্ট করুন → **Import** ট্যাব →
   `database.sql` ফাইলটি বেছে **Go** চাপুন। টেবিল ও DiaTrust প্রোডাক্ট তৈরি হয়ে যাবে।

### ধাপ ৩ — .env সেটআপ
`.env.example` দেখে মানগুলো বসান। দুইভাবে করা যায় (একটা করলেই হবে):
- **সহজ:** cPanel → Setup Node.js App → **Environment Variables**-এ একে একে যোগ করুন।
- অথবা File Manager-এ `.env.local` নামে ফাইল বানিয়ে `.env.example`-এর মতো করে লিখুন।

অবশ্যই বসাতে হবে:
```
ADMIN_USERNAME=admin
ADMIN_PASSWORD=নিজের-শক্ত-পাসওয়ার্ড
ADMIN_SESSION_SECRET=লম্বা-এলোমেলো-গোপন-লেখা-কমপক্ষে-৩২-অক্ষর
DB_HOST=localhost
DB_NAME=cpaneluser_diatrust
DB_USER=cpaneluser_diatrust
DB_PASSWORD=ডেটাবেস-ইউজারের-পাসওয়ার্ড
```
> কোনো default পাসওয়ার্ড নেই — `ADMIN_PASSWORD` না বসালে লগইন হবে না।
> DB তথ্য না বসালে ডেটা সার্ভারের `data/db.json` ফাইলে থাকবে (শুধু টেস্টের জন্য;
> আসল ব্যবহারে MySQL-ই ব্যবহার করুন)।

ঐচ্ছিক: `AI_API_KEY` বসালে chatbot AI দিয়ে উত্তর দেবে; না বসালেও বাংলা
নিয়ম-ভিত্তিক উত্তরে চলবে, সাইট ভাঙবে না।

### ধাপ ৪ — Node.js App তৈরি ও চালু
1. cPanel → **Setup Node.js App** → **Create Application**।
2. Node.js version: **18 বা তার বেশি** সিলেক্ট করুন।
3. **Application root:** যেখানে zip extract করেছেন সেই ফোল্ডার।
4. **Application URL:** আপনার ডোমেইন/সাবডোমেইন।
5. **Application startup file:** `app.js`
6. Environment Variables বসান (ধাপ ৩)।
7. **Create** → তারপর **Run NPM Install** চাপুন (কিছুক্ষণ লাগতে পারে)।
8. File Manager/Terminal থেকে অ্যাপ ফোল্ডারে গিয়ে build করুন:
   ```
   npm run build
   ```
   (cPanel Terminal না থাকলে Setup Node.js App পেজের “Run JS script”-এ
   `build` স্ক্রিপ্ট চালান, অথবা হোস্টিং সাপোর্টকে বলুন।)
9. Setup Node.js App পেজে **Restart** চাপুন।
10. ডোমেইন খুলে দেখুন — ল্যান্ডিং পেজ আসবে। `/admin/login`-এ গিয়ে
    `admin` ও আপনার `ADMIN_PASSWORD` দিয়ে ঢুকুন।

### ধাপ ৫ — ড্যাশবোর্ডে বাকি সেটআপ
লগইন করে ড্যাশবোর্ড থেকে বসান (কোড ছোঁয়ার দরকার নেই):
- **সেটিংস ও প্রোফাইল:** নাম্বার, লেখা, Pixel ID/Token/Test Event Code, EcomDrive URL/key।
- **ফ্রড ও IP ব্লক:** provider সিলেক্ট করে নিজের API key বসিয়ে সেভ করুন —
  সংযোগ যাচাইয়ের ফল সঙ্গে সঙ্গে দেখাবে।
- **ইউজার / স্টাফ:** স্টাফের ইউজারনেম/পাসওয়ার্ড তৈরি করে দিন; সে একই লগইন
  পেজ থেকে ঢুকবে।

---

## লোকাল কম্পিউটারে চালানো (টেস্ট)

```bash
npm install
cp .env.example .env.local   # মানগুলো বসান (DB ফাঁকা রাখলেও চলবে)
npm run build
npm start                    # http://localhost:3000
# অথবা ডেভেলপমেন্টে: npm run dev
```

## ফাইল পরিচিতি

| ফাইল | কাজ |
|---|---|
| `app.js` | cPanel Node.js startup ফাইল |
| `database.sql` | MySQL schema + seed (phpMyAdmin import) |
| `.env.example` | সব environment variable-এর উদাহরণ |
| `lib/db.ts` | ডেটা লেয়ার (MySQL / সার্ভার ফাইল) |
| `lib/fraud.ts` | SmartPOS/Fraud BD/FraudDetect ফ্রড চেকার |
| `lib/chatbot.ts` | AI chatbot (AI key থাকলে AI, না থাকলে বাংলা নিয়ম-ভিত্তিক) |
| `lib/integrations.ts` | Meta Conversions API + EcomDrive |
| `components/` | ল্যান্ডিং পেজ, ড্যাশবোর্ড, chatbot |
| `app/api/` | অর্ডার, ট্র্যাকিং, চ্যাট, অ্যাডমিন API |

## নিরাপত্তা

- কোনো password/API key কোডে বা zip-এ নেই; সব `.env` বা ড্যাশবোর্ড সেটিংসে।
- ড্যাশবোর্ডে secret কখনো দেখানো হয় না (ফাঁকা রাখলে আগেরটাই থাকে)।
- স্টাফ পাসওয়ার্ড hash করে ডেটাবেসে থাকে; সেশন cookie httpOnly।
- `.htaccess` দিয়ে `.env`, `database.sql`, `data/` ওয়েব থেকে বন্ধ করা আছে।
- ডেটাবেসের নিয়মিত ব্যাকআপ রাখুন (phpMyAdmin → Export)।
