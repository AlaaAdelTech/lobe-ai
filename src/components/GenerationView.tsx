import { useState } from 'react';
import { ArrowUpRight, Film, Image as ImageIcon, Sparkles } from 'lucide-react';
import { DEFAULT_MODELS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import { cn } from '../utils/cn';

type GenerationMode = 'image' | 'video';

const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3'] as const;

const COPY = {
  ar: {
    title: 'استوديو التوليد',
    subtitle: 'جهّز وصف الصورة أو الفيديو واختر النموذج والأبعاد ثم أرسله مباشرة إلى المحادثة.',
    imageTab: 'صورة',
    videoTab: 'فيديو',
    modelLabel: 'النموذج',
    ratioLabel: 'الأبعاد',
    promptLabel: 'الوصف الإبداعي',
    promptPlaceholderImage: 'صف المشهد، الإضاءة، الأسلوب الفني، والتفاصيل المطلوبة...',
    promptPlaceholderVideo: 'صف حركة الكاميرا، المشهد الزمني، الإيقاع، والأجواء البصرية...',
    sendButton: 'إرسال إلى المحادثة',
    templatesTitle: 'أمثلة سريعة',
    imageTemplates: [
      'غلاف منتج رقمي بسيط بإضاءة طبيعية دافئة وخلفية محايدة هادئة.',
      'أيقونة ثلاثية الأبعاد ناعمة لتطبيق إنتاجية بدرجات البرتقالي والأبيض.',
      'لقطة معمارية حديثة لمساحة عمل مشمسة مع نباتات خضراء هادئة.',
    ],
    videoTemplates: [
      'لقطة انتقالية سلسة مدتها 8 ثوانٍ تستعرض واجهة تطبيق على مكتب هادئ.',
      'حركة كاميرا بطيئة تقترب من كوب قهوة في صباح مشمس داخل استوديو تصميم.',
      'مشهد تعريفي بسيط يتحول فيه الرسم الخطي إلى تصميم ملون متكامل.',
    ],
  },
  en: {
    title: 'Generation',
    subtitle: 'Compose an image or video prompt, pick a model and aspect ratio, and launch it in chat.',
    imageTab: 'Image',
    videoTab: 'Video',
    modelLabel: 'Model',
    ratioLabel: 'Aspect ratio',
    promptLabel: 'Prompt',
    promptPlaceholderImage: 'Describe the subject, lighting, art direction, and composition...',
    promptPlaceholderVideo: 'Describe the camera movement, pacing, scene transitions, and mood...',
    sendButton: 'Continue in chat',
    templatesTitle: 'Quick starters',
    imageTemplates: [
      'Minimal digital product cover with warm natural light and calm neutral backdrop.',
      'Soft 3D icon for a productivity workspace in warm orange and matte white tones.',
      'Bright modern architectural studio workspace with indoor greenery and clean lines.',
    ],
    videoTemplates: [
      'Smooth 8-second reveal shot showcasing a calm workspace desk in morning light.',
      'Slow dolly-in toward a sketchbook and coffee cup inside a minimalist design studio.',
      'Clean intro motion transforming a wireframe sketch into a finished colorful layout.',
    ],
  },
};

export function GenerationView() {
  const {
    preferredLanguage,
    setSelectedModelId,
    setComposerDraft,
    setActiveView,
  } = useWorkspaceStore();

  const effectiveLocale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const copy = COPY[effectiveLocale];

  const [mode, setMode] = useState<GenerationMode>('image');
  const [ratio, setRatio] = useState<(typeof ASPECT_RATIOS)[number]>('1:1');
  const [prompt, setPrompt] = useState('');

  const availableModels = DEFAULT_MODELS.filter((m) =>
    mode === 'image' ? m.category === 'صور' : m.category === 'فيديو'
  );
  const [selectedModel, setSelectedModel] = useState<string>(
    availableModels[0]?.id ?? DEFAULT_MODELS[0].id
  );

  const handleModeChange = (nextMode: GenerationMode) => {
    setMode(nextMode);
    const nextModels = DEFAULT_MODELS.filter((m) =>
      nextMode === 'image' ? m.category === 'صور' : m.category === 'فيديو'
    );
    if (nextModels[0]) {
      setSelectedModel(nextModels[0].id);
    }
  };

  const handleLaunch = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = prompt.trim();
    if (!clean) return;
    const prefix =
      mode === 'image'
        ? effectiveLocale === 'ar'
          ? `[توليد صورة · ${ratio}] `
          : `[Image generation · ${ratio}] `
        : effectiveLocale === 'ar'
          ? `[توليد فيديو · ${ratio}] `
          : `[Video generation · ${ratio}] `;
    setSelectedModelId(selectedModel);
    setComposerDraft(`${prefix}${clean}`);
    setActiveView('home');
  };

  const templates = mode === 'image' ? copy.imageTemplates : copy.videoTemplates;

  return (
    <div
      dir={effectiveLocale === 'ar' ? 'rtl' : 'ltr'}
      className="flex h-full flex-col overflow-y-auto px-5 py-8 sm:px-10"
    >
      <div className="mx-auto w-full max-w-[760px] space-y-6">
        <header className="space-y-1.5">
          <div className="flex items-center gap-2 text-[var(--ink-primary)]">
            <Sparkles className="h-5 w-5 text-[#FF6700]" strokeWidth={1.85} />
            <h1 className="font-display text-[22px] font-semibold tracking-[-0.015em]">
              {copy.title}
            </h1>
          </div>
          <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
            {copy.subtitle}
          </p>
        </header>

        <form
          onSubmit={handleLaunch}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 shadow-[0_4px_20px_rgba(20,18,14,0.03)] space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-[var(--surface-sidebar)] p-1">
              <button
                type="button"
                onClick={() => handleModeChange('image')}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium transition',
                  mode === 'image'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                )}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{copy.imageTab}</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('video')}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium transition',
                  mode === 'video'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                )}
              >
                <Film className="h-3.5 w-3.5" />
                <span>{copy.videoTab}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[12px] font-medium text-[var(--ink-muted)]">
                {copy.modelLabel}
              </label>
              <select
                dir="ltr"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 font-mono text-[12px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              >
                {availableModels.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {copy.promptLabel}
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={5}
              placeholder={
                mode === 'image' ? copy.promptPlaceholderImage : copy.promptPlaceholderVideo
              }
              className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5 text-[14px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:bg-[var(--surface-card)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                {copy.ratioLabel}
              </span>
              <div className="inline-flex gap-1">
                {ASPECT_RATIOS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    dir="ltr"
                    onClick={() => setRatio(item)}
                    className={cn(
                      'h-8 rounded-lg border px-2.5 font-mono text-[12px] transition',
                      ratio === item
                        ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--surface-canvas)]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!prompt.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-4 text-[13.5px] font-semibold text-[var(--surface-canvas)] transition hover:opacity-90 disabled:opacity-45"
            >
              <span>{copy.sendButton}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        <section className="space-y-2.5">
          <h2 className="text-[12.5px] font-medium text-[var(--ink-muted)]">
            {copy.templatesTitle}
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {templates.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(sample)}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5 text-start text-[12.5px] leading-relaxed text-[var(--ink-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              >
                {sample}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
