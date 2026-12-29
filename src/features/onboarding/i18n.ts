import type { EffectiveLocale, InterestId, LanguagePreference, ThemeMode } from './types';

export interface OnboardingCopy {
  brandName: string;
  header: {
    followSystem: string;
    languageLabel: Record<LanguagePreference, string>;
    languageAria: string;
    themeAria: string;
    themeLabel: Record<ThemeMode, string>;
  };
  common: {
    back: string;
    next: string;
    continueCount: (count: number) => string;
    skipForNow: string;
    close: string;
  };
  welcome: {
    title: string;
    subtitle: string;
    features: Array<{
      id: 'create' | 'collaborate' | 'evolve';
      title: string;
      description: string;
    }>;
    privacySummary: string;
    telemetryLabel: string;
    cta: string;
    footnotePrefix: string;
    termsLink: string;
    footnoteAnd: string;
    privacyLink: string;
    footnoteSuffix: string;
  };
  language: {
    title: string;
    helper: string;
    nextAria: string;
    options: Record<LanguagePreference, string>;
  };
  name: {
    title: string;
    placeholder: string;
    submitAria: string;
    errorEmpty: string;
    errorTooLong: string;
  };
  interests: {
    title: string;
    subtitle: string;
    items: Record<InterestId, string>;
  };
  templates: {
    title: string;
    subtitle: string;
    filterRecommended: string;
    filterAll: string;
    recommendedTag: string;
    emptyRecommended: string;
    showAllButton: string;
    selectedAria: (name: string, selected: boolean) => string;
  };
  policies: {
    termsTitle: string;
    termsBody: string[];
    privacyTitle: string;
    privacyBody: string[];
  };
}

