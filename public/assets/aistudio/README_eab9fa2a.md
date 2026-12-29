# المهام والأهداف (Tasks & Goals)

**Tasks & Goals** · [← الفهرس الرئيسي](../README.md) · [المعرض التفاعلي](../index.html)

صفحة /tasks: قائمة المهام، التصفية وخيارات العرض، مُنشئ المهام (الأولوية، التصنيفات، المشروع، الوكيل) وإنشاء مهمة، تفاصيل المهمة، الأهداف (Overview، إنشاء هدف، تفاصيل الهدف)، المهام المجدولة والتقويم وإنشاء مهمة مجدولة، وقوالب المهام.

عدد المجلدات: **17** · عدد الصور: **35**

| # | العنصر | الوصف | الصور | المسار |
|---|--------|-------|-------|--------|
| 1 | [صفحة المهام — نظرة عامة](00-tasks-overview/README.md) | صفحة Tasks and goals عندما توجد مهام: تبويبات Tasks / Goals / Scheduled، أيقونات البحث والتصفية وخيارات العرض واللوحة، ومجموعة المهام «Pending review… | 1 | `/tasks` |
| 2 | [زر Add filter (تصفية المهام)](01-task-list-filter/README.md) | زر التصفية أعلى يمين صفحة المهام يفتح قائمة حقول الفلترة: Status، Priority، Agent، Assignee، Creator، Project، Label، Dates. | 2 | `/tasks` |
| 3 | [خيارات عرض قائمة المهام](02-task-list-view-options/README.md) | زر خيارات العرض أعلى يمين صفحة المهام: List / Board، Grouping (Status)، Sub-grouping، Ordering (Updated at)، Completed & canceled، Show archived، Sho… | 2 | `/tasks` |
| 4 | [مربع إنشاء مهمة جديدة](03-task-composer/README.md) | مربع «What should we tackle today?» في صفحة مهام الوكيل (Atlas Researcher) قبل وجود أي مهمة: حقل التعليمات، شريط الخيارات (No priority، Labels، Proje… | 1 | `/agent/agt_TNd24HbwHVrs/tasks` |
| 5 | [قائمة الأولوية (Priority)](04-task-priority/README.md) | زر «No priority» في مربع إنشاء المهمة يفتح قائمة الأولويات: No priority، Urgent (1)، High (2)، Normal (3)، Low (4). | 2 | `/agent/agt_TNd24HbwHVrs/tasks` |
| 6 | [قائمة التصنيفات (Labels)](05-task-labels/README.md) | زر Labels يفتح نافذة التصنيفات؛ عند عدم وجود تصنيفات تظهر «No labels yet. Type a name to create one.» مع حقل لكتابة اسم تصنيف جديد وإنشائه. | 2 | `/agent/agt_TNd24HbwHVrs/tasks` |
| 7 | [قائمة المشاريع (Project)](06-task-project/README.md) | زر Project يفتح قائمة اختيار المشروع: «No project» ثم «No projects yet» عند عدم وجود مشاريع. | 2 | `/agent/agt_TNd24HbwHVrs/tasks` |
| 8 | [قائمة الوكيل المسؤول](07-task-agent/README.md) | زر الوكيل (Atlas Researcher) يفتح قائمة تعيين المهمة: Unassigned، Lobe AI، Atlas Researcher، Atlas Helper. | 2 | `/agent/agt_TNd24HbwHVrs/tasks` |
| 9 | [إنشاء مهمة من مربع الكتابة](08-create-task-from-composer/README.md) | كتابة عنوان المهمة في الحقل ثم النقر على Create task؛ بعد الإنشاء ينتقل التطبيق إلى صفحة تفاصيل المهمة الجديدة. | 2 | `/agent/agt_TNd24HbwHVrs/tasks` |
| 10 | [تفاصيل المهمة (Task detail)](09-task-detail/README.md) | صفحة تفاصيل المهمة T-2: «Part of goal»، الحالة (Pending review)، الخصائص (Priority، Assignee، Set schedule)، Execution (Agent، النموذج)، Labels، Proj… | 3 | `/tasks` |
| 11 | [صفحة الأهداف — نظرة عامة](10-goals-overview/README.md) | تبويب Goals في Tasks and goals بعد وجود هدف: زر Create goal، قائمة Goal list (1)، فلاتر agents والحالة (All / Needs you / In progress / Completed / A… | 2 | `/tasks` |
| 12 | [إنشاء هدف جديد](11-create-goal/README.md) | زر Create goal يفتح نافذة «What goal do you expect to achieve?»: حقل نصي لوصف النتيجة، وزرّي Start blank وNext؛ بعد Next تظهر خطوة معايير القبول (Acc… | 4 | `/goals` |
| 13 | [تفاصيل الهدف (Goal detail)](12-goal-detail/README.md) | صفحة الهدف: الحالة (Not dispatched)، الهدف، Acceptance standard ومعيار C1، Deliverables (Nothing delivered yet)، وسجل Activity (إنشاء المهمة، فشل الم… | 2 | `/goals` |
| 14 | [المهام المجدولة — نظرة عامة](13-scheduled-overview/README.md) | تبويب Scheduled: مفتاح List / Calendar، جدول المهام المجدولة (Task، Frequency، Next run، Recent runs، Assignee) مع المهمة T-1 «Morning ritual» (Daily… | 1 | `/tasks?collection=scheduled` |
| 15 | [عرض التقويم للمهام المجدولة](14-scheduled-calendar/README.md) | زر Calendar يعرض التقويم الشهري (December 2026) مع المنطقة الزمنية Africa/Cairo (UTC+02:00)، زر Today، وأحداث «Morning ritual» في السابعة صباحاً عبر… | 2 | `/tasks?collection=scheduled` |
| 16 | [إنشاء مهمة مجدولة](15-create-scheduled/README.md) | زر الإضافة (+) أعلى يمين صفحة Scheduled يفتح نافذة إنشاء مهمة مجدولة: حقل Task title وتعليمات، التكرار (Daily at 09:00)، الأولوية، Labels، Project، A… | 3 | `/tasks?collection=scheduled` |
| 17 | [قوالب المهام الجاهزة](16-task-templates/README.md) | قسم «Templates picked for you» في صفحة مهام الوكيل: بطاقات قوالب جاهزة (Morning ritual، Industry research weekly، Sunday reflection، ...) وزر Add tas… | 2 | `/agent/agt_j9fR1lDsv2ac/tasks` |

---

[← الفهرس الرئيسي](../README.md)
