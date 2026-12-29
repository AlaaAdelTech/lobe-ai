# الوكلاء (Agents)

**Agents** · [← الفهرس الرئيسي](../README.md) · [المعرض التفاعلي](../index.html)

صفحة الوكيل وإضافته وإعداداته: تبويبات Profile، Character card، Instruction، Knowledge base، Engine، Environment، Tools & connectors، Skills، Credentials، IM bots، Statistics؛ ثم بحث الوكلاء، مهام وأهداف الوكيل، المجدولة، بدء موضوع جديد، ولوحة قاعدة المعرفة في Workspace.

عدد المجلدات: **18** · عدد الصور: **38**

| # | العنصر | الوصف | الصور | المسار |
|---|--------|-------|-------|--------|
| 1 | [صفحة الوكيل — نظرة عامة](00-overview/README.md) | خريطة صفحة الوكيل (Atlas Helper): الشريط الجانبي الخاص بالوكيل، مساحة المحادثة ومساحة العمل (Workspace)، ومربع الكتابة. | 1 | `/agent/agt_j9fR1lDsv2ac` |
| 2 | [إضافة وكيل جديد](01-add-agent/README.md) | زر Add agent في الشريط الجانبي يفتح نافذة إنشاء وكيل: الاسم، نوع الجهاز/البيئة (Auto / Cloud sandbox / Claude Code / Codex ...). | 4 | `/` |
| 3 | [بيانات الاعتماد](10-credentials-tab/README.md) | تبويب Credentials: بيانات الاعتماد المتاحة للوكيل، مفعّلة افتراضياً مع إمكانية إيقاف أي منها. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 4 | [ربط الوكيل بتطبيقات المحادثة](11-im-bots-tab/README.md) | تبويب IM bots (المسار /channel): ربط الوكيل بـ Discord وTelegram وتطبيقات الدردشة الأخرى، مع تنبيه حول الجهاز الشخصي. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 5 | [إحصاءات الاستخدام](12-statistics-tab/README.md) | تبويب Statistics: استهلاك الوكيل عبر الزمن حسب اليوم/الأسبوع ونطاق زمني (7d/30d/90d) والتكلفة والتوكنات وتوزيع النماذج. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 6 | [بحث الوكيل](13-agent-search/README.md) | عنصر Search في شريط الوكيل يفتح لوحة بحث مقيدة بالوكيل (All / Topic / Message / Task / Goal، الفترة الزمنية، الترتيب). | 2 | `/agent/agt_j9fR1lDsv2ac` |
| 7 | [مهام وأهداف الوكيل](14-agent-tasks-goals/README.md) | عنصر Tasks and goals في شريط الوكيل يفتح صفحة مهام الوكيل (Tasks) وتبويب الأهداف (Goals) مع مربع إنشاء مهمة. | 3 | `/agent/agt_j9fR1lDsv2ac` |
| 8 | [مهام الوكيل المجدولة](15-agent-scheduled/README.md) | عنصر Scheduled في شريط الوكيل يفتح جدول المهام المجدولة لهذا الوكيل (List / Calendar) مع زر Create scheduled task. | 2 | `/agent/agt_j9fR1lDsv2ac` |
| 9 | [بدء موضوع جديد مع الوكيل](16-start-new-topic/README.md) | زر Start new topic في الشريط الجانبي للوكيل يجهّز محرر موضوع جديد (موضوع فارغ يحمل اسم New topic). | 2 | `/agent/agt_j9fR1lDsv2ac` |
| 10 | [لوحة قاعدة معرفة الوكيل (Workspace)](17-workspace-knowledge-base/README.md) | رابط Knowledge base في لوحة Workspace اليمنى يفتح لوحة مستندات الوكيل (Knowledge base) مع رسالة عدم وجود مستندات وزر الإضافة (+). | 2 | `/agent/agt_j9fR1lDsv2ac` |
| 11 | [إعدادات الوكيل — الدخول وتبويب Profile](02-agent-settings/README.md) | زر Settings في شريط الوكيل يفتح صفحة إعدادات الوكيل على تبويب Profile: الغلاف، الاسم، الوصف، الإحصاءات وإنتاجية التوكنات. | 2 | `/agent/agt_j9fR1lDsv2ac` |
| 12 | [بطاقة الشخصية للوكيل](03-character-card-tab/README.md) | تبويب Character card: توليد بطاقة شخصية (MBTI، البرج، الجنس) وأسلوب الكلام وردود المجموعات وصورة الغلاف. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 13 | [تعليمات الوكيل (System prompt)](04-instruction-tab/README.md) | تبويب Instruction: محرر التعليمات الأساسية للوكيل مع قائمة الشرطة المائلة (/) ومساعد Agent builder لصياغة التعليمات. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 14 | [قواعد المعرفة والملفات المرتبطة](05-knowledge-base-tab/README.md) | تبويب Knowledge base: قواعد المعرفة التي يبحث فيها الوكيل (مع مفتاح تشغيل/إيقاف لكل قاعدة) والملفات المفردة وقواعد المستندات. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 15 | [المحرك والنموذج](06-engine-tab/README.md) | تبويب Engine: نوع المحرك (Built-in LobeHub، وكلاء CLI مثل Claude Code وCodex، أو وكيل خارجي)، النموذج، ومستوى الاستدلال. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 16 | [بيئة التشغيل](07-environment-tab/README.md) | تبويب Environment: مكان تشغيل المواضيع الجديدة (Auto-select device أو جهاز محدد) مع شرح سلوك كل خيار. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 17 | [الأدوات والموصّلات](08-tools-tab/README.md) | تبويب Tools and connectors: الأدوات المفعّلة للوكيل (Memory، Web browsing، Skill store ...) مع عدّاد الأدوات وقائمة الإدارة. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |
| 18 | [مهارات الوكيل](09-skills-tab/README.md) | تبويب Skills: المهارات التي يستعملها الوكيل (All / This agent / Others) مع حالة التشغيل وزر Add skill. | 2 | `/agent/agt_j9fR1lDsv2ac/profile` |

---

[← الفهرس الرئيسي](../README.md)
