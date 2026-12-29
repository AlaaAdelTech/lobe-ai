import type { EffectiveLocale } from '../onboarding/types';
import type { AuthErrorCode } from './types';

export interface AuthCopy {
  signInEmail: {
    titleLine1: string;
    titleLine2: string;
    googleButton: string;
    googleLoading: string;
    orDivider: string;
    emailPlaceholder: string;
    emailLabel: string;
    termsPrefix: string;
    termsLink: string;
    termsAnd: string;
    privacyLink: string;
    nextButton: string;
    noAccount: string;
    signUpLink: string;
  };
  signInPassword: {
    title: string;
    passwordPlaceholder: string;
    passwordLabel: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    signInButton: string;
    forgotPassword: string;
    backToEmail: string;
  };
  signUp: {
    title: string;
    emailPlaceholder: string;
    emailLabel: string;
    passwordPlaceholder: string;
    passwordLabel: string;
    confirmPasswordPlaceholder: string;
    confirmPasswordLabel: string;
    submitButton: string;
    hasAccount: string;
    signInLink: string;
  };
  forgotPassword: {
    title: string;
    subtitle: string;
    emailPlaceholder: string;
    newPasswordPlaceholder: string;
    confirmPasswordPlaceholder: string;
    submitButton: string;
    successMessage: string;
    backToSignIn: string;
  };
  footer: {
    termsOfService: string;
    privacyPolicy: string;
    closeAria: string;
    closeLabel: string;
    returnToWorkspace: string;
  };
  errors: Record<AuthErrorCode, string>;
  policies: {
    termsTitle: string;
    termsBody: string[];
    privacyTitle: string;
    privacyBody: string[];
  };
}

