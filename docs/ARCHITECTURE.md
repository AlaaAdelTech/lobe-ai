# Axoz — وثيقة المنهجية الهندسية والمعمارية القياسية (Architecture & Engineering Standards)

> **الإصدار:** v2.0 — **معتمد رسمياً (APPROVED)** بعد مراجعتين هندسيتين كاملتين  
> **النطاق:** منصة **Axoz** متعددة المستأجرين والمؤسسات (Multi-Tenant Enterprise SaaS)  
> **اللغات المدعومة:** العربية (`ar` — RTL بالكامل) والإنجليزية (`en` — LTR)  
> **لغة الكود والتعليقات والوثائق الداخلية:** الإنجليزية القياسية العالمية (Global Standard English)

---

## 1. المبادئ المعمارية الأساسية (Core Architectural Principles)

1. **العزل الصارم بين المستأجرين والمستخدمين (Zero-Trust Multi-Tenant Isolation):**  
   لا يعرف مستخدمو المؤسسات المختلفة بعضهم البعض؛ أي تسريب بيانات (Cross-Tenant Leakage) أو بقايا ذاكرة مؤقتة (Cache Bleed) أو تسرّب `localStorage` بين مستأجرَين أو مستخدمَين يُعدّ خللاً أمنياً حرجاً (Severity P0).
2. **هندسة مبنية على الميزات (Feature-Sliced Modular Monolith):**  
   تنظيم الكود حول نطاقات العمل (Domains) مع حدود استيراد أحادية الاتجاه ومنع تام للاستيراد الدائري.
3. **سلامة الأنواع من الخادم إلى الواجهة (End-to-End Type Safety):**  
   عقد بيانات موحّد يبدأ من `tRPC v11` + `Zod` على الخادم ويمر عبر `SWR 2.5` إلى واجهات `React 19.3`.
4. **ثنائية اللغة واتجاه RTL أصلي (i18n & Bidirectional by Design):**  
   صفر نصوص صلبة داخل المكوّنات، واستخدام الخصائص المنطقية لـ CSS حصرياً.
5. **نظافة الكود ومعايير التوثيق العالمية:**  
   أسماء الملفات والمتغيرات والأنواع والتعليقات وJSDoc جميعها باللغة الإنجليزية القياسية، وتركّز التعليقات على *السبب المعماري* لا على تكرار الكود.

---

## 2. مصفوفة التقنيات وتبعياتها المتحقّق منها (Verified Stack & Peer Dependencies)

تم التحقق فعلياً من وجود جميع الإصدارات وتبعياتها المتبادلة (`peerDependencies`) عبر سجل `npm`:

