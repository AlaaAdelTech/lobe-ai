import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload, Wand2 } from 'lucide-react';
import type { Agent, AgentCharacterCard } from '../../../types/workspace';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import {
  generateCharacterCardDraft,
  normalizeCharacterCard,
  suggestSpeakingLine,
} from '../agentsLogic';

interface AgentCharacterCardTabProps {
  agent: Agent;
  isAr: boolean;
  onUpdateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  onNotify: (message: string) => void;
}

/**
 * Character card editor tab matching 04-agents/03-character-card-tab:
 * editorial serif identity header (MBTI, zodiac, gender, tags, catchphrase),
 * dashed character sheet canvas with Generate & Upload controls,
 * 4-column top-ruled traits row (2 habits + 2 objects), speaking style editor
 * with line suggestions, group-chat replying text, opening line, and cover image controls.
 */
export function AgentCharacterCardTab({
  agent,
  isAr,
  onUpdateAgent,
  onNotify,
}: AgentCharacterCardTabProps) {
  const [seed, setSeed] = useState(0);
  const [lineSeed, setLineSeed] = useState(0);
  const sheetInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const card = normalizeCharacterCard(agent);
  const locale = isAr ? 'ar' : 'en';

  const commitCard = (next: AgentCharacterCard) => {
    onUpdateAgent(agent.id, { characterCard: next });
  };

  const updateField = <K extends keyof AgentCharacterCard>(
    key: K,
    value: AgentCharacterCard[K]
  ) => {
    commitCard({ ...card, [key]: value });
  };

  const updateHabit = (
    index: 0 | 1,
    field: 'title' | 'detail',
    value: string
  ) => {
    const nextHabits: AgentCharacterCard['habits'] = [
      { ...card.habits[0] },
      { ...card.habits[1] },
    ];
    nextHabits[index][field] = value;
    commitCard({ ...card, habits: nextHabits });
  };

  const updateObject = (
    index: 0 | 1,
    field: 'title' | 'detail',
    value: string
  ) => {
    const nextObjects: AgentCharacterCard['objects'] = [
      { ...card.objects[0] },
      { ...card.objects[1] },
    ];
    nextObjects[index][field] = value;
    commitCard({ ...card, objects: nextObjects });
  };

  const handleGenerate = () => {
    const hasEmptyFields =
      !card.mbti.trim() ||
      !card.zodiac.trim() ||
      !card.gender.trim() ||
      !card.personalityTags.trim() ||
      !card.catchphrase.trim() ||
      !card.habits[0].title.trim() ||
      !card.habits[1].title.trim() ||
      !card.objects[0].title.trim() ||
      !card.objects[1].title.trim() ||
      !card.speakingStyle.trim() ||
      !card.replyingText.trim() ||
      !card.openingLine.trim();

    const next = generateCharacterCardDraft(
      agent,
      card,
      locale,
      seed,
      !hasEmptyFields
    );
    setSeed((s) => s + 1);
    commitCard(next);
    onNotify(
      isAr
        ? hasEmptyFields
          ? 'تم توليد تفاصيل بطاقة الشخصية في الحقول الفارغة'
          : 'تم تحديث بطاقة الشخصية بنمط جديد'
        : hasEmptyFields
          ? 'Generated character card details for empty fields'
          : 'Refreshed character card with a new persona'
    );
  };

  const handleSuggestLine = () => {
    const nextStyle = suggestSpeakingLine(card.speakingStyle, locale, lineSeed);
    setLineSeed((s) => s + 1);
    updateField('speakingStyle', nextStyle);
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'sheet' | 'cover'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      if (target === 'sheet') {
        commitCard({ ...card, sheetImage: reader.result });
        onNotify(isAr ? 'تم رفع صورة بطاقة الشخصية' : 'Character sheet uploaded');
      } else {
        onUpdateAgent(agent.id, { coverImage: reader.result });
        onNotify(isAr ? 'تم تحديث صورة الغلاف' : 'Cover image updated');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const inlineMetaInput =
    'bg-transparent text-[13.5px] text-[var(--ink-secondary)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none focus:text-[var(--ink-primary)]';

  return (
    <div className="mx-auto max-w-[920px] space-y-6 pt-1 pb-12">
      {/* Hidden File Pickers */}
      <input
        ref={sheetInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImageUpload(e, 'sheet')}
        aria-hidden="true"
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImageUpload(e, 'cover')}
        aria-hidden="true"
      />

      {/* Agent Avatar + Editorial Identity Header */}
      <div className="space-y-4">
        <div className="ps-1">
          <AxozLogo color={agent.color} size="md" className="h-[64px] w-[64px]" />
        </div>

        <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-7">
          <h1
            className={cn(
              'text-[36px] font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.08] sm:text-[42px]',
              isAr ? 'font-display' : 'font-serif'
            )}
          >
            {agent.name}
          </h1>

          {/* MBTI · Zodiac sign · Gender + Personality tags */}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13.5px] text-[var(--ink-muted)]">
              {(
                [
                  {
                    key: 'mbti' as const,
                    label: isAr ? 'نوع الشخصية MBTI' : 'MBTI',
                    placeholder: 'MBTI',
                  },
                  {
                    key: 'zodiac' as const,
                    label: isAr ? 'البرج' : 'Zodiac sign',
                    placeholder: isAr ? 'البرج' : 'Zodiac sign',
                  },
                  {
                    key: 'gender' as const,
                    label: isAr ? 'الجنس' : 'Gender',
                    placeholder: isAr ? 'الجنس' : 'Gender',
                  },
                ]
              ).map((meta, idx) => (
                <span key={meta.key} className="inline-flex items-center gap-1.5">
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[var(--ink-muted)]/60">
                      ·
                    </span>
                  )}
                  <input
                    type="text"
                    aria-label={meta.label}
                    value={card[meta.key]}
                    size={Math.max((card[meta.key] || meta.placeholder).length, 4)}
                    onChange={(e) => updateField(meta.key, e.target.value)}
                    placeholder={meta.placeholder}
                    className={cn(inlineMetaInput, 'w-auto shrink')}
                  />
                </span>
              ))}
            </div>

            <input
              type="text"
              aria-label={isAr ? 'وسوم الشخصية' : 'Personality tags'}
              value={card.personalityTags}
              onChange={(e) => updateField('personalityTags', e.target.value)}
              placeholder={
                isAr
                  ? 'سمات الشخصية، مثل: دقيق، مباشر'
                  : 'Personality tags, e.g. sharp-tongued'
              }
              className="w-full bg-transparent text-[13px] text-[var(--ink-secondary)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none focus:text-[var(--ink-primary)]"
            />
          </div>

          {/* Catchphrase */}
          <input
            type="text"
            aria-label={isAr ? 'العبارة التي يكررها دائماً' : 'Catchphrase'}
            value={card.catchphrase}
            onChange={(e) => updateField('catchphrase', e.target.value)}
            placeholder={
              isAr ? 'العبارة التي يرددها دائماً' : 'The line it always says'
            }
            className={cn(
              'w-full bg-transparent text-[20px] text-[var(--ink-secondary)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none focus:text-[var(--ink-primary)] lg:w-[240px] lg:text-end',
              isAr ? 'font-display' : 'font-serif'
            )}
          />
        </div>
      </div>

      {/* Dashed Character Sheet Canvas */}
      <div
        className={cn(
          'group relative overflow-hidden rounded-[14px] border border-dashed border-[var(--border-hairline)] bg-[var(--surface-canvas)] transition-colors',
          card.sheetImage
            ? 'border-solid p-2'
            : 'flex min-h-[208px] flex-col items-center justify-center px-6 py-9 text-center'
        )}
      >
        {card.sheetImage ? (
          <div className="relative">
            <img
              src={card.sheetImage}
              alt={isAr ? `بطاقة شخصية ${agent.name}` : `${agent.name} character sheet`}
              className="max-h-[420px] w-full rounded-[10px] object-cover"
            />
            <div className="absolute end-3 top-3 flex items-center gap-1.5 opacity-95 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#1f1f1d]/90 px-3 text-[12px] font-medium text-white backdrop-blur-sm hover:bg-[#1f1f1d]"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>{isAr ? 'تحديث التفاصيل' : 'Generate details'}</span>
              </button>
              <button
                type="button"
                onClick={() => sheetInputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 px-2.5 text-[12px] font-medium text-[var(--ink-primary)] backdrop-blur-sm hover:bg-[var(--surface-hover)]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isAr ? 'استبدال' : 'Replace'}</span>
              </button>
              <button
                type="button"
                onClick={() => commitCard({ ...card, sheetImage: undefined })}
                aria-label={isAr ? 'إزالة الصورة' : 'Remove picture'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 text-red-600 backdrop-blur-sm hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="max-w-[390px] text-[13.5px] leading-[1.65] text-[var(--ink-secondary)]">
              {isAr
                ? 'لوحة واحدة تعرض كل الزوايا والتعبيرات والأشياء التي يحملها الوكيل انطلاقاً من صورته الحالية. تُملأ طريقة الكلام والجملة الافتتاحية والغلاف أيضاً عندما تكون فارغة.'
                : 'One sheet with every angle, its expressions and the things it carries, drawn from its current avatar. How it talks, how it opens a conversation and its cover are filled in too, where they are still empty.'}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-canvas)] transition-opacity hover:opacity-90"
              >
                <Wand2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>
                  {isAr ? 'توليد بطاقة الشخصية' : 'Generate character card'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => sheetInputRef.current?.click()}
                className="inline-flex h-[34px] items-center gap-1.5 rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.85} />
                <span>{isAr ? 'رفع صورة' : 'Upload picture'}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* 4-Column Top-Ruled Traits Grid: 2 Habits + 2 Objects */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {([0, 1] as const).map((idx) => (
          <div
            key={`habit-${idx}`}
            className="border-t border-[var(--border-strong)]/60 pt-3.5"
          >
            <input
              type="text"
              aria-label={isAr ? `عادة ${idx + 1}` : `Habit ${idx + 1} title`}
              value={card.habits[idx].title}
              onChange={(e) => updateHabit(idx, 'title', e.target.value)}
              placeholder={isAr ? 'عادة مميزة' : 'A habit'}
              className="w-full bg-transparent text-[13px] font-semibold text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none"
            />
            <textarea
              aria-label={isAr ? `تفاصيل عادة ${idx + 1}` : `Habit ${idx + 1} detail`}
              rows={2}
              value={card.habits[idx].detail}
              onChange={(e) => updateHabit(idx, 'detail', e.target.value)}
              placeholder={
                isAr
                  ? 'ما يفعله دائماً، بما في ذلك عيوبه الصغيرة'
                  : 'What it always does, flaws included'
              }
              className="mt-1.5 w-full resize-none bg-transparent text-[13px] leading-relaxed text-[var(--ink-secondary)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none"
            />
          </div>
        ))}

        {([0, 1] as const).map((idx) => (
          <div
            key={`object-${idx}`}
            className="border-t border-[var(--border-strong)]/60 pt-3.5"
          >
            <input
              type="text"
              aria-label={isAr ? `عنصر ${idx + 1}` : `Object ${idx + 1} title`}
              value={card.objects[idx].title}
              onChange={(e) => updateObject(idx, 'title', e.target.value)}
              placeholder={isAr ? 'شيء يحمله' : 'An object'}
              className="w-full bg-transparent text-[13px] font-semibold text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none"
            />
            <textarea
              aria-label={isAr ? `تفاصيل عنصر ${idx + 1}` : `Object ${idx + 1} detail`}
              rows={2}
              value={card.objects[idx].detail}
              onChange={(e) => updateObject(idx, 'detail', e.target.value)}
              placeholder={
                isAr
                  ? 'شيء يحتفظ به دائماً معه'
                  : 'Something it always carries'
              }
              className="mt-1.5 w-full resize-none bg-transparent text-[13px] leading-relaxed text-[var(--ink-secondary)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none"
            />
          </div>
        ))}
      </div>

      {/* Speaking Style */}
      <section className="space-y-2.5 pt-2">
        <div>
          <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
            {isAr ? 'أسلوب الكلام' : 'Speaking style'}
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--ink-secondary)]">
            {isAr
              ? 'كيف يبدو أسلوبه عند التحدث مع الناس. هذا يغيّر الصياغة فقط، لا جودة العمل.'
              : 'How it sounds when it talks to people. It changes the wording, not the work.'}
          </p>
        </div>

        <textarea
          aria-label={isAr ? 'أسلوب الكلام' : 'Speaking style'}
          rows={3}
          value={card.speakingStyle}
          onChange={(e) => updateField('speakingStyle', e.target.value)}
          placeholder={
            isAr
              ? 'كيف يكتب وما الذي يردده غالباً، مثل: جمل قصيرة ومباشرة. «لحظة، من أين أتى هذا الرقم؟»'
              : 'How it types and what it often says, e.g. short, lowercase, no full stops. "wait, where is this number from"'
          }
          className="w-full resize-y rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-3 text-[13px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[var(--border-strong)] focus:outline-none"
        />

        <button
          type="button"
          onClick={handleSuggestLine}
          className="inline-flex h-[30px] items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-[12px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
        >
          <Wand2 className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.8} />
          <span>
            {isAr ? 'اقترح عبارات يقولها' : 'Suggest lines it would say'}
          </span>
        </button>
      </section>

      {/* Replying Text */}
      <section className="space-y-2.5">
        <div>
          <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
            {isAr ? 'نص حالة الرد' : 'Replying text'}
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--ink-secondary)]">
            {isAr
              ? 'يظهر فوق حقل الإدخال في المحادثات الجماعية أثناء رد هذا الوكيل. افصل بين عدة عبارات بالرمز "|" ليظهر واحد عشوائياً. اتركه فارغاً لإظهار "يعمل الآن".'
              : 'Shown above the input of a group chat while this agent replies. Separate several with "|" and each reply shows a random one. Leave empty to show "Working".'}
          </p>
        </div>

        <input
          type="text"
          aria-label={isAr ? 'نص حالة الرد' : 'Replying text'}
          value={card.replyingText}
          onChange={(e) => updateField('replyingText', e.target.value)}
          placeholder={isAr ? 'يعمل الآن' : 'Working'}
          className="h-[38px] w-full rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[var(--border-strong)] focus:outline-none"
        />
      </section>

      {/* Opening Line & Cover Image */}
      <section className="grid gap-6 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2">
        <div className="space-y-2">
          <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
            {isAr ? 'الجملة الافتتاحية' : 'Opening line'}
          </h2>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {isAr
              ? 'كيف يفتتح الوكيل محادثة جديدة معك.'
              : 'How the agent opens a fresh conversation.'}
          </p>
          <input
            type="text"
            aria-label={isAr ? 'الجملة الافتتاحية' : 'Opening line'}
            value={card.openingLine}
            onChange={(e) => updateField('openingLine', e.target.value)}
            placeholder={
              isAr
                ? 'أخبرني بالهدف وسنبدأ فوراً.'
                : 'Tell me what we are tackling first.'
            }
            className="h-[38px] w-full rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
            {isAr ? 'صورة الغلاف' : 'Cover image'}
          </h2>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {isAr
              ? 'تُعرض أعلى الملف التعريفي لهذا الوكيل.'
              : 'Displayed at the top of this agent profile.'}
          </p>
          <div className="flex items-center gap-2.5">
            {agent.coverImage ? (
              <img
                src={agent.coverImage}
                alt=""
                className="h-[38px] w-[72px] rounded-[8px] border border-[var(--border-hairline)] object-cover"
              />
            ) : null}
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
              <span>
                {agent.coverImage
                  ? isAr ? 'تغيير الغلاف' : 'Change cover'
                  : isAr ? 'رفع صورة غلاف' : 'Upload cover'}
              </span>
            </button>
            {agent.coverImage && (
              <button
                type="button"
                onClick={() => onUpdateAgent(agent.id, { coverImage: undefined })}
                className="inline-flex h-[38px] items-center rounded-[10px] px-2.5 text-[12px] font-medium text-red-600 hover:bg-red-500/10"
              >
                {isAr ? 'إزالة' : 'Remove'}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
