# نماذج الخدمة (Service model)

**Service model** · [← قسم الإعدادات (Settings)](../README.md) · [الفهرس الرئيسي](../../README.md)

صفحة Service model: تعيين النموذج لكل دور: Main model (DeepSeek V4.1 Flash)، Flash model (GPT-5.6 Luna)، Acceptance model (GLM-5.3-Flash)، Memory embedding model وFile & knowledge base embedding (Text Embedding 3 Small)، ثم Voice (Voice message transcription) وImage generation (Default image count = 2).

- **عدد الصور:** 3 (مرقّمة من `0` إلى `2`)
- **المسارات في التطبيق:** `/settings/profile` ، `/settings/service-model`
- **المجلد:** `11-settings/07-service-model/`

## الصور

### 0 — نماذج الخدمة (Service model) — موضعه في الشريط الجانبي

![نماذج الخدمة (Service model) — موضعه في الشريط الجانبي](0-entry.png)

*Service model — entry*

رابط Service model في مجموعة Agent بالشريط الجانبي للإعدادات.

> الملف: `0-entry.png` · المسار: `/settings/profile` · صورة موضّحة بعلامات (الأرقام في الشارات تطابق مفاتيح الشرح)

### 1 — صفحة Service model — Main وFlash

![صفحة Service model — Main وFlash](1-main.png)

*Service model — main & flash*

Main model («Quality-sensitive tasks such as writing and reasoning»): Model = DeepSeek V4.1 Flash مع وسم System recommended وزر Advanced و«4 tasks, the rest follow Main model» وExpand. Flash model («Frequent tasks such as naming, translation, compression and memory»): Model = GPT-5.6 Luna مع System recommended وAdvanced و«9 tasks, the rest follow Flash model» وExpand.

> الملف: `1-main.png` · المسار: `/settings/service-model` · صورة الحالة المعروضة

### 2 — صفحة Service model — Acceptance والـ Embedding

![صفحة Service model — Acceptance والـ Embedding](2-embedding.png)

*Service model — acceptance & embedding*

بقية الصفحة: Acceptance model («Task and goal acceptance. It reads screenshot evidence, so only vision models are listed»): GLM-5.3-Flash مع System recommended. Memory embedding model («Embeds memories for semantic search. Not used for files or knowledge bases (set via the DEFAULT_FILES_CONFIG env var)»): Text Embedding 3 Small. File & knowledge base embedding («Embeds file chunks and knowledge base search queries»): Text Embedding 3 Small مع ملاحظة «In your personal space, this choice overrides the deployment default...». ثم Voice: Voice message transcription (System recommended)، وImage generation: Default image count = 2.

> الملف: `2-embedding.png` · المسار: `/settings/service-model` · صورة الحالة المعروضة

---

[← العودة إلى قسم الإعدادات (Settings)](../README.md) · [الفهرس الرئيسي](../../README.md) · [المعرض التفاعلي](../../index.html)