| الطبقة | التقنية | الإصدار المستهدف | ملاحظات التوافق والتحقق الفعلي |
| :--- | :--- | :--- | :--- |
| Core UI | `react` / `react-dom` | `19.3.1` | ترقية إلزامية قبل `react-router@8.5.5` (يتطلب `>= 19.2.7`) |
| Language | `typescript` | `7.1.2` | `strict: true`, `noUncheckedIndexedAccess: true` |
| Build Tool | `vite` | `8.4.6` | دعم Chunk Splitting و Lazy Loading للوحدات الثقيلة |
| Routing | `react-router` | `8.5.5` | توجيه متداخل مع Route Guards لعضوية المستأجر |
| AI UI Kit | `@lobehub/ui` | `6.32.5` | يتطلب `motion`, `@lobehub/icons`, `@lobehub/fluent-emoji`, `@splinetool/runtime` (تُحمّل الوحدات الثقيلة بشكل Lazy) |
| Primitives | `@base-ui/react` | `1.10.0` | يتطلب `date-fns@^4.0.0` و`@date-fns/tz@^1.2.0` |
| Styling | `@stylexjs/stylex` | `0.19.2` | يحتاج إضافة Compiler Plugin لـ Vite وتنظيم `@layer` |
| Client State | `zustand` | `5.1.1` | لحالة الواجهة فقط مع فصل المخازن العامة عن مخازن المستأجر |
| Server State | `swr` | `2.5.1` | بديل خفيف بدون `@tanstack/react-query` لمنع ازدواجية الكاش |
| API Contract | `@trpc/client` | `11.37.2` | يفرض `@trpc/server@11.37.2` بالضبط + `zod` للتحقق |
| i18n | `i18next` / `react-i18next` | `27.2.17` / `18.0.5` | Namespaces محمّلة عند الطلب (`ar` / `en`) |
| Rich Editor | `lexical` / `@lexical/react` | `0.54.0` | التحقق من بنية JSON على الخادم + `dir="auto"` للفقرات |
| Workflow Graph | `@xyflow/react` | `13.1.0` | تحميل كسول (Lazy Chunk) + تثبيت `dir="ltr"` لسطح الـ Canvas |
| Virtualization | `react-virtuoso` | `4.18.28` | للرسائل والقوائم الطويلة (+100 عنصر) |
| Drag & Drop (A) | `@dnd-kit/react` | `0.5.4` | للقوائم والبطاقات القابلة لإعادة الترتيب بالكيبورد (A11y) |
| Drag & Drop (B) | `@atlaskit/pragmatic-drag-and-drop` | `4.0.2` | للوحات Kanban وشجرة الملفات عالية الكثافة |

### قواعد حسم التداخل بين المكتبات (Conflict Resolution Matrix)

1. **التنسيق (`StyleX` vs `@lobehub/ui` vs `Tailwind CSS v4`):**
   - تحديد ترتيب صريح لطبقات CSS:
     ```css
     @layer reset, tokens, lobehub, baseui, tailwind, stylex, utilities;
     ```
   - **قاعدة الحدود:** مكوّنات النظام الأساسية الجديدة داخل `src/shared/ui/` تُبنى فوق `Base UI` + `StyleX` (أو متغيرات Design Tokens موحّدة). بينما يُحصر استخدام `@lobehub/ui` في مكوّنات الذكاء الاصطناعي/المحادثة المتخصصة داخل `src/features/chat/` فقط.
   - **مكتبة الحركة (`motion` vs `framer-motion`):** نظراً لأن `@lobehub/ui@6.32.5` يطلب `motion` كـ peer dependency (`^13 || ^14 || ^15`)، تُوحَّد الحركة على `motion` لاحقاً عند الترقية لمنع وجود نسختين من محرك الحركة داخل الحزمة.
2. **السحب والإفلات (`@dnd-kit/react` vs `Pragmatic DnD`):**
   - **`@atlaskit/pragmatic-drag-and-drop`:** لوحات المهام (Kanban)، نقل العناصر بين القوائم والمجلدات، وأي سحب عابر للحاويات (Zero React re-renders أثناء الحركة).
   - **`@dnd-kit/react`:** القوائم العمودية/الأفقية الصغيرة القابلة للترتيب والتي تتطلب تركيزاً كاملاً على اختصارات لوحة المفاتيح.
   - **قاعدة صارمة:** يُمنع تركيب المحركين داخل نفس الشجرة أو نفس الحاوية في DOM.
3. **التكامل بين `tRPC v11` و `SWR 2.5`:**
   - عدم تثبيت `@trpc/react-query` لمنع وجود طبقتَي Cache متعارضتين.
   - استخدام طبقة جسر صغيرة في `src/shared/lib/trpcSwr.ts` تعرّف المفاتيح المعزولة بالمستأجر وتستدعي `trpc.*` بشكل Type-Safe بالكامل.

---

## 3. هيكلة المجلدات القياسية (Project Directory Structure)