export const ONBOARDING_COPY: Record<EffectiveLocale, OnboardingCopy> = {
  ar: {
    brandName: 'Zinok',
    header: {
      followSystem: 'تلقائي مع النظام',
      languageLabel: {
        auto: 'النظام · العربية',
        ar: 'العربية',
        en: 'English',
      },
      languageAria: 'تغيير اللغة',
      themeAria: 'تبديل المظهر',
      themeLabel: {
        system: 'مظهر النظام',
        light: 'فاتح',
        dark: 'داكن',
      },
    },
    common: {
      back: 'رجوع',
      next: 'التالي',
      continueCount: (count) => `متابعة (${count})`,
      skipForNow: 'تخطي الآن',
      close: 'إغلاق',
    },
    welcome: {
      title: 'مرحباً بك، أنا Zinok',
      subtitle: 'مساعدك الذكي لتنظيم الوكلاء، بناء المهام، وإدارة مساحة عملك بوضوح.',
      features: [
        {
          id: 'create',
          title: 'أنشئ · حوّل الإلهام إلى واقع',
          description: 'من الفكرة إلى التنفيذ مباشرة. صِف ما تحتاجه وسيكون وكيلك جاهزاً.',
        },
        {
          id: 'collaborate',
          title: 'تعاون · تطوّر مع الذكاء',
          description: 'يعمل فريقك والوكلاء معاً في مساحة واحدة هادئة تتدفق فيها الإنتاجية بطبيعية.',
        },
        {
          id: 'evolve',
          title: 'تطوّر · كلما استخدمتني فهمتك أكثر',
          description: 'كل تفاعل يساعدني على فهم أسلوبك وتفضيلاتك بدقة أكبر في الاستيعاب لا الرد فقط.',
        },
      ],
      privacySummary:
        'يمكنك اختيار مشاركة بيانات استخدام مجهولة لتحسين التجربة باستمرار، ويمكنك تغيير هذا التفضيل في أي وقت من الإعدادات.',
      telemetryLabel: 'لنطوّر Zinok معاً ببيانات استخدام مجهولة',
      cta: 'لنبدأ الآن',
      footnotePrefix: 'جميع البيانات المحفوظة تبقى محلية ومحمية داخل مساحة عملك. بالمتابعة فأنت توافق على ',
      termsLink: 'الشروط والأحكام',
      footnoteAnd: ' و',
      privacyLink: 'سياسة الخصوصية',
      footnoteSuffix: '.',
    },
    language: {
      title: 'ما اللغة التي تفضل أن نتواصل بها؟',
      helper: 'اختر اللغة المناسبة للواجهة وردود الوكلاء. يمكنك تعديلها لاحقاً من الإعدادات.',
      nextAria: 'تأكيد اللغة والمتابعة',
      options: {
        auto: 'تلقائي حسب النظام',
        ar: 'العربية',
        en: 'English',
      },
    },
    name: {
      title: 'بالمناسبة، بماذا تحب أن أناديك؟',
      placeholder: 'اكتب اسمك أو لقبك...',
      submitAria: 'حفظ الاسم والمتابعة',
      errorEmpty: 'يرجى إدخال اسمك للمتابعة.',
      errorTooLong: 'يرجى اختيار اسم لا يتجاوز 60 حرفاً.',
    },
    interests: {
      title: 'ما المجالات التي تهمك؟',
      subtitle: 'اختر مجالاً واحداً أو أكثر لنرشّح لك الوكلاء الأنسب لعملك.',
      items: {
        content_creation: 'صناعة المحتوى',
        programming: 'البرمجة والتطوير',
        design: 'التصميم والإبداع',
        learning: 'التعلّم والأبحاث',
        business: 'الأعمال والاستراتيجية',
        marketing: 'التسويق والنمو',
        product: 'المنتج والإدارة',
        sales: 'المبيعات وخدمة العملاء',
        operations: 'العمليات والتنظيم',
        people_hr: 'الموارد البشرية والفرق',
        finance_legal: 'المالية والقانون',
        creator_economy: 'اقتصاد الصنّاع',
        investing: 'الاستثمار والتمويل',
        family: 'العائلة والتربية',
        health: 'الصحة والعادات',
        hobbies: 'الهوايات والثقافة',
        personal_life: 'الحياة الشخصية',
        other: 'مجالات أخرى',
      },
    },
    templates: {
      title: 'لنضف بعض الوكلاء إلى قائمتك',
      subtitle: 'اختر الوكلاء الجاهزين للبدء الآن — ويمكنك استكشاف المزيد لاحقاً في أي وقت.',
      filterRecommended: 'الموصى به لك',
      filterAll: 'جميع القوالب',
      recommendedTag: 'مناسب لاهتماماتك',
      emptyRecommended: 'لا توجد قوالب مطابقة لاختيارك الحالي، يمكنك عرض جميع القوالب.',
      showAllButton: 'عرض جميع القوالب',
      selectedAria: (name, selected) =>
        selected ? `إزالة اختيار الوكيل ${name}` : `اختيار الوكيل ${name}`,
    },
    policies: {
      termsTitle: 'الشروط والأحكام',
      termsBody: [
        'تتيح لك مساحة عمل Zinok تنظيم الوكلاء والمهام والمستندات والمهارات محلياً داخل متصفحك.',
        'أنت تحتفظ بالملكية الكاملة لجميع المحتويات والمحادثات والقوالب التي تنشئها داخل المساحة.',
        'يمكنك إعادة ضبط البيانات المحلية أو تغيير إعدادات التفضيل في أي وقت من لوحة الإعدادات.',
      ],
      privacyTitle: 'سياسة الخصوصية',
      privacyBody: [
        'تُحفظ إعدادات الإعداد الأولي واسمك المعروض والوكلاء المختارون محلياً على جهازك فقط.',
        'خيار تحسين التجربة اختياري بالكامل ولا يرسل أي محتوى شخصي أو رسائل أو مستندات.',
        'يمكنك تفعيل أو إيقاف تفضيلات الخصوصية في أي وقت دون التأثير على عمل مساحة العمل.',
      ],
    },
  },
  en: {
    brandName: 'Zinok',
    header: {
      followSystem: 'Follow system',
      languageLabel: {
        auto: 'Follow system · English',
        ar: 'العربية',
        en: 'English',
      },
      languageAria: 'Change language',
      themeAria: 'Toggle theme',
      themeLabel: {
        system: 'System theme',
        light: 'Light',
        dark: 'Dark',
      },
    },
    common: {
      back: 'Back',
      next: 'Next',
      continueCount: (count) => `Continue (${count})`,
      skipForNow: 'Skip for now',
      close: 'Close',
    },
    welcome: {
      title: "Hey there, I'm Zinok",
      subtitle: 'Your agent concierge—here to help you think, create, and manage agents and groups.',
      features: [
        {
          id: 'create',
          title: 'Create · Turn inspiration into reality',
          description: 'From idea to action. Just think it, and your agent is born.',
        },
        {
          id: 'collaborate',
          title: 'Collaborate · Evolve with intelligence',
          description: 'Here, people and agents work, learn, and evolve together—letting productivity flow naturally.',
        },
        {
          id: 'evolve',
          title: 'Evolve · The more you use, the better I know you',
          description: 'Every interaction helps me understand you better—not just in response, but in comprehension.',
        },
      ],
      privacySummary:
        'We use anonymized preferences to continuously improve the experience. You can change this anytime in your privacy preferences.',
      telemetryLabel: "Let's make Zinok even better together",
      cta: "Let's get started",
      footnotePrefix:
        'All preferences stay protected locally inside your workspace. By continuing, you confirm that you understand and agree to the ',
      termsLink: 'Terms and Conditions',
      footnoteAnd: ' and ',
      privacyLink: 'Privacy Policy',
      footnoteSuffix: '.',
    },
    language: {
      title: 'Which language should we use to communicate?',
      helper: 'Choose a language if you want replies in that language. You can change this later in Settings.',
      nextAria: 'Confirm language and continue',
      options: {
        auto: 'Automatic',
        ar: 'العربية',
        en: 'English',
      },
    },
    name: {
      title: 'By the way, what should I call you?',
      placeholder: 'Enter your name...',
      submitAria: 'Save name and continue',
      errorEmpty: 'Please enter a name to continue.',
      errorTooLong: 'Please keep your name under 60 characters.',
    },
    interests: {
      title: "What areas you're interested in?",
      subtitle: 'Pick a few areas so we can recommend the most relevant starter agents.',
      items: {
        content_creation: 'Content creation',
        programming: 'Programming & development',
        design: 'Design & creativity',
        learning: 'Learning & research',
        business: 'Business & strategy',
        marketing: 'Marketing & promotion',
        product: 'Product & management',
        sales: 'Sales & customer relations',
        operations: 'Operations & admin',
        people_hr: 'People & HR',
        finance_legal: 'Finance & legal',
        creator_economy: 'Creator economy',
        investing: 'Investing & finance',
        family: 'Family & parenting',
        health: 'Health & habits',
        hobbies: 'Hobbies & culture',
        personal_life: 'Personal life',
        other: 'Other fields',
      },
    },
    templates: {
      title: "Let's add a few agents to your list",
      subtitle: 'Add a few to your agent list now — discover more anytime later.',
      filterRecommended: 'Recommended',
      filterAll: 'All templates',
      recommendedTag: 'Matches your interests',
      emptyRecommended: 'No templates matched your current selection yet.',
      showAllButton: 'Show all templates',
      selectedAria: (name, selected) =>
        selected ? `Remove ${name} from selection` : `Select ${name}`,
    },
    policies: {
      termsTitle: 'Terms and Conditions',
      termsBody: [
        'Zinok stores your workspace agents, preferences, tasks, and documents locally in your browser.',
        'You keep full ownership over every prompt, note, agent configuration, and conversation you create.',
        'You can update these settings or reset local workspace data anytime from the Settings panel.',
      ],
      privacyTitle: 'Privacy Policy',
      privacyBody: [
        'Your onboarding choices, display name, and selected starter agents are saved locally on your device.',
        'The optional experience-improvement toggle never shares your personal notes, files, or messages.',
        'You can switch privacy preferences on or off whenever you like.',
      ],
    },
  },
};