export const AUTH_COPY: Record<EffectiveLocale, AuthCopy> = {
  ar: {
    signInEmail: {
      titleLine1: 'سجّل دخولك أو أنشئ',
      titleLine2: 'حسابك في Zinok',
      googleButton: 'المتابعة باستخدام Google',
      googleLoading: 'جاري الاتصال بحساب Google...',
      orDivider: 'أو',
      emailPlaceholder: 'أدخل بريدك الإلكتروني أو اسم المستخدم',
      emailLabel: 'البريد الإلكتروني أو اسم المستخدم',
      termsPrefix: 'قرأت وأوافق على ',
      termsLink: 'الشروط والأحكام',
      termsAnd: ' و',
      privacyLink: 'سياسة الخصوصية',
      nextButton: 'التالي',
      noAccount: 'ليس لديك حساب؟',
      signUpLink: 'أنشئ حساباً الآن',
    },
    signInPassword: {
      title: 'أدخل كلمة المرور',
      passwordPlaceholder: 'أدخل كلمة المرور',
      passwordLabel: 'كلمة المرور',
      showPasswordAria: 'إظهار كلمة المرور',
      hidePasswordAria: 'إخفاء كلمة المرور',
      signInButton: 'تسجيل الدخول',
      forgotPassword: 'نسيت كلمة المرور؟',
      backToEmail: 'العودة لتغيير البريد الإلكتروني',
    },
    signUp: {
      title: 'إنشاء حساب Zinok جديد',
      emailPlaceholder: 'أدخل بريدك الإلكتروني',
      emailLabel: 'البريد الإلكتروني',
      passwordPlaceholder: 'أدخل كلمة المرور (8 أحرف على الأقل)',
      passwordLabel: 'كلمة المرور',
      confirmPasswordPlaceholder: 'أعد إدخال كلمة المرور',
      confirmPasswordLabel: 'تأكيد كلمة المرور',
      submitButton: 'إنشاء الحساب',
      hasAccount: 'لديك حساب بالفعل؟',
      signInLink: 'سجّل دخولك الآن',
    },
    forgotPassword: {
      title: 'إعادة تعيين كلمة المرور',
      subtitle: 'أدخل بريدك الإلكتروني المسجّل محلياً وحدد كلمة مرور جديدة.',
      emailPlaceholder: 'البريد الإلكتروني المسجّل',
      newPasswordPlaceholder: 'كلمة المرور الجديدة (8 أحرف على الأقل)',
      confirmPasswordPlaceholder: 'تأكيد كلمة المرور الجديدة',
      submitButton: 'تحديث كلمة المرور',
      successMessage: 'تم تحديث كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.',
      backToSignIn: 'العودة إلى تسجيل الدخول',
    },
    footer: {
      termsOfService: 'شروط الخدمة',
      privacyPolicy: 'سياسة الخصوصية',
      closeAria: 'إغلاق نافذة المصادقة',
      closeLabel: 'العودة للمساحة',
      returnToWorkspace: 'إغلاق',
    },
    errors: {
      email_required: 'يرجى إدخال البريد الإلكتروني أو اسم المستخدم.',
      email_invalid: 'يرجى إدخال بريد إلكتروني أو اسم مستخدم صحيح.',
      terms_required: 'يرجى الموافقة على الشروط والأحكام وسياسة الخصوصية للمتابعة.',
      password_required: 'يرجى إدخال كلمة المرور.',
      password_too_short: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.',
      password_mismatch: 'كلمتا المرور غير متطابقتين.',
      account_exists: 'هذا البريد الإلكتروني مسجّل بالفعل. جرّب تسجيل الدخول.',
      account_not_found: 'لا يوجد حساب مطابق لهذا البريد. يمكنك إنشاء حساب جديد الآن.',
      wrong_credentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      google_popup_closed: 'تم إغلاق نافذة تسجيل الدخول بحساب Google قبل إتمام العملية.',
      google_popup_blocked:
        'حظر المتصفح نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.',
      google_unauthorized_domain:
        'هذا النطاق غير مصرّح له حالياً لتسجيل الدخول بحساب Google. يرجى التحقق من النطاقات المصرح بها.',
      google_provider_disabled:
        'تسجيل الدخول عبر Google غير مفعّل في إعدادات المشروع حالياً.',
      google_sign_in_failed:
        'تعذّر إتمام تسجيل الدخول بحساب Google حالياً. يرجى المحاولة مرة أخرى.',
    },
    policies: {
      termsTitle: 'شروط الخدمة',
      termsBody: [
        'يوفّر لك حساب Zinok المحلي تجربة مخصصة لحفظ تفضيلاتك وإعدادات الوكلاء داخل جهازك.',
        'يتم حفظ بيانات الاعتماد بصيغة مشفّرة (SHA-256 مملّحة) دون تخزين كلمات المرور كنص واضح.',
        'يمكنك حذف البيانات أو تسجيل الخروج في أي وقت من قائمة الحساب أو الإعدادات.',
      ],
      privacyTitle: 'سياسة الخصوصية',
      privacyBody: [
        'تبقى جميع بيانات الحساب والمحادثات والمستندات مخزّنة محلياً على متصفحك فقط.',
        'لا تتم مشاركة بريدك الإلكتروني أو بيانات الدخول مع أي طرف خارجي.',
        'يمكنك تعديل اسمك المعروض ومظهر الواجهة واللغة بحرية في أي وقت.',
      ],
    },
  },
  en: {
    signInEmail: {
      titleLine1: 'Sign up or sign in to your',
      titleLine2: 'Zinok account',
      googleButton: 'Continue with Google',
      googleLoading: 'Connecting to Google...',
      orDivider: 'OR',
      emailPlaceholder: 'Enter your email or username',
      emailLabel: 'Email or username',
      termsPrefix: 'I have read and agree to the ',
      termsLink: 'Terms and Conditions',
      termsAnd: ' and ',
      privacyLink: 'Privacy Policy',
      nextButton: 'Next',
      noAccount: "Don't have an account?",
      signUpLink: 'Sign up now',
    },
    signInPassword: {
      title: 'Enter your password',
      passwordPlaceholder: 'Enter your password',
      passwordLabel: 'Password',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      signInButton: 'Sign in',
      forgotPassword: 'Forgot password?',
      backToEmail: 'Back to change email',
    },
    signUp: {
      title: 'Create a Zinok account',
      emailPlaceholder: 'Enter your email address',
      emailLabel: 'Email address',
      passwordPlaceholder: 'Enter your password',
      passwordLabel: 'Password',
      confirmPasswordPlaceholder: 'Confirm your password',
      confirmPasswordLabel: 'Confirm password',
      submitButton: 'Sign up',
      hasAccount: 'Already have an account?',
      signInLink: 'Sign in now',
    },
    forgotPassword: {
      title: 'Reset your password',
      subtitle: 'Enter your registered email and choose a new password.',
      emailPlaceholder: 'Registered email address',
      newPasswordPlaceholder: 'New password (at least 8 characters)',
      confirmPasswordPlaceholder: 'Confirm new password',
      submitButton: 'Update password',
      successMessage: 'Password updated successfully. You can sign in now.',
      backToSignIn: 'Back to sign in',
    },
    footer: {
      termsOfService: 'Terms of Service',
      privacyPolicy: 'Privacy Policy',
      closeAria: 'Close authentication',
      closeLabel: 'Back to workspace',
      returnToWorkspace: 'Close',
    },
    errors: {
      email_required: 'Please enter your email or username.',
      email_invalid: 'Please enter a valid email address or username.',
      terms_required: 'Please accept the Terms and Conditions and Privacy Policy to continue.',
      password_required: 'Please enter your password.',
      password_too_short: 'Password must be at least 8 characters long.',
      password_mismatch: 'Passwords do not match.',
      account_exists: 'An account with this email already exists. Try signing in.',
      account_not_found: 'No account found for this email. You can create one now.',
      wrong_credentials: 'Incorrect email or password.',
      google_popup_closed: 'Google sign-in popup was closed before completing.',
      google_popup_blocked:
        'Your browser blocked the sign-in popup. Please allow pop-ups and try again.',
      google_unauthorized_domain:
        'This domain is not yet authorized for Google sign-in. Please check authorized domains.',
      google_provider_disabled:
        'Google sign-in is not enabled in the authentication settings yet.',
      google_sign_in_failed:
        'Could not complete Google sign-in right now. Please try again.',
    },
    policies: {
      termsTitle: 'Terms of Service',
      termsBody: [
        'Your Zinok workspace account keeps your preferences, display name, and agent setup saved locally.',
        'Passwords are stored strictly as salted SHA-256 digests and never in plain text.',
        'You can sign out or reset local data anytime from the account menu or Settings.',
      ],
      privacyTitle: 'Privacy Policy',
      privacyBody: [
        'Your account profile, conversations, and files remain stored locally in your browser.',
        'Your email and sign-in details are never shared with any external service.',
        'You can update your name, language, and theme preferences whenever you want.',
      ],
    },
  },
};