```text
axoz/
├── docs/
│   ├── ARCHITECTURE.md            # المرجع الهندسي المعتمد
│   └── adr/                       # قرارات معمارية موثقة (001-styling-layers.md...)
├── public/
│   └── locales/
│       ├── ar/                    # common.json, nav.json, chat.json, tasks.json...
│       └── en/                    # common.json, nav.json, chat.json, tasks.json...
├── src/
│   ├── app/                       # Bootstrap فقط
│   │   ├── main.tsx
│   │   ├── router.tsx             # React Router 8 + Tenant Membership Guards
│   │   ├── providers.tsx          # i18n, Theme, SWRConfig (with cache clearer), Auth
│   │   └── styles/                # @layer definitions, semantic tokens, StyleX setup
│   ├── shared/                    # أدوات عامة نقية (لا تعرف Features/Entities)
│   │   ├── ui/                    # Axoz Design System wrappers (Base UI + StyleX)
│   │   ├── lib/                   # trpcClient, trpcSwr, scopedStorage, dateTz, logger
│   │   ├── i18n/                  # i18next setup, RTL document sync, typed keys
│   │   ├── hooks/
│   │   ├── types/                 # Branded IDs: TenantId, UserId, AgentId
│   │   └── utils/                 # Pure logic + *.test.ts unit tests
│   ├── entities/                  # نماذج النطاق المشتركة وواجهات العقود
│   │   ├── tenant/
│   │   ├── user/
│   │   ├── membership/
│   │   ├── agent/
│   │   └── conversation/
│   ├── features/                  # وحدات الأعمال المعزولة (Feature Slices)
│   │   ├── auth/
│   │   ├── tenant-switcher/
│   │   ├── chat/                  # @lobehub/ui + react-virtuoso
│   │   ├── agents/
│   │   ├── tasks/                 # Pragmatic DnD / dnd-kit
│   │   ├── library/               # Lexical rich editor
│   │   ├── workflows/             # @xyflow/react (lazy loaded, dir="ltr" canvas)
│   │   ├── skills/
│   │   ├── marketplace/
│   │   └── settings/
│   └── server/                    # طبقة الخادم (Express + tRPC v11)
│       ├── context.ts             # Session & verified tenant extraction
│       ├── trpc.ts                # Auth, RBAC, RateLimit, Error sanitizer middleware
│       ├── routers/               # Domain routers + Zod schemas
│       ├── services/              # Business logic & audit logger
│       └── db/                    # Scoped repositories (mandatory tenantId filter)
└── server.ts                      # Production Express + tRPC + Vite middleware entry
```

### قواعد الاستيراد الصارمة (Strict Module Boundaries)

```text
app  ──▶  features  ──▶  entities  ──▶  shared
```

- لكل Feature ملف تصدير عام واحد (`index.ts`) يحدد واجهتها المسموح استهلاكها.
- يُمنع الاستيراد العرضي المباشر بين ميزتين (`features/tasks` ✗→ `features/library`)؛ التواصل يتم عبر URL/Router أو `entities/` أو طبقة التنسيق في `app/`.

---

## 4. معمارية تعدد المستأجرين والأمان (Multi-Tenant Security Architecture)

1. **معرّفات غير قابلة للتخمين (Opaque Branded IDs):**
   - استخدام UUIDv7 / ULID للـ `tenantId` و`userId` وجميع الموارد، مع TypeScript Branded Types لمنع خلط معرّف مستخدم بمعرّف مؤسسة بالخطأ.
2. **طبقات التحقق على الخادم (`server/trpc.ts`):**
   - `publicProcedure` → للمصادقة والحالة العامة فقط.
   - `authenticatedProcedure` → يضمن وجود جلسة صالحة وموقّعة (`HttpOnly`, `Secure`, `SameSite`).
   - `tenantProcedure` → يشتق `tenantId` و`role` من **سجل العضوية الموثّق على الخادم** (لا يُقبل أبداً `tenantId` كحقل ثقة من العميل).
   - `requireRole(['owner', 'admin'])` → للعمليات الحساسة (إدارة الأعضاء، الفوترة، المفاتيح، حذف المؤسسة).
   - **منع كشف الموارد (Anti-Enumeration):** الموارد التابعة لمستأجر آخر تُرجع `NOT_FOUND (404)` وليس `FORBIDDEN (403)`.
   - **تحديد المعدّل (Rate Limiting):** لكل `(tenantId, userId, procedure)` لمنع مستأجر واحد من استنزاف الموارد (Noisy Neighbor Protection).
   - **سجل التدقيق (Audit Log):** تسجيل جميع عمليات الحذف، تغيير الصلاحيات، الدعوات، والتصدير (`actorId`, `tenantId`, `action`, `targetId`, `timestamp`).
   - **تنقية الأخطاء (Error Sanitization):** عدم إرسال رسائل SQL أو Stack Traces إلى العميل في بيئة الإنتاج.
