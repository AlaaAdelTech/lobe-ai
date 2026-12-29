# إنشاء هدف جديد

**Create goal** · [← قسم المهام والأهداف (Tasks & Goals)](../README.md) · [الفهرس الرئيسي](../../README.md)

زر Create goal يفتح نافذة «What goal do you expect to achieve?»: حقل نصي لوصف النتيجة، وزرّي Start blank وNext؛ بعد Next تظهر خطوة معايير القبول (Acceptance criteria) مع Regenerate / Add criterion / Create goal.

- **عدد الصور:** 4 (مرقّمة من `0` إلى `3`)
- **المسارات في التطبيق:** `/goals`
- **المجلد:** `05-tasks-goals/11-create-goal/`

## الصور

### 0 — زر Create goal — موضعه

![زر Create goal — موضعه](0-entry.png)

*Create goal — entry*

أعلى يمين صفحة الأهداف.

> الملف: `0-entry.png` · المسار: `/goals` · صورة موضّحة بعلامات (الأرقام في الشارات تطابق مفاتيح الشرح)

### 1 — نافذة إنشاء هدف — الخطوة 1

![نافذة إنشاء هدف — الخطوة 1](1-dialog-step1.png)

*Create goal dialog — step 1*

العنوان «What goal do you expect to achieve؟»، محرر نصي متعدد الأسطر لوصف الهدف (النص الإرشادي: Add any context the agent needs — scope, constraints, where to look…)، ملاحظة «Describe the outcome first, then complete its execution plan.» وزرّا Start blank وNext.

> الملف: `1-dialog-step1.png` · المسار: `/goals` · صورة الحالة المعروضة

### 2 — نافذة إنشاء هدف — بعد كتابة الهدف

![نافذة إنشاء هدف — بعد كتابة الهدف](2-dialog-step1-filled.png)

*Create goal dialog — filled*

بعد كتابة وصف الهدف يصبح زر Next جاهزاً للانتقال إلى خطوة معايير القبول.

> الملف: `2-dialog-step1-filled.png` · المسار: `/goals` · صورة الحالة المعروضة

### 3 — نافذة إنشاء هدف — الخطوة 2 (معايير القبول)

![نافذة إنشاء هدف — الخطوة 2 (معايير القبول)](3-dialog-step2.png)

*Create goal dialog — step 2*

الخطوة 2 من 2 («Step 2 of 2 - Complete the execution plan»): العنوان هو نص الهدف «Build a monthly newsletter with 10 curated AI pr…»، ثم تنبيه «Could not draft acceptance criteria, so your goal was used as the criterion.» مع زر Regenerate، ومعيار القبول C1 موسوم Required مع أيقونتي التحرير والحذف وزر + Add criterion. قسم Agents: زر Plan Choose main agent والشرح «The main agent plans and supervises the goal; tasks go to the executor, or to the main agent when none is chosen.» قسم Budget: Round budget = 8 rounds («If it runs out without reaching the goal, it stops and waits for you.») وCost budget = $ No cap («Stops once total spend reaches this amount; leave blank for no cap.»). وأسفل النافذة أيقونة مرفق وزر Create goal. (عدم توليد المعايير تلقائياً سببه عدم توفر مفتاح مزوّد النموذج في هذه البيئة المحلية.)

> الملف: `3-dialog-step2.png` · المسار: `/goals` · صورة الحالة المعروضة

---

[← العودة إلى قسم المهام والأهداف (Tasks & Goals)](../README.md) · [الفهرس الرئيسي](../../README.md) · [المعرض التفاعلي](../../index.html)
