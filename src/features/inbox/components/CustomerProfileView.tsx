/**
 * @file src/features/inbox/components/CustomerProfileView.tsx
 * @description Unified Customer Profile screen matching screenshots 06, 07, and 08:
 * 4 KPI cards + completion progress bar, identity, custom fields, linked channels,
 * communication preferences, saved addresses (for order autofill), order history,
 * internal notes, linked conversations, and activity timeline.
 */

import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  MapPin,
  MessageSquare,
  Package,
  Pencil,
  Plus,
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
  ConnectedStore,
  InboxChannelId,
  InboxConversation,
  InboxCustomer,
  InboxOrder,
} from '../types';
import { ChannelBadge, CustomerAvatar } from './InboxPrimitives';

interface CustomerProfileViewProps {
  customer: InboxCustomer;
  orders: InboxOrder[];
  conversations: InboxConversation[];
  stores: ConnectedStore[];
  scopedToConversation: boolean;
  onShowAllCustomers: () => void;
  onBack: () => void;
  onUpdateCustomer: (partial: Partial<InboxCustomer>) => void;
  onDeleteCustomer: () => void;
  onAddNote: (content: string) => void;
  onUpdateNote: (noteId: string, content: string) => void;
  onDeleteNote: (noteId: string) => void;
  onAddCustomField: (field: { label: string; type: 'text' | 'number' | 'date'; value: string }) => void;
  onDeleteCustomField: (fieldId: string) => void;
  onLinkChannel: (channel: InboxChannelId, handle: string) => void;
  onAddAddress: (addr: { label: string; street: string; city: string; isDefault: boolean }) => void;
  onDeleteAddress: (addrId: string) => void;
  onTogglePreference: (key: keyof InboxCustomer['preferences']) => void;
  onOpenPlaceOrder: () => void;
  onQuickCreateOrder: (payload: {
    storeId: string | null;
    productName: string;
    variant: string;
    totalAmount: number;
    trackingNumber?: string;
    shippingAddress: string;
    shippingCity: string;
  }) => void;
  onOpenConversation: (conversationId: string) => void;
}