3. **العزل الصارم على العميل (Client-Side Isolation):**
   - **SWR Cache:** كل مفتاح يبدأ إلزامياً بـ `['t', tenantId, 'u', userId, ...]`.
   - **Zustand & `localStorage`:** استخدام `scopedStorage(tenantId, userId)` بحيث يكون لكل مستأجر ومستخدم نطاق تخزين منفصل، **مع منع تخزين أي بيانات حساسة أو أسرار داخل `localStorage`**.
   - **بروتوكول التبديل أو الخروج (`switchTenant` / `logout`):**
     1. إلغاء جميع الطلبات النشطة (`AbortController`).
     2. تفريغ ذاكرة SWR بالكامل (`cache.clear()`).
     3. إعادة تعيين جميع مخازن Zustand الخاصة بالمستأجر.
     4. إغلاق قنوات WebSocket المرتبطة بالمستأجر السابق.
     5. التوجيه عبر React Router إلى `/o/:newTenantSlug/...`.
4. **أمان المحتوى الغني والملفات:**
   - التحقق من مخطط JSON الخاص بـ `Lexical` على الخادم ورفض أي روابط `javascript:` أو حقن HTML خام.
   - رفع الملفات عبر Signed URLs قصيرة العمر إلى مسار معزول: `tenants/{tenantId}/uploads/{resourceId}`.

---

## 5. نظام اللغة والاتجاه (i18n, RTL & Bidirectionality)

- تحميل ملفات الترجمة المقسمة بالـ namespaces (`ar`, `en`) عبر `i18next`.
- مزامنة `<html lang={lng} dir={dir}>` وتوجيه `StyleX` / `Base UI` / `@lobehub/ui` تلقائياً.
- **قواعد خاصة بالمكوّنات المعقدة:**
  - **`@xyflow/react`:** تثبيت `dir="ltr"` على حاوية الـ Canvas فقط حتى تبقى الإحداثيات والتكبير/التصغير (Pan/Zoom) صحيحة رياضياً، بينما ترث بطاقات العُقد (Nodes) اتجاه اللغة الفعلي (`dir={i18n.dir()}`).
  - **`Lexical`:** تفعيل `dir="auto"` على مستوى الفقرات لدعم المحتوى العربي والإنجليزي المختلط بسلاسة.
  - **CSS:** استخدام الخصائص المنطقية فقط (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `marginInlineStart`, `paddingInlineEnd`).
- تنسيق التواريخ والأرقام عبر `Intl` + `date-fns` + `@date-fns/tz` بحسب المنطقة الزمنية لكل مؤسسة.

---

## 6. معايير الكود والتعليقات والاختبار (Coding, Comments & QA Standards)

```ts
// Standard English comments explain intent and security invariants, not syntax.

export type TenantId = string & { readonly __brand: 'TenantId' };
export type UserId = string & { readonly __brand: 'UserId' };

/**
 * Generates an isolated SWR key strictly scoped to the active tenant and user.
 * Ensures cached data can never bleed across organization boundaries.
 */
export function buildTenantSwrKey(
  tenantId: TenantId,
  userId: UserId,
  segments: readonly (string | number | boolean | null)[]
): readonly unknown[] {
  return ['t', tenantId, 'u', userId, ...segments] as const;
}
```

