/**
 * @file src/features/memory/i18n.ts
 * @description Arabic (RTL) and English (LTR) translation resources for the Zinok Memory module.
 */

import i18n from 'i18next';

const memoryResources = {
  ar: {
    memoryModule: {
      breadcrumb: 'الذاكرة',
      backHome: 'العودة إلى الرئيسية',
      search: 'بحث',
      searchPlaceholder: 'ابحث بالكلمات المفتاحية أو الأوصاف...',
      switchLang: 'EN',
      help: 'المساعدة',
      settings: 'الإعدادات',
      close: 'إغلاق',
      cancel: 'إلغاء',
      delete: 'حذف',
      clearLayer: 'حذف ذكريات هذا القسم',
      clearConfirmTitle: 'مسح جميع الذكريات في هذا القسم؟',
      clearConfirmDesc: 'سيتم حذف {{count}} عنصر نهائياً من قسم {{section}}.',
      clearConfirmBtn: 'مسح الكل',
      requestAnalysis: 'طلب تحليل الذاكرة',
      noSearchResults: 'لا توجد ذكريات مطابقة لبحثك.',
      nav: {
        home: 'الرئيسية',
        identities: 'الهويات',
        preferences: 'التفضيلات',
        contexts: 'السياقات',
        activities: 'الأنشطة',
      },
      viewModes: {
        timeline: 'عرض زمني',
        grid: 'عرض شبكي',
        table: 'عرض قائمة',
      },
      empty: {
        description:
          'استرجاع الذاكرة عملية تدريجية. تفاعل في مزيد من المحادثات لإثراء المحتوى المتاح للتذكر. جرّب خوض حوارات أعمق مع الوكيل لالتقاط المعلومات القيمة وحفظها بدقة أفضل.',
        homeTitle: 'لا توجد ذكريات بعد',
        identitiesTitle: 'لا توجد ذكريات هوية متاحة',
        preferencesTitle: 'لا توجد ذكريات تفضيلات متاحة',
        activitiesTitle: 'لا توجد ذكريات أنشطة متاحة',
        contextsTitle: 'لا توجد سياقات بعد',
        contextsDesc:
          'المشاريع والأهداف والعلاقات والأحداث التي تذكرها في المحادثات يحصل كل منها على صفحة خاصة: أين وصلت الأمور، وما الخطوة التالية، وكيف وصلت إلى هنا.',
      },
      contextCategories: {
        projects: {
          title: 'المشاريع',
          example: 'نقل قاعدة معرفة، أو تأليف كتاب',
        },
        goals: {
          title: 'الأهداف',
          example: 'الحصول على 7 في IELTS، أو خسارة 5 كجم',
        },
        relationships: {
          title: 'العلاقات',
          example: 'فريق عملك، أو عائلتك',
        },
        events: {
          title: 'الأحداث',
          example: 'رحلة سفر، أو مقابلة عمل',
        },
        other: {
          title: 'أخرى',
          example: 'أي موضوع آخر تعود إليه باستمرار',
        },
      },
      dialog: {
        title: 'تحليل المحادثات لتوليد الذكريات',
        description:
          'بشكل افتراضي سيقوم Zinok بتحليل جميع المحادثات غير المعالجة. يمكنك اختيار نطاق زمني محدد للتحليل بشكل اختياري.',
        startDate: 'تاريخ البداية',
        endDate: 'تاريخ النهاية',
        clearRange: 'مسح النطاق',
        noRangeHint: 'لم يتم تحديد نطاق؛ سيتم تحليل جميع المحادثات.',
        selectedRangeHint: 'سيتم تحليل المحادثات ضمن النطاق: {{range}}',
        invalidRange: 'يجب أن يكون تاريخ البداية قبل تاريخ النهاية أو مساوياً له.',
        submit: 'طلب تحليل الذاكرة',
      },
      toasts: {
        analyzedAdded: 'تم تحليل {{conversations}} محادثة وإضافة {{count}} ذاكرة جديدة.',
        analyzedNoNew: 'تم فحص {{conversations}} محادثة ولم تُستخرج ذكريات جديدة.',
        analyzedEmpty: 'لا توجد محادثات غير معالجة في هذا النطاق بعد.',
        clearedLayer: 'تم مسح ذكريات قسم {{section}}.',
        deletedItem: 'تم حذف العنصر من الذاكرة.',
      },
    },
  },
  en: {
    memoryModule: {
      breadcrumb: 'Memory',
      backHome: 'Back to Home',
      search: 'Search',
      searchPlaceholder: 'Search memory keywords or descriptions...',
      switchLang: 'ع',
      help: 'Help',
      settings: 'Settings',
      close: 'Close',
      cancel: 'Cancel',
      delete: 'Delete',
      clearLayer: 'Clear memories in this section',
      clearConfirmTitle: 'Clear all memories in this section?',
      clearConfirmDesc: 'This will permanently delete {{count}} item(s) from {{section}}.',
      clearConfirmBtn: 'Clear all',
      requestAnalysis: 'Request memory analysis',
      noSearchResults: 'No memories match your search.',
      nav: {
        home: 'Home',
        identities: 'Identities',
        preferences: 'Preferences',
        contexts: 'Contexts',
        activities: 'Activities',
      },
      viewModes: {
        timeline: 'Timeline view',
        grid: 'Grid view',
        table: 'List view',
      },
      empty: {
        description:
          'Memory retrieval is a gradual process. Please engage in more conversations to enrich the content available for recall. Try having deeper interactions with the agent to better capture and store valuable information.',
        homeTitle: 'No memories yet',
        identitiesTitle: 'No identity memories available',
        preferencesTitle: 'No preference memories available',
        activitiesTitle: 'No activity memories available',
        contextsTitle: 'No contexts yet',
        contextsDesc:
          'Projects, goals, relationships and events you mention in conversations each get a page: where things stand, what is next, and how they got here.',
      },
      contextCategories: {
        projects: {
          title: 'Projects',
          example: 'A knowledge base migration, writing a book',
        },
        goals: {
          title: 'Goals',
          example: 'Score 7 on IELTS, lose 5 kg',
        },
        relationships: {
          title: 'Relationships',
          example: 'Your team, your family',
        },
        events: {
          title: 'Events',
          example: 'A trip, a job interview',
        },
        other: {
          title: 'Other',
          example: 'Anything else you keep coming back to',
        },
      },
      dialog: {
        title: 'Analyze conversations to generate memories',
        description:
          "By default Zinok will analyze all unprocessed conversations. It's optional to select a date range to analyze.",
        startDate: 'Start date',
        endDate: 'End date',
        clearRange: 'Clear range',
        noRangeHint: 'No range selected; all conversations will be analyzed.',
        selectedRangeHint: 'Analyzing conversations in range: {{range}}',
        invalidRange: 'Start date must be on or before end date.',
        submit: 'Request memory analysis',
      },
      toasts: {
        analyzedAdded: 'Analyzed {{conversations}} conversation(s) and added {{count}} new memory item(s).',
        analyzedNoNew: 'Checked {{conversations}} conversation(s); no new memories found.',
        analyzedEmpty: 'No unprocessed conversations found in this range.',
        clearedLayer: 'Cleared {{section}} memories.',
        deletedItem: 'Removed item from memory.',
      },
    },
  },
};

for (const [lng, bundle] of Object.entries(memoryResources)) {
  if (!i18n.hasResourceBundle(lng, 'translation')) {
    i18n.addResourceBundle(lng, 'translation', bundle, true, true);
  } else {
    i18n.addResourceBundle(lng, 'translation', bundle, true, true);
  }
}

export {};
