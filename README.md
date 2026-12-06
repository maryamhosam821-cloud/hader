# حاضر — منصة الفعاليات

«حاضر» منصة ويب عربية (RTL) لعرض الورش والمحاضرات واللقاءات القادمة، والتسجيل فيها دون إنشاء حساب، مع لوحة تحكم لمنظّم واحد لإدارة الفعاليات ومتابعة المسجّلين.

- الواجهة: HTML وCSS وJavaScript عادية داخل `public/` — بلا frameworks وبلا build step.
- الخادم: Node.js + Express في `server.js`.
- قاعدة البيانات: MongoDB عبر Mongoose.

## الصفحات

| الصفحة | المسار | الوصف |
|---|---|---|
| الرئيسية | `/` | الفعاليات القادمة مع التاريخ والمكان والمقاعد المتبقية |
| الفعالية | `/event.html?id=...` | التفاصيل ونموذج التسجيل (الاسم، البريد، الهاتف) |
| تأكيد التسجيل | `/confirmation.html?code=...` | رسالة نجاح ورمز التسجيل |
| دخول المنظّم | `/admin/login.html` | كلمة مرور واحدة من متغيّر البيئة |
| لوحة التحكم | `/admin` | إضافة/تعديل/حذف الفعاليات وعرض المسجّلين |

## التشغيل محليًا

المتطلبات: Node.js 18 أو أحدث، وMongoDB محلي أو Atlas.

```bash
npm install
```

أنشئ ملف `.env` محليًا (غير متعقّب في Git) انطلاقًا من `.env.example`، واملأ القيم:

```env
MONGODB_URI=<connection string>
ADMIN_PASSWORD=<strong password>
SESSION_SECRET=<random string of 32+ characters>
PORT=3000
```

مثال لـ MongoDB محلي: `mongodb://127.0.0.1:27017/hader`.

توليد `SESSION_SECRET` عشوائي (لا تحفظ الناتج في المستودع):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

إدخال بيانات تجريبية (3 فعاليات مستقبلية، وإعادة التشغيل لا تُنشئ تكرارات):

```bash
npm run seed
```

تشغيل الخادم:

```bash
npm start
```

ثم افتح `http://localhost:3000`. لوحة التحكم على `http://localhost:3000/admin/login.html` باستخدام قيمة `ADMIN_PASSWORD`.

## متغيّرات البيئة

| الاسم | الغرض |
|---|---|
| `MONGODB_URI` | رابط اتصال MongoDB |
| `ADMIN_PASSWORD` | كلمة مرور المنظّم الوحيدة |
| `SESSION_SECRET` | مفتاح توقيع cookie الجلسة (32+ حرفًا) |
| `PORT` | منفذ الخادم (افتراضيًا 3000) |

لا تُكتب أي أسرار أو روابط اتصال حقيقية داخل المستودع. ملف `.env` مستثنى في `.gitignore`.

## النشر على Railway

1. أنشئ مشروعًا جديدًا واختر **Deploy from GitHub repo** ثم مستودع `hader`.
2. أضف قاعدة بيانات: **+ New → Database → MongoDB**.
3. على خدمة الويب أضف Variables:
   - `MONGODB_URI` = `${{MongoDB.MONGO_URL}}` (عدّل اسم الخدمة إن اختلف).
   - `ADMIN_PASSWORD` = كلمة مرور قوية.
   - `SESSION_SECRET` = سلسلة عشوائية بطول 32 حرفًا على الأقل.
   - لا تضبط `PORT`؛ Railway يوفّره تلقائيًا.
4. Deploy، ثم راقب Logs بحثًا عن `database connected` و`server running`.
5. من **Settings → Networking** اضغط **Generate Domain**.
6. نفّذ `npm run seed` مرة واحدة على قاعدة بيانات Railway (محليًا مع `MONGODB_URI` الخاص بـ Railway، أو عبر Railway CLI/Shell إن توفر).

ملاحظة: عند ضبط `NODE_ENV=production` (وهو ما يفعله Railway عادةً) يصبح cookie الجلسة `secure` تلقائيًا، و`trust proxy` مفعّل للعمل خلف proxy Railway.

## البنية

```
server.js                 Express، اتصال MongoDB، الجلسة، الملفات الثابتة، تركيب المسارات
models/Event.js           مخطط الفعاليات
models/Registration.js    مخطط التسجيلات + فهارس unique
routes/events.js          API عام: القائمة، التفاصيل، التسجيل
routes/admin.js           API الإدارة: الدخول/الخروج، CRUD، المسجّلون
routes/pages.js           صفحات Home وAdmin المحمية
middleware/requireAdmin.js حماية مسارات الإدارة
utils/                    التحقق من المدخلات، توليد الأكواد، تحويل المخرجات
public/                   الصفحات الخمس + CSS + JS
scripts/seed.js           بيانات تجريبية idempotent
docs/BRD.md               وثيقة المتطلبات
```

## الأمان وقواعد العمل

- كلمة مرور المنظّم تُقارن عبر `crypto.timingSafeEqual` على digests، ولا تُخزّن في الكود.
- الجلسة في cookie موقّع بـ `SESSION_SECRET`، `httpOnly`، `sameSite=lax`، و`secure` في production.
- كل مسارات الإدارة محمية: `401` للـ API وredirect لصفحات الواجهة.
- التحقق من المدخلات على الخادم دائمًا، ورسائل الأخطاء عربية.
- منع التسجيل عند اكتمال العدد، ومنع تكرار البريد لنفس الفعالية (case-insensitive) عبر فحص تطبيقي وunique compound index، ومنع التسجيل في فعالية منتهية.
- عند التسجيل المتزامن على آخر مقعد: يُدرج السجل ثم يُعاد العد ويُلغى السجل الزائد (rollback) إن تجاوزت السعة.
- حذف الفعالية يحذف كل تسجيلاتها.
- لا تُعرض بيانات المسجّلين في أي مسار عام.
- الواجهة تستخدم `textContent` لعرض بيانات المستخدم، ولا تُحقن HTML غير موثوق.

## التحقق المحلي

لا يوجد MongoDB محلي في بيئة التطوير هذه، لذلك استُخدم `mongodb-memory-server` كـ devDependency لأغراض الاختبار فقط. التطبيق نفسه لا يعتمد عليه ويستخدم `MONGODB_URI` في التشغيل والنشر.