- **التسمية:** `PascalCase.tsx` للمكوّنات، `camelCase.ts` للـ hooks والأدوات، `kebab-case` للمجلدات، Named Exports كافتراضي.
- **معايير التعليقات:** باللغة الإنجليزية القياسية العالمية فقط (JSDoc للدوال العامة والعقود الأمنية، وتعليقات موجزة لتفسير القرارات غير البديهية).
- **اختبارات الجودة والعزل (Hard Gate):**
  - `node:test` + `node:assert/strict` للمنطق النقي.
  - اختبارات عزل المستأجرين (Cross-Tenant Negative Tests): إثبات أن المستخدم `A` في المؤسسة `1` لا يستطيع القراءة أو التعديل أو الحذف أو الإدراج في المؤسسة `2`.
  - فحص `tsc --noEmit` وبناء `vite build` النظيف بعد كل مرحلة.

---

## 7. خطة الترقية التدريجية الآمنة (Incremental Migration Roadmap)

نظراً لأن التطبيق الحالي يعمل بالفعل بواجهة **Axoz** نظيفة ومختبرة:

1. **المرحلة 1 — الأساس (Foundation):** تحديث React/React DOM إلى `19.3.1`، إعداد `i18next` (`ar`/`en` + RTL)، طبقة `shared/` والـ `Branded IDs`، وإعداد `react-router@8.5.5`.
2. **المرحلة 2 — طبقة الخادم والعزل (API & Multi-Tenancy):** إضافة `server.ts` مع `tRPC v11` + `Zod` + `SWR` + `tenantProcedure` + اختبارات العزل.
3. **المرحلة 3 — دمج أنظمة الواجهة (UI Layer Integration):** إعداد طبقات `@layer` وتكامل `Base UI` و`StyleX` و`@lobehub/ui` (Lazy) واستبدال الواجهات تباعاً حسب طلب المستخدم.
4. **المرحلة 4 — الوحدات التخصصية (Heavy Modules):** تحميل كسول (Code Split) لـ `Lexical`، `@xyflow/react`، `react-virtuoso`، ومكتبتَي DnD حسب كل شاشة.

---

## 8. سجل المراجعات (Review & Audit Log)

### المراجعة الأولى (Review Pass 1 — v1.0 ⟶ v1.1)

**المشكلات والثغرات المكتشفة التي تم إصلاحها:**
1. **تعارض طبقات CSS (`StyleX` + `@lobehub/ui` + `Tailwind v4`):** لم تكن v1.0 تحدد ترتيب `@layer` أو حدود الاستخدام ← تم تثبيت ترتيب الطبقات وحصر `@lobehub/ui` داخل `features/chat/`.
2. **ازدواجية مكتبتَي DnD (`@dnd-kit/react` و `Pragmatic DnD`):** لم يكن هناك توزيع مسؤوليات واضح ← تمت إضافة مصفوفة حسم صارمة تمنع خلط المحركين في نفس الحاوية.
3. **ثغرات `peerDependencies` الفعلية:** تم رصد حاجة `@base-ui/react` إلى `date-fns@^4` و`@date-fns/tz`، وحاجة `@lobehub/ui` إلى `motion` و`@splinetool/runtime` (مع التحميل الكسول)، وشرط `react >= 19.2.7` لـ `react-router@8.5.5` ← تم توثيقها بالكامل.
4. **ثغرات أمنية في تعدد المستأجرين:** نقص `localStorage` scoping، Rate Limiting، Audit Logging، Error Sanitization، تنقية `Lexical JSON`، ومسارات رفع الملفات ← تمت إضافتها جميعاً في القسم 4.
5. **استثناء RTL لـ `@xyflow/react` و `Lexical`:** إضافة قاعدة `dir="ltr"` لسطح الـ Canvas و`dir="auto"` للفقرات المختلطة.
6. **غياب خارطة الترحيل التدريجي:** تمت إضافة القسم 7 لدمج المعمارية دون كسر واجهة Axoz الحالية.

