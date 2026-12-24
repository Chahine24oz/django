# دليل تشغيل ونقل مشروع CoffeDZ إلى جهاز آخر ☕

هذا الدليل يشرح خطوة بخطوة كيفية نقل مجلد المشروع `CoffeDZ` إلى أي جهاز آخر وتشغيله بالكامل (المنشورات، القصص، المحادثات، الإشعارات، الألعاب `Royal Ludo 3D` و `Lumina Prism`، ومكتبة كتب PDF التفاعلية).

---

## 1. المتطلبات الأساسية على الجهاز الجديد
- **Python 3.10 أو أحدث** (يُفضّل تفعيل خيار **Add Python to PATH** أثناء التثبيت على Windows).
- التحقق من التثبيت عبر الطرفية (PowerShell / CMD / Terminal):
  ```bash
  python --version
  pip --version
  ```

---

## 2. نقل مجلد المشروع
انسخ مجلد `CoffeDZ` كاملاً إلى الجهاز الجديد (عبر USB أو الشبكة).

- **للحفاظ على جميع البيانات الحالية** (الحسابات، المنشورات، القصص، المحادثات، الكتب والصور): تأكد من وجود ملف `db.sqlite3` ومجلد `media/` داخل المشروع.
- **للبدء بقاعدة بيانات جديدة وفارغة**: احذف ملف `db.sqlite3` فقط (وسيُنشأ تلقائياً في خطوة `migrate`).
- لا تحتاج لنقل مجلد `venv` إن وُجد؛ من الأفضل إنشاء بيئة افتراضية جديدة على الجهاز الجديد.

---

## 3. إنشاء البيئة الافتراضية وتثبيت المكتبات

افتح الطرفية داخل مجلد المشروع `CoffeDZ` ثم نفّذ الأوامر التالية:

### على نظام Windows (PowerShell)
```powershell
cd C:\path\to\CoffeDZ
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements.txt
```
> إذا ظهر خطأ في صلاحيات تنفيذ السكربتات في PowerShell، نفّذ هذا الأمر مرة واحدة ثم أعد التفعيل:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

### على نظام Linux / macOS
```bash
cd /path/to/CoffeDZ
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

### (اختياري) التثبيت على جهاز **بدون إنترنت نهائياً**
1. على جهاز متصل بالإنترنت، حمّل حزم التثبيت داخل مجلد `wheels`:
   ```bash
   pip download -r requirements.txt -d wheels
   ```
2. انقل مجلد `wheels` مع المشروع إلى الجهاز الآخر، ثم ثبّت المكتبات بدون إنترنت:
   ```bash
   pip install --no-index --find-links=wheels -r requirements.txt
   ```

---

## 4. تهيئة قاعدة البيانات
نفّذ أمر الترحيل للتأكد من جاهزية جميع الجداول:
```bash
python manage.py migrate
```

لإنشاء حساب مدير (Admin) جديد إذا بدأت بقاعدة بيانات فارغة:
```bash
python manage.py createsuperuser
```

---

## 5. تشغيل المشروع

### أ) التشغيل على نفس الجهاز فقط
```bash
python manage.py runserver
```
ثم افتح المتصفح على الرابط:
- `http://127.0.0.1:8000`

### ب) التشغيل على الشبكة المحلية (لفتحه من الهاتف والأجهزة الأخرى على نفس الواي فاي)
```bash
python manage.py runserver 0.0.0.0:8000
```
1. اعرف عنوان الـ IP المحلي للجهاز:
   - على Windows: نفّذ `ipconfig` وابحث عن **IPv4 Address** (مثلاً `192.168.1.15`).
   - على Linux/macOS: نفّذ `ip a` أو `ifconfig`.
2. افتح من هاتفك (المتصل بنفس شبكة الواي فاي):
   - `http://192.168.1.15:8000`
3. إذا لم يفتح من الهاتف على Windows، اسمح للمنفذ `8000` في جدار الحماية (PowerShell كمسؤول):
   ```powershell
   New-NetFirewallRule -DisplayName "CoffeDZ Django 8000" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow
   ```

---

## 6. التحقق وتشغيل الاختبارات
للتأكد من سلامة كل أقسام المشروع على الجهاز الجديد:
```bash
python manage.py check
python manage.py test posts games
```

---

## 7. حل المشاكل الشائعة
- **`python` غير معروف**: أعد تثبيت Python مع تفعيل **Add Python to PATH** أو استخدم `py` بدلاً من `python` على Windows.
- **خطأ `ModuleNotFoundError: No module named 'PIL'`**: تأكد من تفعيل البيئة الافتراضية `venv` ثم أعد تنفيذ `pip install -r requirements.txt`.
- **خطأ `DisallowedHost`**: تأكد أن `DEBUG = True` في `coffe_dz/settings.py` (أو أضف عنوان IP الجهاز إلى `ALLOWED_HOSTS` عند تفعيل وضع الإنتاج `DEBUG = False`).
