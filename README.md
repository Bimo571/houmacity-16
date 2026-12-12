# حومة سيتي16 | Houma City 16

لعبة عالم مفتوح ثلاثية الأبعاد تعمل في المتصفح، في حي مستوحى من القصبة بالجزائر العاصمة.
تصميم: **BIMO** — TikTok: [@bimo2.3](https://www.tiktok.com/@bimo2.3)

## التشغيل على GitHub Pages
1. أنشئ مستودعًا جديدًا على GitHub وارفع كل محتويات هذا المجلد (index.html و tex.js و world.js و main.js ومجلدي img و audio).
2. من **Settings ← Pages** اختر Branch: `main` والمجلد `/ (root)` ثم Save.
3. بعد دقيقة يظهر الرابط: `https://USERNAME.github.io/REPO/`

## التشغيل محليًا
لا تفتح index.html بالنقر المزدوج (المتصفح يمنع تحميل الصوت والصور من ملف محلي). شغّل خادمًا بسيطًا:
```
python3 -m http.server 8000
```
ثم افتح http://localhost:8000

## التحكم
WASD أو الأسهم للمشي، Shift للجري، Space للقفز، 1–4 للتعابير، T لتقديم الوقت، Q/E أو السحب بالماوس لتدوير الكاميرا.