---

### المراجعة الثانية (Review Pass 2 — v1.1 ⟶ v2.0)

**تدقيق إضافي لنقاط الإنتاج والحالات الحدية:**
1. **عزل الأعطال (Feature-Level Error Boundaries):** يجب تغليف كل شاشة ثقيلة (`chat`, `library/Lexical`, `workflows/@xyflow`) بـ Error Boundary مستقل حتى لا يؤدي خطأ في وحدة واحدة إلى إسقاط مساحة العمل كاملة.
2. **ميزانية الأداء (Bundle Performance Budget):**
   - يُمنع استيراد `Lexical` أو `@xyflow/react` أو `@splinetool/runtime` بشكل متزامن داخل الحزمة الأساسية (Initial Entry Chunk).
   - استخدام `React.lazy()` + `Suspense` بمؤشرات تحميل مطابقة لهندسة الصفحة (Layout-Matched Skeletons).
3. **بيئة العرض المدمجة والكوكيز (iFrame & Cookie Policy):**
   - ضبط ملفات تعريف الجلسات لتعمل بأمان عبر `HttpOnly`, `Secure`, `SameSite=None` عند التشغيل داخل بيئات المعاينة المدمجة، وتجنّب `window.alert` / `window.open` تماماً.
4. **عزل المستأجر على مستوى قاعدة البيانات (Repository Guard):**
   - تغليف كل استعلام في `server/db/` داخل دالة تتطلب `tenantId` كمعامل إجباري أول (بالإضافة إلى تفعيل **Row-Level Security — RLS** عند ربط PostgreSQL/Cloud SQL لاحقاً).

---

## 9. قائمة تحقق اعتماد كل واجهة جديدة (Feature Definition of Done)

قبل تسليم أي واجهة جديدة في المراحل القادمة، يجب تحقق جميع البنود التالية:

- [ ] **حدود المعمارية:** الملفات منظمة داخل `features/<domain>/` ولا تخالف قاعدة اتجاه الاستيراد.
- [ ] **العزل الأمني:** جميع مفاتيح `SWR` والتخزين المحلي والاستعلامات مقيّدة بـ `tenantId` و`userId`.
- [ ] **اللغة والاتجاه:** جميع النصوص عبر `i18next` (`ar` + `en`)، والواجهة تعمل بسلاسة في `RTL` و`LTR` باستخدام الخصائص المنطقية فقط.
- [ ] **التنسيق:** احترام ترتيب `@layer` دون قواعد `!important` عشوائية ودون تداخل بين `StyleX` و`@lobehub/ui`.
- [ ] **السحب والإفلات:** التزام بمحرك واحد فقط داخل كل حاوية وفق المصفوفة المعتمدة.
- [ ] **الأداء والمرونة:** تحميل كسول للوحدات الثقيلة، Error Boundary، وحالات Loading / Empty / Error كاملة.
- [ ] **جودة الكود:** تعليقات إنجليزية قياسية توضّح السبب، `tsc --noEmit` بدون أخطاء، بناء `vite build` نظيف، ونجاح اختبارات `node:test`.

---

## 10. قرار الاعتماد النهائي (Final Sign-Off)

| البند | الحالة |
| :--- | :--- |
| التحقق من توفر إصدارات التقنيات و`peerDependencies` | **مكتمل (Verified)** |
| حسم تعارضات التنسيق والـ DnD والـ State Caching | **مكتمل (Resolved)** |
| معمارية عزل المستأجرين والمؤسسات (Multi-Tenancy) | **مكتمل (Approved)** |
| جاهزية `ar` (RTL) / `en` (LTR) والتعليقات الإنجليزية | **مكتمل (Approved)** |
| **الحالة النهائية للمنهجية** | **✅ معتمدة رسمياً (v2.0) — جاهزة لبدء تنفيذ الواجهات** |
