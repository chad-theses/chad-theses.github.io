# بحوث ورسائل التشاديين

فهرس جامع لبحوث البكالوريوس ورسائل الماجستير والدكتوراه والبحوث المحكّمة للباحثين التشاديين.
موقع ثابت يُنشر على GitHub Pages، وبياناته في Firebase (Firestore).

- الزوار: يتصفحون الفهرس ويبحثون فيه، ويرسلون رسائلهم دون تسجيل دخول.
- المشرفون: يدخلون بحساب Google من «دخول الإدارة» أسفل الصفحة، فيقبلون المقترحات أو يرفضونها أو يعدّلونها، ويضيفون رسائل تُنشر مباشرة.

## خطوات التشغيل (مرة واحدة)

### 1) Firebase
1. ادخل https://console.firebase.google.com وأنشئ مشروعًا جديدًا (Analytics غير لازم).
2. **Build ← Firestore Database ← Create database** (اختر أقرب منطقة، ووضع production).
3. في تبويب **Rules** الصق محتوى ملف `firestore.rules` كاملًا ثم **Publish**.
4. **Build ← Authentication ← Get started ← Sign-in method ← Google ← Enable**.
5. في **Authentication ← Settings ← Authorized domains** أضف: `YOURNAME.github.io`.
6. **Project settings ← General ← Your apps ←** أيقونة الويب `</>` ← سجّل تطبيقًا، وانسخ كائن `firebaseConfig`.
7. افتح ملف `firebase-config.js` وضع الكائن مكان `null`.

### 2) GitHub Pages
1. ارفع الملفات إلى المستودع (الفرع `main`).
2. **Settings ← Pages ← Build and deployment ← Deploy from a branch ← main / (root) ← Save**.
3. بعد دقيقة يعمل الموقع على: `https://YOURNAME.github.io/REPO/`

### 3) جعل حسابك مشرفًا
1. افتح الموقع، واضغط «دخول الإدارة» أسفل الصفحة، وادخل بحساب Google.
2. ستظهر لك رسالة «هذا الحساب ليس مشرفًا بعد» ومعها معرّف حسابك (UID)؛ انسخه.
3. في Firebase: **Firestore ← Start collection** ← اسم المجموعة `admins` ← Document ID: الصق المعرّف ← أضف أي حقل (مثل `name` = اسمك) ← Save.
4. حدّث الصفحة؛ تظهر «لوحة التحكم». ولإضافة مشرف آخر كرّر الخطوة 3 بمعرّفه.

## ملفات المشروع
- `index.html` — الصفحة والتنسيق.
- `app.js` — منطق الفهرس والإرسال ولوحة التحكم.
- `firebase-config.js` — إعدادات مشروع Firebase.
- `firestore.rules` — قواعد الحماية (تُلصق في لوحة Firebase).
- `android/` — كود تطبيق أندرويد الذي يفتح الموقع (طريقة بنائه في `android/README.md`).
