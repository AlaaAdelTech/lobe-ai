/**
 * @file src/features/inbox/components/InboxSideProfilePanel.tsx
 * @description Full-featured Customer Profile rendered inside the resizable side drawer beside the
 * active chat so employees can place & manage orders, edit identity, manage saved addresses,
 * link channels, toggle preferences, add custom fields, and edit internal notes without leaving chat.
 */

import { useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Link2,
  MapPin,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import {
  computeCustomerCompletionPercent,
  formatCurrency,
  formatInboxTime,
  getChannelMeta,
  INBOX_CHANNELS,
  ORDER_STATUS_META,
  resolveCustomerAvatar,
} from '../inboxLogic';
import type {
  InboxChannelId,
  InboxConversation,
  InboxCustomer,
  InboxOrder,
  OrderStatus,
} from '../types';
import { ChannelBadge, CustomerAvatar } from './InboxPrimitives';

type SideProfileSection = 'all' | 'orders' | 'identity' | 'addresses' | 'notes';

interface InboxSideProfilePanelProps {
  customer: InboxCustomer;
  orders: InboxOrder[];
  conversations: InboxConversation[];
  activeConversationId?: string | null;
  onOpenFullProfile: () => void;
  onOpenPlaceOrder: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  onUpdateCustomer: (partial: Partial<InboxCustomer>) => void;
  onAddNote: (content: string) => void;
  onUpdateNote: (noteId: string, content: string) => void;
  onDeleteNote: (noteId: string) => void;
  onAddCustomField: (field: { label: string; type: 'text' | 'number' | 'date'; value: string }) => void;
  onDeleteCustomField: (fieldId: string) => void;
  onLinkChannel: (channel: InboxChannelId, handle: string) => void;
  onAddAddress: (addr: { label: string; street: string; city: string; isDefault: boolean }) => void;
  onDeleteAddress: (addrId: string) => void;
  onTogglePreference: (key: keyof InboxCustomer['preferences']) => void;
  onOpenConversation: (conversationId: string) => void;
}

export function InboxSideProfilePanel({
  customer,
  orders,
  conversations,
  activeConversationId,
  onOpenFullProfile,
  onOpenPlaceOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  onUpdateCustomer,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddCustomField,
  onDeleteCustomField,
  onLinkChannel,
  onAddAddress,
  onDeleteAddress,
  onTogglePreference,
  onOpenConversation,
}: InboxSideProfilePanelProps) {
  const [sectionTab, setSectionTab] = useState<SideProfileSection>('all');

  // Notes state
  const [noteDraft, setNoteDraft] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  // Identity editing state
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [email, setEmail] = useState(customer.email);
  const [city, setCity] = useState(customer.city);
  const [country, setCountry] = useState(customer.country);

  // Addresses state
  const [addingAddress, setAddingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');

  // Channels state
  const [linkingChannel, setLinkingChannel] = useState(false);
  const [chType, setChType] = useState<InboxChannelId>('whatsapp');
  const [chHandle, setChHandle] = useState('');

  // Custom fields state
  const [addingField, setAddingField] = useState(false);
  const [cfLabel, setCfLabel] = useState('');
  const [cfType, setCfType] = useState<'text' | 'number' | 'date'>('text');
  const [cfValue, setCfValue] = useState('');

  const customerOrders = orders.filter((o) => o.customerId === customer.id);
  const openOrdersCount = customerOrders.filter(
    (o) => o.status === 'pending' || o.status === 'processing' || o.status === 'shipped'
  ).length;
  const totalValue = customerOrders.reduce((s, o) => s + o.totalAmount, 0);
  const linkedConvs = conversations.filter((c) => c.customerId === customer.id);
  const completion = computeCustomerCompletionPercent(customer);
  const avatarMeta = resolveCustomerAvatar(customer);
  const avatarSourceMeta = avatarMeta.sourceChannel
    ? getChannelMeta(avatarMeta.sourceChannel)
    : null;

  const startEditNote = (noteId: string, currentText: string) => {
    setEditingNoteId(noteId);
    setEditingNoteText(currentText);
  };

  const saveEditNote = () => {
    if (!editingNoteId || !editingNoteText.trim()) return;
    onUpdateNote(editingNoteId, editingNoteText.trim());
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const startEditIdentity = () => {
    setName(customer.name);
    setPhone(customer.phone);
    setEmail(customer.email);
    setCity(customer.city);
    setCountry(customer.country);
    setEditingIdentity(true);
  };

  const saveIdentity = () => {
    onUpdateCustomer({
      name: name.trim() || customer.name,
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      country: country.trim(),
    });
    setEditingIdentity(false);
  };

  const showSection = (id: Exclude<SideProfileSection, 'all'>) =>
    sectionTab === 'all' || sectionTab === id;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--surface-sidebar)]/40 text-[var(--ink-primary)]">
      {/* Compact Sticky Sub-Tabs so employees can jump straight to Orders, Identity, Addresses, or Notes */}
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--border-hairline)] bg-[var(--surface-card)]/85 px-2.5 py-1.5">
        {(
          [
            ['all', 'الكل'],
            ['orders', `الطلبات (${customerOrders.length})`],
            ['identity', 'البيانات'],
            ['addresses', `العناوين (${customer.addresses.length})`],
            ['notes', `الملاحظات (${customer.notes.length})`],
          ] as Array<[SideProfileSection, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSectionTab(id)}
            className={cn(
              'shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition whitespace-nowrap',
              sectionTab === id
                ? 'bg-[#FF6700]/12 text-[#FF6700]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Scrollable Full Profile Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Customer Header + Full KPI Strip */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <CustomerAvatar
                name={customer.name}
                color={customer.avatarColor}
                size="md"
                avatarUrl={avatarMeta.avatarUrl}
                sourceChannel={avatarMeta.sourceChannel}
                showChannelBadge
              />
              <div className="min-w-0">
                <div className="truncate text-[13.5px] font-bold text-[var(--ink-primary)]">
                  {customer.name}
                </div>
                {customer.phone && (
                  <div dir="ltr" className="truncate text-[11px] text-[var(--ink-muted)] font-mono">
                    {customer.phone}
                  </div>
                )}
                {avatarSourceMeta && (
                  <div className="mt-0.5 text-[10px] text-[var(--ink-muted)]">
                    صورة من {avatarSourceMeta.labelAr} (تلقائي)
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenFullProfile}
              title="فتح الملف في الشاشة الكاملة"
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[10.5px] font-medium text-[var(--ink-secondary)] hover:border-[#FF6700] hover:text-[#FF6700]"
            >
              <ExternalLink className="h-3 w-3" />
              <span>ملء الشاشة</span>
            </button>
          </div>

          {/* 4-cell KPI row */}
          <div className="grid grid-cols-4 gap-1 text-center">
            <div className="rounded-lg bg-[var(--surface-sidebar)]/70 py-1.5 px-1">
              <div className="text-[9.5px] text-[var(--ink-muted)]">الطلبات</div>
              <div className="text-[12.5px] font-bold tabular-nums">{customerOrders.length}</div>
            </div>
            <div className="rounded-lg bg-[var(--surface-sidebar)]/70 py-1.5 px-1">
              <div className="text-[9.5px] text-[var(--ink-muted)]">مفتوحة</div>
              <div className="text-[12.5px] font-bold tabular-nums">{openOrdersCount}</div>
            </div>
            <div className="rounded-lg bg-[var(--surface-sidebar)]/70 py-1.5 px-1">
              <div className="text-[9.5px] text-[var(--ink-muted)]">القيمة</div>
              <div className="truncate text-[10.5px] font-bold tabular-nums">
                {formatCurrency(totalValue)}
              </div>
            </div>
            <div className="rounded-lg bg-[var(--surface-sidebar)]/70 py-1.5 px-1">
              <div className="text-[9.5px] text-[var(--ink-muted)]">الاكتمال</div>
              <div className="text-[12.5px] font-bold text-[#FF6700] tabular-nums">
                <span dir="ltr">{completion}%</span>
              </div>
            </div>
          </div>

          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-active)]">
            <div
              className="h-full rounded-full bg-[#FF6700] transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>

          {customer.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {customer.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-[var(--surface-sidebar)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Orders Section — Always high priority beside chat */}
        {showSection('orders') && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink-primary)]">
                <Package className="h-3.5 w-3.5 text-[#FF6700]" />
                <span>سجل الطلبات ({customerOrders.length})</span>
              </h3>
              <button
                type="button"
                onClick={onOpenPlaceOrder}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#FF6700] px-2.5 text-[11px] font-semibold text-white hover:bg-[#e85d00]"
              >
                <Plus className="h-3 w-3" />
                <span>إضافة طلب</span>
              </button>
            </div>

            {customerOrders.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border-hairline)] py-4 px-2 text-center text-[11px] text-[var(--ink-muted)]">
                لا توجد طلبات مسجلة بعد. اضغط «إضافة طلب» لاختيار المتجر والملء التلقائي من بيانات العميل.
              </div>
            ) : (
              <div className="space-y-2">
                {customerOrders.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.status];
                  return (
                    <div
                      key={ord.id}
                      className="rounded-lg border border-[var(--border-hairline)] p-2.5 text-[11.5px] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span dir="ltr" className="font-mono font-semibold text-[var(--ink-primary)]">
                          {ord.orderNumber}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-medium', meta.badgeClass)}>
                            {meta.labelAr}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteOrder(ord.id)}
                            title="حذف الطلب"
                            aria-label="حذف الطلب"
                            className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-rose-500/12 hover:text-rose-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-[var(--ink-secondary)]">
                        {ord.productName}{' '}
                        {ord.variant ? `· ${ord.variant} ` : ''}
                        <span dir="ltr" className="inline-block tabular-nums">
                          ×{ord.quantity}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] text-[var(--ink-muted)]">
                        <span className="truncate">
                          {ord.storeName}
                          {ord.shippingCity ? ` · ${ord.shippingCity}` : ''}
                        </span>
                        <span className="shrink-0 font-semibold text-[var(--ink-primary)] tabular-nums">
                          {formatCurrency(ord.totalAmount, ord.currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)]/45 pt-1.5">
                        <span className="text-[10px] text-[var(--ink-muted)]">تحديث الحالة:</span>
                        <select
                          value={ord.status}
                          onChange={(e) => onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)}
                          aria-label="تحديث حالة الطلب"
                          className="h-6 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 text-[10.5px] font-medium text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                        >
                          {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_META[st].labelAr}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Full Identity + Custom Fields + Channels + Preferences */}
        {showSection('identity') && (
          <>
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12px] font-bold text-[var(--ink-primary)]">بيانات الهوية</h3>
                {!editingIdentity ? (
                  <button
                    type="button"
                    onClick={startEditIdentity}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[#FF6700]"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>تعديل</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingIdentity(false)}
                      className="rounded-md px-1.5 py-0.5 text-[10.5px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={saveIdentity}
                      className="rounded-md bg-[#FF6700] px-2 py-0.5 text-[10.5px] font-semibold text-white"
                    >
                      حفظ
                    </button>
                  </div>
                )}
              </div>

              {editingIdentity ? (
                <div className="space-y-1.5 text-[11.5px]">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="الاسم"
                    className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[#FF6700] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="الهاتف"
                    className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[#FF6700] focus:outline-none"
                  />
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="البريد الإلكتروني"
                    className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[#FF6700] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="المدينة"
                      className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[#FF6700] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="الدولة"
                      className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[#FF6700] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <dl className="divide-y divide-[var(--border-hairline)]/50 text-[11.5px]">
                  {(
                    [
                      ['الهاتف', customer.phone || '—', true],
                      ['البريد', customer.email || '—', true],
                      ['المدينة', customer.city || '—', false],
                      ['الدولة', customer.country || '—', false],
                      ['الفئة', customer.tier, true],
                      ['تاريخ الانضمام', customer.joinedAt, true],
                    ] as const
                  ).map(([label, val, ltr]) => (
                    <div key={label} className="flex items-center justify-between gap-2 py-1.5">
                      <dt className="text-[var(--ink-muted)]">{label}</dt>
                      <dd
                        dir={ltr ? 'ltr' : undefined}
                        className="truncate font-medium text-[var(--ink-primary)] tabular-nums"
                      >
                        {val}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            {/* Linked Channels */}
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink-primary)]">
                  <Link2 className="h-3.5 w-3.5 text-[#FF6700]" />
                  <span>القنوات المرتبطة</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setLinkingChannel((v) => !v)}
                  className="text-[10.5px] font-medium text-[#FF6700] hover:underline"
                >
                  {linkingChannel ? 'إغلاق' : '+ ربط قناة'}
                </button>
              </div>
              {customer.linkedChannels.length === 0 ? (
                <p className="text-[11px] text-[var(--ink-muted)]">لا توجد قنوات مرتبطة.</p>
              ) : (
                <div className="space-y-1">
                  {customer.linkedChannels.map((ch) => (
                    <div
                      key={ch.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-[11px]"
                    >
                      <ChannelBadge channel={ch.channel} subtle />
                      <span dir="ltr" className="truncate font-mono text-[10.5px] text-[var(--ink-secondary)]">
                        {ch.handle}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {linkingChannel && (
                <div className="space-y-1.5 border-t border-[var(--border-hairline)]/50 pt-2">
                  <div className="flex gap-1.5">
                    <select
                      value={chType}
                      onChange={(e) => setChType(e.target.value as InboxChannelId)}
                      className="h-7.5 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"
                    >
                      {INBOX_CHANNELS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.labelAr}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      dir="ltr"
                      value={chHandle}
                      onChange={(e) => setChHandle(e.target.value)}
                      placeholder="@handle / +20..."
                      className="h-7.5 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!chHandle.trim()}
                    onClick={() => {
                      onLinkChannel(chType, chHandle.trim());
                      setChHandle('');
                      setLinkingChannel(false);
                    }}
                    className="h-7 w-full rounded-lg bg-[#FF6700] text-[11px] font-semibold text-white disabled:opacity-40"
                  >
                    حفظ الربط
                  </button>
                </div>
              )}
            </section>

            {/* Communication Preferences */}
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
              <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink-primary)]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF6700]" />
                <span>تفضيلات التواصل</span>
              </h3>
              {(
                [
                  ['marketing', 'رسائل تسويقية'],
                  ['whatsappNotifications', 'إشعارات واتساب'],
                  ['emailUpdates', 'تحديثات البريد الإلكتروني'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between text-[11.5px] text-[var(--ink-secondary)]"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={customer.preferences[key]}
                    onChange={() => onTogglePreference(key)}
                    className="h-3.5 w-3.5 rounded accent-[#FF6700]"
                  />
                </label>
              ))}
            </section>

            {/* Custom Fields */}
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12px] font-bold text-[var(--ink-primary)]">الحقول المخصصة</h3>
                <button
                  type="button"
                  onClick={() => setAddingField((v) => !v)}
                  className="text-[10.5px] font-medium text-[#FF6700] hover:underline"
                >
                  {addingField ? 'إغلاق' : '+ إضافة حقل'}
                </button>
              </div>
              {customer.customFields.length === 0 ? (
                <p className="text-[11px] text-[var(--ink-muted)]">لا توجد حقول مخصصة بعد.</p>
              ) : (
                <div className="space-y-1">
                  {customer.customFields.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)] px-2 py-1.5 text-[11px]"
                    >
                      <span className="truncate text-[var(--ink-muted)]">{f.label}</span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="font-medium text-[var(--ink-primary)]">{f.value}</span>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomField(f.id)}
                          aria-label="حذف الحقل"
                          className="text-[var(--ink-muted)] hover:text-rose-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {addingField && (
                <div className="space-y-1.5 border-t border-[var(--border-hairline)]/50 pt-2">
                  <input
                    type="text"
                    value={cfLabel}
                    onChange={(e) => setCfLabel(e.target.value)}
                    placeholder="اسم الحقل"
                    className="h-7.5 w-full rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={cfType}
                      onChange={(e) => setCfType(e.target.value as 'text' | 'number' | 'date')}
                      className="h-7.5 rounded-lg border border-[var(--border-hairline)] px-1.5 text-[11px]"
                    >
                      <option value="text">نص</option>
                      <option value="number">رقم</option>
                      <option value="date">تاريخ</option>
                    </select>
                    <input
                      type="text"
                      value={cfValue}
                      onChange={(e) => setCfValue(e.target.value)}
                      placeholder="القيمة"
                      className="h-7.5 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!cfLabel.trim() || !cfValue.trim()}
                    onClick={() => {
                      onAddCustomField({ label: cfLabel.trim(), type: cfType, value: cfValue.trim() });
                      setCfLabel('');
                      setCfValue('');
                      setAddingField(false);
                    }}
                    className="h-7 w-full rounded-lg bg-[#FF6700] text-[11px] font-semibold text-white disabled:opacity-40"
                  >
                    حفظ الحقل
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {/* Saved Addresses (add/delete for autofill in Place Order) */}
        {showSection('addresses') && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink-primary)]">
                <MapPin className="h-3.5 w-3.5 text-[#FF6700]" />
                <span>العناوين المحفوظة ({customer.addresses.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => setAddingAddress((v) => !v)}
                className="text-[10.5px] font-medium text-[#FF6700] hover:underline"
              >
                {addingAddress ? 'إغلاق' : '+ إضافة عنوان'}
              </button>
            </div>

            {customer.addresses.length === 0 ? (
              <p className="text-[11px] text-[var(--ink-muted)]">لا توجد عناوين محفوظة.</p>
            ) : (
              <div className="space-y-1.5">
                {customer.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex items-start justify-between gap-2 rounded-lg bg-[var(--surface-sidebar)]/60 p-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--ink-primary)]">
                        {addr.label}{' '}
                        {addr.isDefault && (
                          <span className="ms-1 rounded bg-[#FF6700]/10 px-1.5 py-0.5 text-[9.5px] text-[#FF6700]">
                            افتراضي
                          </span>
                        )}
                      </div>
                      <div className="text-[var(--ink-muted)]">
                        {addr.street} — {addr.city}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAddress(addr.id)}
                      aria-label="حذف العنوان"
                      className="shrink-0 text-[var(--ink-muted)] hover:text-rose-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {addingAddress && (
              <div className="space-y-1.5 border-t border-[var(--border-hairline)]/50 pt-2">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="التسمية (المنزل / العمل)"
                  className="h-7.5 w-full rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"
                />
                <input
                  type="text"
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="العنوان التفصيلي"
                  className="h-7.5 w-full rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"
                />
                <input
                  type="text"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="المدينة"
                  className="h-7.5 w-full rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"
                />
                <button
                  type="button"
                  disabled={!addrStreet.trim()}
                  onClick={() => {
                    onAddAddress({
                      label: addrLabel.trim() || 'عنوان محفوظ',
                      street: addrStreet.trim(),
                      city: addrCity.trim() || customer.city,
                      isDefault: customer.addresses.length === 0,
                    });
                    setAddrLabel('');
                    setAddrStreet('');
                    setAddrCity('');
                    setAddingAddress(false);
                  }}
                  className="h-7 w-full rounded-lg bg-[#FF6700] text-[11px] font-semibold text-white disabled:opacity-40"
                >
                  حفظ العنوان
                </button>
              </div>
            )}
          </section>
        )}

        {/* Editable Internal Notes */}
        {showSection('notes') && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
            <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink-primary)]">
              <StickyNote className="h-3.5 w-3.5 text-[#FF6700]" />
              <span>الملاحظات الداخلية</span>
            </h3>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && noteDraft.trim()) {
                    onAddNote(noteDraft.trim());
                    setNoteDraft('');
                  }
                }}
                placeholder="أضف ملاحظة..."
                className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-[11.5px] focus:border-[#FF6700] focus:bg-[var(--surface-card)] focus:outline-none"
              />
              <button
                type="button"
                disabled={!noteDraft.trim()}
                onClick={() => {
                  onAddNote(noteDraft.trim());
                  setNoteDraft('');
                }}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF6700] text-white hover:bg-[#e85d00] disabled:opacity-40"
                aria-label="إضافة ملاحظة"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {customer.notes.length === 0 ? (
              <p className="text-[11px] text-[var(--ink-muted)]">لا توجد ملاحظات بعد.</p>
            ) : (
              <div className="space-y-1.5">
                {customer.notes.map((n) => {
                  const isEditing = editingNoteId === n.id;
                  return (
                    <div
                      key={n.id}
                      className="rounded-lg border border-amber-400/35 bg-amber-50/45 p-2.5 text-[11.5px] dark:bg-amber-500/8"
                    >
                      {isEditing ? (
                        <div className="space-y-1.5">
                          <textarea
                            rows={2}
                            value={editingNoteText}
                            autoFocus
                            onChange={(e) => setEditingNoteText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setEditingNoteId(null);
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                saveEditNote();
                              }
                            }}
                            className="w-full resize-none rounded-md border border-[#FF6700]/60 bg-[var(--surface-card)] p-2 text-[11.5px] focus:outline-none"
                          />
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="inline-flex h-6 items-center gap-0.5 rounded px-2 text-[10.5px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                            >
                              <X className="h-3 w-3" />
                              <span>إلغاء</span>
                            </button>
                            <button
                              type="button"
                              disabled={!editingNoteText.trim()}
                              onClick={saveEditNote}
                              className="inline-flex h-6 items-center gap-0.5 rounded bg-[#FF6700] px-2 text-[10.5px] font-semibold text-white disabled:opacity-40"
                            >
                              <Check className="h-3 w-3" />
                              <span>حفظ</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap">
                            {n.content}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-[var(--ink-muted)]">
                            <span className="truncate">
                              {n.authorName} · {formatInboxTime(n.updatedAt ?? n.createdAt)}
                              {n.updatedAt ? ' (معدلة)' : ''}
                            </span>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => startEditNote(n.id, n.content)}
                                title="تعديل الملاحظة"
                                aria-label="تعديل الملاحظة"
                                className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-amber-500/15 hover:text-[#FF6700]"
                              >
                                <Pencil className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteNote(n.id)}
                                title="حذف الملاحظة"
                                aria-label="حذف الملاحظة"
                                className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-rose-500/15 hover:text-rose-600"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Linked Conversations & Activity Timeline (shown in 'all' view) */}
        {sectionTab === 'all' && linkedConvs.length > 0 && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-1.5">
            <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink-primary)]">
              <MessageSquare className="h-3.5 w-3.5 text-[#FF6700]" />
              <span>المحادثات المرتبطة ({linkedConvs.length})</span>
            </h3>
            {linkedConvs.map((conv) => {
              const last = conv.messages[conv.messages.length - 1];
              const isCurrent = conv.id === activeConversationId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onOpenConversation(conv.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-start text-[11px] transition',
                    isCurrent
                      ? 'border-[#FF6700]/40 bg-[#FF6700]/6'
                      : 'border-[var(--border-hairline)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <div className="min-w-0">
                    <ChannelBadge channel={conv.channel} subtle />
                    <div className="mt-0.5 truncate text-[var(--ink-primary)]">
                      {last?.content ?? 'لا توجد رسائل بعد'}
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] text-[var(--ink-muted)] tabular-nums">
                    {formatInboxTime(conv.updatedAt)}
                  </span>
                </button>
              );
            })}
          </section>
        )}

        {sectionTab === 'all' && customer.activities.length > 0 && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-1.5">
            <h3 className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink-primary)]">
              <Clock className="h-3.5 w-3.5 text-[#FF6700]" />
              <span>الخط الزمني للنشاط</span>
            </h3>
            <div className="space-y-1.5">
              {customer.activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)]/45 pb-1.5 text-[11px] last:border-b-0 last:pb-0"
                >
                  <span className="text-[var(--ink-secondary)] leading-snug">{act.text}</span>
                  <span className="shrink-0 text-[10px] text-[var(--ink-muted)] tabular-nums">
                    {formatInboxTime(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
