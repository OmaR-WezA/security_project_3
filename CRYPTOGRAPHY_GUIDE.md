# 🗝️ Cryptography Guide | دليل التشفير

## E2EE Implementation (English)
Our project ensures 100% privacy through:
- **End-to-End Encryption**: Using the **node-forge** library, messages are encrypted before they leave your device.
- **Identity Protection**: Public keys are shared for encryption, while private keys stay local.
- **Bcrypt Salts**: All passwords are processed through Bcrypt with random salts to prevent rainbow table attacks.

## تنفيذ التشفير (بالعربية)
يضمن مشروعنا خصوصية بنسبة 100% من خلال:
- **التشفير من البداية للنهاية**: باستخدام مكتبة **node-forge**، يتم تشفير الرسائل قبل مغادرتها لجهازك.
- **حماية الهوية**: يتم مشاركة المفاتيح العامة للتشفير، بينما تظل المفاتيح الخاصة محلية.
- **Bcrypt Salts**: يتم معالجة جميع كلمات المرور من خلال Bcrypt مع أملاح (Salts) عشوائية لمنع هجمات جداول قوس قزح (Rainbow Table).
