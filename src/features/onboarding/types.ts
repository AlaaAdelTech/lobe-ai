export type OnboardingStep =
  | 'welcome'
  | 'language'
  | 'name'
  | 'interests'
  | 'templates';

export type LanguagePreference = 'auto' | 'ar' | 'en';
export type EffectiveLocale = 'ar' | 'en';
export type ThemeMode = 'system' | 'light' | 'dark';

export type InterestId =
  | 'content_creation'
  | 'programming'
  | 'design'
  | 'learning'
  | 'business'
  | 'marketing'
  | 'product'
  | 'sales'
  | 'operations'
  | 'people_hr'
  | 'finance_legal'
  | 'creator_economy'
  | 'investing'
  | 'family'
  | 'health'
  | 'hobbies'
  | 'personal_life'
  | 'other';

export interface InterestOption {
  id: InterestId;
  icon:
    | 'pen'
    | 'code'
    | 'palette'
    | 'graduation'
    | 'trending'
    | 'percent'
    | 'target'
    | 'handshake'
    | 'settings'
    | 'users'
    | 'scale'
    | 'camera'
    | 'chart'
    | 'smile'
    | 'heart'
    | 'compass'
    | 'home'
    | 'briefcase';
}

export interface OnboardingAgentTemplate {
  id: string;
  color: string;
  defaultModelId: string;
  interests: InterestId[];
  name: Record<EffectiveLocale, string>;
  role: Record<EffectiveLocale, string>;
  description: Record<EffectiveLocale, string>;
  instructions: Record<EffectiveLocale, string>;
  greetingHint: Record<EffectiveLocale, string>;
}

export interface OnboardingCompletionPayload {
  displayName: string;
  preferredLanguage: LanguagePreference;
  themeMode: ThemeMode;
  telemetryOptIn: boolean;
  interests: InterestId[];
  selectedTemplateIds: string[];
}