export function CustomerProfileView({
  customer,
  orders,
  conversations,
  stores,
  scopedToConversation,
  onShowAllCustomers,
  onBack,
  onUpdateCustomer,
  onDeleteCustomer,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddCustomField,
  onDeleteCustomField,
  onLinkChannel,
  onAddAddress,
  onDeleteAddress,
  onTogglePreference,
  onOpenPlaceOrder,
  onQuickCreateOrder,
  onOpenConversation,
}: CustomerProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(customer.name);
  const [editPhone, setEditPhone] = useState(customer.phone);
  const [editEmail, setEditEmail] = useState(customer.email);
  const [editCity, setEditCity] = useState(customer.city);
  const [editCountry, setEditCountry] = useState(customer.country);

  // Notes / Custom fields / Channels / Addresses
  const [noteDraft, setNoteDraft] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [cfLabel, setCfLabel] = useState('');
  const [cfType, setCfType] = useState<'text' | 'number' | 'date'>('text');
  const [cfValue, setCfValue] = useState('');
  const [chType, setChType] = useState<InboxChannelId>('whatsapp');
  const [chHandle, setChHandle] = useState('');
  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');

  const completion = computeCustomerCompletionPercent(customer);
  const customerOrders = orders.filter((o) => o.customerId === customer.id);
  const openOrders = customerOrders.filter(
    (o) => o.status === 'pending' || o.status === 'processing' || o.status === 'shipped'
  );
  const totalValue = customerOrders.reduce((s, o) => s + o.totalAmount, 0);
  const linkedConvs = conversations.filter((c) => c.customerId === customer.id);
  const resolvedAvatar = resolveCustomerAvatar(customer);
  // Keep stores & onQuickCreateOrder unused warning away cleanly if still passed
  void stores;
  void onQuickCreateOrder;

  const handleSaveEdit = () => {
    onUpdateCustomer({
      name: editName.trim() || customer.name,
      phone: editPhone.trim(),
      email: editEmail.trim(),
      city: editCity.trim(),
      country: editCountry.trim(),
    });
    setEditing(false);
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1040px] space-y-5">
        {/* Scoped conversation banner (screenshot 06) */}
        {scopedToConversation && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF6700]/25 bg-[#FF6700]/6 px-4 py-2.5 text-[12.5px]">
            <span className="font-medium text-[#c24d00] dark:text-orange-300">
              عرض حصري لعميل المحادثة الحالية
            </span>
            <button
              type="button"
              onClick={onShowAllCustomers}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              عرض كل العملاء
            </button>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="رجوع"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
            <CustomerAvatar
              name={customer.name}
              color={customer.avatarColor}
              size="lg"
              avatarUrl={resolvedAvatar.avatarUrl}
              sourceChannel={resolvedAvatar.sourceChannel}
              showChannelBadge
            />
            <div>
              <h1 className="font-display text-[19px] font-bold text-[var(--ink-primary)]">
                {customer.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-muted)]">
                <span dir="ltr" className="tabular-nums">
                  {customer.phone || customer.email || '—'}
                </span>
                {resolvedAvatar.sourceChannel && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface-sidebar)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-secondary)]">
                    صورة من {getChannelMeta(resolvedAvatar.sourceChannel).labelAr} (تلقائي)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditName(customer.name);
                setEditPhone(customer.phone);
                setEditEmail(customer.email);
                setEditCity(customer.city);
                setEditCountry(customer.country);
                setEditing((v) => !v);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>تعديل</span>
            </button>
            <button
              type="button"
              onClick={onDeleteCustomer}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/5 px-3 text-[12px] font-medium text-rose-600 hover:bg-rose-500/12"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف</span>
            </button>
          </div>
        </div>

        {/* Inline Edit Drawer */}
        {editing && (
          <div className="grid gap-3 rounded-2xl border border-[#FF6700]/35 bg-[var(--surface-card)] p-4 sm:grid-cols-3">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="الاسم"
              className="h-9 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px]"
            />
            <input
              type="text"
              dir="ltr"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              placeholder="الهاتف"
              className="h-9 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px]"
            />
            <input
              type="email"
              dir="ltr"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              placeholder="البريد الإلكتروني"
              className="h-9 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px]"
            />
            <input
              type="text"
              value={editCity}
              onChange={(e) => setEditCity(e.target.value)}
              placeholder="المدينة"
              className="h-9 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px]"
            />
            <input
              type="text"
              value={editCountry}
              onChange={(e) => setEditCountry(e.target.value)}
              placeholder="الدولة"
              className="h-9 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="h-9 rounded-lg border border-[var(--border-hairline)] px-3 text-[12px]"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="h-9 rounded-lg bg-[#FF6700] px-4 text-[12px] font-medium text-white"
              >
                حفظ
              </button>
            </div>
          </div>
        )}

        {/* 4 KPI Strip + Completion Progress Bar */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-4">
            <div className="bg-[var(--surface-card)] p-4">
              <div className="text-[11.5px] text-[var(--ink-muted)]">إجمالي الطلبات</div>
              <div className="mt-1 font-display text-[20px] font-bold tabular-nums">
                {customerOrders.length}
              </div>
            </div>
            <div className="bg-[var(--surface-card)] p-4">
              <div className="text-[11.5px] text-[var(--ink-muted)]">طلبات مفتوحة</div>
              <div className="mt-1 font-display text-[20px] font-bold tabular-nums">
                {openOrders.length}
              </div>
            </div>
            <div className="bg-[var(--surface-card)] p-4">
              <div className="text-[11.5px] text-[var(--ink-muted)]">إجمالي القيمة</div>
              <div className="mt-1 font-display text-[20px] font-bold tabular-nums">
                <span>{formatCurrency(totalValue)}</span>
              </div>
            </div>
            <div className="bg-[var(--surface-card)] p-4">
              <div className="text-[11.5px] text-[var(--ink-muted)]">اكتمال الملف</div>
              <div className="mt-1 font-display text-[20px] font-bold text-[#FF6700] tabular-nums">
                <span dir="ltr">{completion}%</span>
              </div>
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-active)]">
            <div
              className="h-full rounded-full bg-[#FF6700] transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>

        {/* 2-Column Main Profile Grid */}
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Identity, Custom Fields, Channels, Preferences, Addresses (5 cols) */}
          <div className="space-y-4 lg:col-span-5">
            {/* Identity Details */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
              <h2 className="mb-3 text-[13.5px] font-bold text-[var(--ink-primary)]">
                بيانات الهوية
              </h2>
              <dl className="divide-y divide-[var(--border-hairline)]/60 text-[12.5px]">
                {[
                  ['الهاتف', customer.phone || '—', true],
                  ['البريد الإلكتروني', customer.email || '—', true],
                  ['المدينة', customer.city || '—', false],
                  ['الدولة', customer.country || '—', false],
                  ['اللغة', customer.language, true],
                  ['المنطقة الزمنية', customer.timezone, true],
                  ['تاريخ الانضمام', customer.joinedAt, true],
                  ['الفئة', customer.tier, true],
                ].map(([label, val, ltr]) => (
                  <div key={String(label)} className="flex items-center justify-between gap-2 py-2">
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
            </section>

            {/* Custom Fields */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-3">
              <h2 className="text-[13.5px] font-bold text-[var(--ink-primary)]">الحقول المخصصة</h2>
              {customer.customFields.length === 0 ? (
                <p className="text-[12px] text-[var(--ink-muted)]">لا توجد حقول مخصصة لهذا العميل بعد.</p>
              ) : (
                <div className="space-y-1.5">
                  {customer.customFields.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1.5 text-[12px]"
                    >
                      <span className="text-[var(--ink-muted)]">{f.label}</span>
                      <div className="flex items-center gap-2">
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
              <div className="space-y-2">
                <input
                  type="text"
                  value={cfLabel}
                  onChange={(e) => setCfLabel(e.target.value)}
                  placeholder="اسم الحقل (مثال: رقم العضوية)"
                  className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] px-3 text-[12px]"
                />
                <div className="flex gap-2">
                  <select
                    value={cfType}
                    onChange={(e) => setCfType(e.target.value as 'text' | 'number' | 'date')}
                    className="h-8.5 rounded-lg border border-[var(--border-hairline)] px-2 text-[12px]"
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
                    className="h-8.5 flex-1 min-w-0 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[12px]"
                  />
                </div>
                <button
                  type="button"
                  disabled={!cfLabel.trim() || !cfValue.trim()}
                  onClick={() => {
                    onAddCustomField({ label: cfLabel.trim(), type: cfType, value: cfValue.trim() });
                    setCfLabel('');
                    setCfValue('');
                  }}
                  className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[12px] font-medium hover:bg-[var(--surface-hover)] disabled:opacity-45"
                >
                  + إضافة حقل
                </button>
              </div>
            </section>

            {/* Linked Channels */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-3">
              <h2 className="text-[13.5px] font-bold text-[var(--ink-primary)]">القنوات المرتبطة</h2>
              <div className="space-y-1.5">
                {customer.linkedChannels.map((lc) => (
                  <div
                    key={lc.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] px-2.5 py-2 text-[12px]"
                  >
                    <ChannelBadge channel={lc.channel} subtle />
                    <span dir="ltr" className="font-mono text-[11.5px] text-[var(--ink-secondary)]">
                      {lc.handle}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <select
                  value={chType}
                  onChange={(e) => setChType(e.target.value as InboxChannelId)}
                  className="h-8.5 rounded-lg border border-[var(--border-hairline)] px-2 text-[12px]"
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
                  className="h-8.5 flex-1 min-w-0 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[12px]"
                />
              </div>
              <button
                type="button"
                disabled={!chHandle.trim()}
                onClick={() => {
                  onLinkChannel(chType, chHandle.trim());
                  setChHandle('');
                }}
                className="h-8 rounded-lg border border-[var(--border-hairline)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)] disabled:opacity-45"
              >
                ربط قناة
              </button>
            </section>

            {/* Preferences (screenshot 07) */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-2.5">
              <h2 className="text-[13.5px] font-bold text-[var(--ink-primary)]">تفضيلات التواصل</h2>
              {(
                [
                  ['marketing', 'رسائل تسويقية'],
                  ['whatsappNotifications', 'إشعارات واتساب'],
                  ['emailUpdates', 'البريد الإلكتروني'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between text-[12.5px] text-[var(--ink-secondary)]"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={customer.preferences[key]}
                    onChange={() => onTogglePreference(key)}
                    className="h-4 w-4 rounded accent-[#FF6700]"
                  />
                </label>
              ))}
            </section>

            {/* Saved Addresses (screenshot 07) */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-3">
              <h2 className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[var(--ink-primary)]">
                <MapPin className="h-4 w-4 text-[#FF6700]" />
                <span>العناوين</span>
              </h2>
              {customer.addresses.length === 0 ? (
                <p className="text-[12px] text-[var(--ink-muted)]">لا توجد عناوين محفوظة.</p>
              ) : (
                <div className="space-y-2">
                  {customer.addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-hairline)] p-2.5 text-[12px]"
                    >
                      <div>
                        <div className="font-semibold text-[var(--ink-primary)]">
                          {addr.label}{' '}
                          {addr.isDefault && (
                            <span className="ms-1 rounded bg-[#FF6700]/10 px-1.5 py-0.5 text-[10px] text-[#FF6700]">
                              افتراضي للملء التلقائي
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[var(--ink-secondary)]">{addr.street}</div>
                        <div className="text-[11px] text-[var(--ink-muted)]">{addr.city}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAddress(addr.id)}
                        aria-label="حذف العنوان"
                        className="text-[var(--ink-muted)] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="التسمية (المنزل / العمل)"
                  className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] px-3 text-[12px]"
                />
                <input
                  type="text"
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="العنوان التفصيلي"
                  className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] px-3 text-[12px]"
                />
                <input
                  type="text"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="المدينة"
                  className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] px-3 text-[12px]"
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
                  }}
                  className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[12px] font-medium hover:bg-[var(--surface-hover)] disabled:opacity-45"
                >
                  + إضافة عنوان
                </button>
              </div>
            </section>
          </div>

          {/* Orders, Notes, Linked Convs, Activity Timeline (7 cols) */}
          <div className="space-y-4 lg:col-span-7">
            {/* Unified Orders History (single action opens full PlaceOrderModal with autofill & store picker) */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[var(--ink-primary)]">
                  <Package className="h-4 w-4 text-[#FF6700]" />
                  <span>سجل الطلبات</span>
                </h2>
                <button
                  type="button"
                  onClick={onOpenPlaceOrder}
                  className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3.5 text-[12px] font-semibold text-white transition hover:bg-[#e85d00]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>إضافة طلب</span>
                </button>
              </div>

              {customerOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-hairline)] py-6 text-center text-[12px] text-[var(--ink-muted)]">
                  لا توجد طلبات مسجلة لهذا العميل بعد. اضغط «إضافة طلب» لاختيار المتجر وملء البيانات تلقائياً.
                </div>
              ) : (
                <div className="space-y-2">
                  {customerOrders.map((ord) => {
                    const meta = ORDER_STATUS_META[ord.status];
                    return (
                      <div
                        key={ord.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] p-3 text-[12.5px]"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span dir="ltr" className="font-mono font-semibold text-[var(--ink-primary)]">
                              {ord.orderNumber}
                            </span>
                            <span className={cn('rounded-md px-2 py-0.5 text-[10.5px] font-medium', meta.badgeClass)}>
                              {meta.labelAr}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[var(--ink-secondary)]">
                            {ord.productName} {ord.variant ? `· ${ord.variant}` : ''} ·{' '}
                            <span dir="ltr" className="inline-block tabular-nums">
                              ×{ord.quantity}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            {ord.storeName}
                            {ord.shippingCity ? ` · ${ord.shippingCity}` : ''}
                            {ord.trackingNumber ? ` · ` : ''}
                            {ord.trackingNumber && (
                              <span dir="ltr" className="font-mono">
                                #{ord.trackingNumber}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="font-semibold text-[var(--ink-primary)] tabular-nums">
                          {formatCurrency(ord.totalAmount, ord.currency)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Internal Notes */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-3">
              <h2 className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[var(--ink-primary)]">
                <StickyNote className="h-4 w-4 text-[#FF6700]" />
                <span>الملاحظات الداخلية</span>
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="اكتب ملاحظة حول العميل أو تفضيلاته..."
                  className="h-9 flex-1 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!noteDraft.trim()}
                  onClick={() => {
                    onAddNote(noteDraft.trim());
                    setNoteDraft('');
                  }}
                  className="h-9 shrink-0 rounded-lg bg-[#FF6700] px-3.5 text-[12px] font-medium text-white disabled:opacity-45"
                >
                  إضافة ملاحظة
                </button>
              </div>
              {customer.notes.length === 0 ? (
                <p className="text-[12px] text-[var(--ink-muted)]">لا توجد ملاحظات بعد.</p>
              ) : (
                <div className="space-y-2">
                  {customer.notes.map((n) => {
                    const isEditingNote = editingNoteId === n.id;
                    return (
                      <div
                        key={n.id}
                        className="rounded-xl border border-amber-400/35 bg-amber-50/45 p-3 text-[12.5px] dark:bg-amber-500/5"
                      >
                        {isEditingNote ? (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={editingNoteText}
                              autoFocus
                              onChange={(e) => setEditingNoteText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') setEditingNoteId(null);
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  if (editingNoteText.trim()) {
                                    onUpdateNote(n.id, editingNoteText.trim());
                                    setEditingNoteId(null);
                                  }
                                }
                              }}
                              className="w-full resize-none rounded-lg border border-[#FF6700]/60 bg-[var(--surface-card)] p-2.5 text-[12.5px] focus:outline-none"
                            />
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingNoteId(null)}
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[11.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                              >
                                <X className="h-3 w-3" />
                                <span>إلغاء</span>
                              </button>
                              <button
                                type="button"
                                disabled={!editingNoteText.trim()}
                                onClick={() => {
                                  if (!editingNoteText.trim()) return;
                                  onUpdateNote(n.id, editingNoteText.trim());
                                  setEditingNoteId(null);
                                }}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#FF6700] px-3 text-[11.5px] font-semibold text-white hover:bg-[#e85d00] disabled:opacity-45"
                              >
                                <Check className="h-3 w-3" />
                                <span>حفظ</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-[var(--ink-primary)] whitespace-pre-wrap">{n.content}</p>
                            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                              <span>
                                {n.authorName} · {formatInboxTime(n.updatedAt ?? n.createdAt)}
                                {n.updatedAt ? ' (معدلة)' : ''}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNoteId(n.id);
                                    setEditingNoteText(n.content);
                                  }}
                                  aria-label="تعديل الملاحظة"
                                  title="تعديل الملاحظة"
                                  className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] text-[var(--ink-secondary)] hover:bg-amber-500/15 hover:text-[#FF6700]"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>تعديل</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteNote(n.id)}
                                  aria-label="حذف الملاحظة"
                                  title="حذف الملاحظة"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-rose-500/15 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3 w-3" />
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

            {/* Linked Conversations */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-2.5">
              <h2 className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[var(--ink-primary)]">
                <MessageSquare className="h-4 w-4 text-[#FF6700]" />
                <span>المحادثات المرتبطة</span>
              </h2>
              {linkedConvs.length === 0 ? (
                <p className="text-[12px] text-[var(--ink-muted)]">لا توجد محادثات مرتبطة.</p>
              ) : (
                linkedConvs.map((conv) => {
                  const last = conv.messages[conv.messages.length - 1];
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => onOpenConversation(conv.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-3 text-start transition hover:bg-[var(--surface-hover)]"
                    >
                      <div className="min-w-0">
                        <ChannelBadge channel={conv.channel} subtle />
                        <div className="mt-1 truncate text-[12.5px] text-[var(--ink-primary)]">
                          {last?.content ?? 'لا توجد رسائل بعد'}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-[var(--ink-muted)] tabular-nums">
                        {formatInboxTime(conv.updatedAt)}
                      </span>
                    </button>
                  );
                })
              )}
            </section>

            {/* Activity Timeline */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 space-y-2.5">
              <h2 className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[var(--ink-primary)]">
                <Clock className="h-4 w-4 text-[#FF6700]" />
                <span>الخط الزمني للنشاط</span>
              </h2>
              <div className="space-y-2">
                {customer.activities.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)]/50 pb-2 text-[12.5px] last:border-b-0 last:pb-0"
                  >
                    <span className="text-[var(--ink-primary)]">{act.text}</span>
                    <span className="shrink-0 text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {formatInboxTime(act.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
