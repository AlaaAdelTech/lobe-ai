/**
 * @file src/features/inbox/components/InboxModals.tsx
 * @description All interactive modals for the Omnichannel Inbox module:
 * TransferConversationModal (screenshots 04 & 05), AddCustomerModal (10),
 * NewConversationModal, PlaceOrderModal (connected store selector + customer autofill),
 * DelegateAgentModal (assign agent mission to customer or segment),
 * and InboxSettingsModal (11: agents, keys, folders, team, connected stores).
 */

import { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  FolderPlus,
  KeyRound,
  Plus,
  Send,
  ShoppingBag,
  Store,
  Target,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { Agent } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import { autofillOrderFromCustomer, INBOX_CHANNELS } from '../inboxLogic';
import type {
  ConnectedStore,
  InboxAgentConfig,
  InboxChannelId,
  InboxConversation,
  InboxCustomer,
  InboxFolder,
  InboxTeamMember,
} from '../types';
import { CustomerAvatar, InboxModalShell } from './InboxPrimitives';

/* =========================================================================
 * 1. Transfer Conversation Modal (screenshots 04 & 05)
 * ========================================================================= */
export function TransferConversationModal({
  open,
  teamMembers,
  onClose,
  onAddTeamMember,
  onTransfer,
}: {
  open: boolean;
  teamMembers: InboxTeamMember[];
  onClose: () => void;
  onAddTeamMember: (payload: { name: string; role: string; handle: string }) => InboxTeamMember;
  onTransfer: (memberId: string, comment: string) => void;
}) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>(teamMembers[0]?.id ?? '');
  const [comment, setComment] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newHandle, setNewHandle] = useState('');

  useEffect(() => {
    if (open && !selectedMemberId && teamMembers[0]) {
      setSelectedMemberId(teamMembers[0].id);
    }
  }, [open, selectedMemberId, teamMembers]);

  const handleAddMember = () => {
    if (!newName.trim() || !newHandle.trim()) return;
    const created = onAddTeamMember({
      name: newName.trim(),
      role: newRole.trim() || 'عضو فريق',
      handle: newHandle.trim(),
    });
    setSelectedMemberId(created.id);
    setNewName('');
    setNewRole('');
    setNewHandle('');
    setShowAddForm(false);
  };

  return (
    <InboxModalShell
      open={open}
      title="تحويل المحادثة إلى عضو في الفريق"
      description="يعتمد على بنية الفريق المتصلة بالمنصة. سيتم حفظ تعليقك كملاحظة داخلية مع إشارة للزميل."
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--ink-primary)]">اختر الزميل</span>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#FF6700]/40 bg-[#FF6700]/8 px-3 text-[12px] font-medium text-[#FF6700] hover:bg-[#FF6700]/14"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>إضافة عضو للفريق</span>
          </button>
        </div>

        {/* Inline Add Team Member form (screenshot 05) */}
        {showAddForm && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 space-y-2.5">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="اسم الزميل"
                className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
              />
              <input
                type="text"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder="الدور الوظيفي"
                className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={newHandle}
                onChange={(e) => setNewHandle(e.target.value)}
                placeholder="المعرّف (@handle)"
                className="h-9 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddMember}
                disabled={!newName.trim() || !newHandle.trim()}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white hover:bg-[#e85d00] disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة</span>
              </button>
            </div>
          </div>
        )}

        {/* Team Member Picker */}
        {teamMembers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-5 text-center text-[12.5px] text-[var(--ink-muted)]">
            لم يتم استلام أعضاء فريق من المنصة بعد. يمكنك إضافة عضو يدوياً أعلاه.
          </div>
        ) : (
          <div className="space-y-1.5">
            {teamMembers.map((member) => {
              const selected = member.id === selectedMemberId;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setSelectedMemberId(member.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-start transition',
                    selected
                      ? 'border-[#FF6700] bg-[#FF6700]/6'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CustomerAvatar name={member.name} color={member.color} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
                        {member.name}
                      </div>
                      <div className="truncate text-[11.5px] text-[var(--ink-muted)]">
                        {member.role} · <span dir="ltr">{member.handle}</span>
                      </div>
                    </div>
                  </div>
                  {selected && <Check className="h-4 w-4 shrink-0 text-[#FF6700]" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Internal comment */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-[var(--ink-primary)]">
            تعليق للزميل (داخلي)
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="اشرح السياق أو المطلوب من الزميل عند الرد على العميل..."
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={!selectedMemberId}
            onClick={() => {
              if (!selectedMemberId) return;
              onTransfer(selectedMemberId, comment);
              setComment('');
              onClose();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white hover:bg-[#e85d00] disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            <span>تحويل وإرسال الإشارة</span>
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 2. Add Customer Modal (screenshot 10)
 * ========================================================================= */
export function AddCustomerModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    phone: string;
    email: string;
    city: string;
    country: string;
    tags: string[];
  }) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');

  const handleSave = () => {
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      country: country.trim(),
      tags: tagsRaw
        .split(/[,،]/)
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setName('');
    setPhone('');
    setEmail('');
    setCity('');
    setCountry('');
    setTagsRaw('');
    onClose();
  };

  return (
    <InboxModalShell open={open} title="إضافة عميل جديد" onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
            الاسم الكامل *
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] focus:border-[#FF6700] focus:outline-none"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              الهاتف
            </label>
            <input
              type="text"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] focus:border-[#FF6700] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] focus:border-[#FF6700] focus:outline-none"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              المدينة
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] focus:border-[#FF6700] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              الدولة
            </label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] focus:border-[#FF6700] focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
            الوسوم (مفصولة بفاصلة)
          </label>
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="VIP, جملة"
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] focus:border-[#FF6700] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={handleSave}
            className="h-9 rounded-lg bg-[#FF6700] px-5 text-[12.5px] font-medium text-white hover:bg-[#e85d00] disabled:opacity-45"
          >
            إنشاء
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 3. New Conversation Modal
 * ========================================================================= */
export function NewConversationModal({
  open,
  customers,
  folders,
  onClose,
  onCreate,
  onQuickAddCustomer,
}: {
  open: boolean;
  customers: InboxCustomer[];
  folders: InboxFolder[];
  onClose: () => void;
  onCreate: (payload: {
    customerId: string;
    channel: InboxChannelId;
    folderId: string | null;
    initialMessage: string;
  }) => void;
  onQuickAddCustomer: (name: string, phone: string) => string;
}) {
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [newCustomerMode, setNewCustomerMode] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [channel, setChannel] = useState<InboxChannelId>('whatsapp');
  const [folderId, setFolderId] = useState<string>('');
  const [initialMessage, setInitialMessage] = useState('');

  useEffect(() => {
    if (open && !customerId && customers[0]) setCustomerId(customers[0].id);
  }, [open, customerId, customers]);

  const handleSubmit = () => {
    let targetId = customerId;
    if (newCustomerMode) {
      if (!newName.trim()) return;
      targetId = onQuickAddCustomer(newName.trim(), newPhone.trim());
    }
    if (!targetId) return;
    onCreate({
      customerId: targetId,
      channel,
      folderId: folderId || null,
      initialMessage: initialMessage.trim(),
    });
    setInitialMessage('');
    setNewName('');
    setNewPhone('');
    setNewCustomerMode(false);
    onClose();
  };

  return (
    <InboxModalShell open={open} title="بدء محادثة جديدة" onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <label className="text-[12.5px] font-semibold text-[var(--ink-primary)]">العميل</label>
          <button
            type="button"
            onClick={() => setNewCustomerMode((v) => !v)}
            className="text-[11.5px] font-medium text-[#FF6700] hover:underline"
          >
            {newCustomerMode ? 'اختيار عميل حالي' : '+ إنشاء عميل جديد'}
          </button>
        </div>

        {newCustomerMode ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="اسم العميل *"
              className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
            />
            <input
              type="text"
              dir="ltr"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+20..."
              className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
            />
          </div>
        ) : (
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] focus:border-[#FF6700] focus:outline-none"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `(\u202A${c.phone}\u202C)` : ''}
              </option>
            ))}
          </select>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              القناة
            </label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as InboxChannelId)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
            >
              {INBOX_CHANNELS.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.labelAr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              المجلد (اختياري)
            </label>
            <select
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
            >
              <option value="">بدون مجلد</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
            أول رسالة من العميل (اختياري)
          </label>
          <textarea
            rows={2}
            value={initialMessage}
            onChange={(e) => setInitialMessage(e.target.value)}
            placeholder="مثال: أريد الاستفسار عن أسعار الجملة..."
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-[12.5px] text-[var(--ink-secondary)]"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-9 rounded-lg bg-[#FF6700] px-5 text-[12.5px] font-medium text-white hover:bg-[#e85d00]"
          >
            بدء المحادثة
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 4. Place Order Modal (Store Picker + Customer Autofill + Save-for-Future)
 * ========================================================================= */
export function PlaceOrderModal({
  open,
  customers,
  stores,
  defaultCustomerId,
  onClose,
  onOpenStoreSettings,
  onSubmit,
}: {
  open: boolean;
  customers: InboxCustomer[];
  stores: ConnectedStore[];
  defaultCustomerId?: string | null;
  onClose: () => void;
  onOpenStoreSettings: () => void;
  onSubmit: (payload: {
    customerId: string;
    storeId: string | null;
    productName: string;
    variant: string;
    quantity: number;
    totalAmount: number;
    trackingNumber?: string;
    shippingAddress: string;
    shippingCity: string;
    phone?: string;
    email?: string;
    country?: string;
    notes?: string;
    saveCustomerForAutofill: boolean;
  }) => void;
}) {
  const connectedStores = stores.filter((s) => s.connected);
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? customers[0]?.id ?? '');
  const [storeId, setStoreId] = useState<string>(connectedStores[0]?.id ?? '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [country, setCountry] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [productName, setProductName] = useState('');
  const [variant, setVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [totalAmount, setTotalAmount] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [saveForAutofill, setSaveForAutofill] = useState(true);

  const applyAutofill = (custId: string) => {
    const cust = customers.find((c) => c.id === custId);
    if (!cust) return;
    const fill = autofillOrderFromCustomer(cust);
    setPhone(fill.phone);
    setEmail(fill.email);
    setShippingCity(fill.shippingCity);
    setCountry(fill.country);
    setShippingAddress(fill.shippingAddress);
  };

  useEffect(() => {
    if (!open) return;
    const cid = defaultCustomerId || customers[0]?.id || '';
    setCustomerId(cid);
    if (cid) applyAutofill(cid);
    setStoreId(connectedStores[0]?.id ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultCustomerId]);

  const handleSave = () => {
    if (!customerId || !productName.trim()) return;
    onSubmit({
      customerId,
      storeId: storeId || null,
      productName: productName.trim(),
      variant: variant.trim(),
      quantity: Math.max(1, Number(quantity) || 1),
      totalAmount: Math.max(0, Number(totalAmount) || 0),
      trackingNumber: trackingNumber.trim() || undefined,
      shippingAddress: shippingAddress.trim(),
      shippingCity: shippingCity.trim(),
      phone: phone.trim(),
      email: email.trim(),
      country: country.trim(),
      notes: notes.trim() || undefined,
      saveCustomerForAutofill: saveForAutofill,
    });
    setProductName('');
    setVariant('');
    setQuantity(1);
    setTotalAmount('');
    setTrackingNumber('');
    setNotes('');
    onClose();
  };

  return (
    <InboxModalShell
      open={open}
      title="تسجيل طلب جديد من متجر مربوط"
      description="اختر المتجر المربوط أو اطلب مباشرة، مع ملء بيانات العميل تلقائياً وحفظها للاستخدام المستقبلي."
      onClose={onClose}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Connected Store Selector */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
              اختر المتجر
            </label>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStoreSettings();
              }}
              className="text-[11.5px] font-medium text-[#FF6700] hover:underline"
            >
              إدارة ربط المتاجر
            </button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {connectedStores.map((st) => {
              const active = storeId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStoreId(st.id)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border p-2.5 text-start transition',
                    active
                      ? 'border-[#FF6700] bg-[#FF6700]/6'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: st.accentColor }}
                  >
                    <Store className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-semibold text-[var(--ink-primary)]">
                      {st.name}
                    </div>
                    <div dir="ltr" className="truncate text-[11px] text-[var(--ink-muted)]">
                      {st.domain}
                    </div>
                  </div>
                  {active && <Check className="h-4 w-4 shrink-0 text-[#FF6700]" />}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setStoreId('')}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border p-2.5 text-start transition sm:col-span-2',
                storeId === ''
                  ? 'border-[#FF6700] bg-[#FF6700]/6'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)]'
              )}
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-active)] text-[var(--ink-secondary)]">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                  طلب مباشر (بدون متجر)
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">تسجيل يدوي في السجل</div>
              </div>
              {storeId === '' && <Check className="h-4 w-4 shrink-0 text-[#FF6700]" />}
            </button>
          </div>
        </div>

        {/* Customer Selector with Autofill */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
              بيانات العميل (ملء تلقائي)
            </label>
            <button
              type="button"
              onClick={() => applyAutofill(customerId)}
              className="text-[11.5px] font-medium text-[#FF6700] hover:underline"
            >
              إعادة الملء من الملف المحفوظ
            </button>
          </div>
          <select
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              applyAutofill(e.target.value);
            }}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `— \u202A${c.phone}\u202C` : ''}
              </option>
            ))}
          </select>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="رقم الهاتف"
              className="h-8.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-end text-[12px] tabular-nums focus:border-[#FF6700] focus:outline-none"
            />
            <input
              type="text"
              value={shippingCity}
              onChange={(e) => setShippingCity(e.target.value)}
              placeholder="المدينة"
              className="h-8.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] focus:border-[#FF6700] focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            placeholder="عنوان التوصيل التفصيلي"
            className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] focus:border-[#FF6700] focus:outline-none"
          />

          <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--ink-secondary)]">
            <input
              type="checkbox"
              checked={saveForAutofill}
              onChange={(e) => setSaveForAutofill(e.target.checked)}
              className="h-4 w-4 rounded accent-[#FF6700]"
            />
            <span>حفظ/تحديث بيانات العميل والعنوان للملء التلقائي مستقبلاً</span>
          </label>
        </div>

        {/* Product Details */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          <input
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="اسم المنتج *"
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          />
          <input
            type="text"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            placeholder="المقاس / اللون"
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            placeholder="الكمية"
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            placeholder="الإجمالي"
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          />
          <input
            type="text"
            dir="ltr"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder="رقم التتبع (اختياري)"
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          />
        </div>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="ملاحظات على الطلب (اختياري)"
          className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
        />

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-[12.5px] text-[var(--ink-secondary)]"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={!customerId || !productName.trim()}
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FF6700] px-5 text-[12.5px] font-medium text-white hover:bg-[#e85d00] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>تأكيد وتسجيل الطلب</span>
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 5. Delegate Agent Mission Modal (per-user scoped + import external workspace agents)
 * ========================================================================= */
export function DelegateAgentModal({
  open,
  agents,
  workspaceAgents,
  currentMember,
  folders,
  activeConversation,
  activeCustomer,
  onClose,
  onHostWorkspaceAgent,
  onDelegate,
}: {
  open: boolean;
  agents: InboxAgentConfig[];
  workspaceAgents: Agent[];
  currentMember: InboxTeamMember | null;
  folders: InboxFolder[];
  activeConversation: InboxConversation | null;
  activeCustomer: InboxCustomer | null;
  onClose: () => void;
  onHostWorkspaceAgent: (wsAgent: Agent, responsibleMemberId: string) => void;
  onDelegate: (payload: {
    agentId: string;
    responsibleMemberId: string;
    targetType: 'conversation' | 'segment';
    targetId: string;
    targetLabel: string;
    goal: string;
    autoReply: boolean;
    insertOpeningDraft: boolean;
  }) => void;
}) {
  const myAgents = agents.filter(
    (a) =>
      a.isDefault ||
      !a.responsibleMemberId ||
      !currentMember ||
      a.responsibleMemberId === currentMember.id
  );
  const hostedWorkspaceIds = new Set(
    agents.map((a) => a.workspaceAgentId).filter((v): v is string => Boolean(v))
  );
  const importableWorkspaceAgents = workspaceAgents.filter(
    (wa) => !hostedWorkspaceIds.has(wa.id)
  );

  const [agentId, setAgentId] = useState(myAgents[0]?.id ?? '');
  const [targetType, setTargetType] = useState<'conversation' | 'segment'>('conversation');
  const [segmentId, setSegmentId] = useState(folders[0]?.id ?? 'all-vip');
  const [goal, setGoal] = useState('');
  const [autoReply, setAutoReply] = useState(true);
  const [insertOpeningDraft, setInsertOpeningDraft] = useState(true);
  const [showImport, setShowImport] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (myAgents[0] && !myAgents.some((a) => a.id === agentId)) {
      setAgentId(myAgents[0].id);
    } else if (!agentId && myAgents[0]) {
      setAgentId(myAgents[0].id);
    }
    setTargetType(activeConversation ? 'conversation' : 'segment');
    setShowImport(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeConversation, agents.length]);

  const ownerName = currentMember?.name ?? 'Team';
  const ownerId = currentMember?.id ?? 'unassigned';

  const handleConfirm = () => {
    const chosenId = agentId || myAgents[0]?.id;
    if (!chosenId || !goal.trim()) return;
    const isConv = targetType === 'conversation' && activeConversation && activeCustomer;
    const folder = folders.find((f) => f.id === segmentId);
    onDelegate({
      agentId: chosenId,
      responsibleMemberId: ownerId,
      targetType: isConv ? 'conversation' : 'segment',
      targetId: isConv ? activeConversation.id : segmentId,
      targetLabel: isConv ? activeCustomer.name : folder?.name ?? 'مجموعة العملاء',
      goal: goal.trim(),
      autoReply,
      insertOpeningDraft: Boolean(isConv && insertOpeningDraft),
    });
    setGoal('');
    onClose();
  };

  return (
    <InboxModalShell
      open={open}
      title="توكيل وكيلك بمهمة محددة"
      description="التوكيل خاص بحسابك فقط؛ لا يمكن توكيل وكيل خاص بموظف آخر. تظهر اقتراحات وكيلك في صندوق الرد لتراجعها وترسلها بنفسك."
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-3.5">
        {/* Current owner read-only badge (no employee picker) */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FF6700]/25 bg-[#FF6700]/5 px-3 py-2 text-[12px]">
          <span className="text-[var(--ink-secondary)]">الوكلاء الخاصة بك — يظهر ردك في الشات باسم:</span>
          <bdi
            dir="ltr"
            className="shrink-0 rounded-md bg-[#FF6700]/12 px-2 py-0.5 font-semibold text-[#FF6700]"
          >
            Agent - {ownerName}
          </bdi>
        </div>

        {/* Agent picker + inline import external workspace agents */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[12px] font-medium text-[var(--ink-secondary)]">
              اختر وكيلك
            </label>
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#FF6700]/35 bg-[#FF6700]/8 px-2.5 py-1 text-[11px] font-semibold text-[#FF6700] transition hover:bg-[#FF6700]/15"
            >
              <Plus className="h-3 w-3" />
              <span>استيراد وكلاء من مساحتي الخارجية</span>
            </button>
          </div>

          <select
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          >
            {myAgents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} {a.isDefault ? '(افتراضي)' : a.source === 'workspace' ? '(مستورد من مساحتك)' : ''}
              </option>
            ))}
          </select>

          {showImport && (
            <div className="rounded-xl border border-dashed border-[#FF6700]/40 bg-[var(--surface-sidebar)]/50 p-2.5 space-y-2">
              <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                وكلاؤك المتاحون خارج خدمة العملاء ({importableWorkspaceAgents.length})
              </div>
              {importableWorkspaceAgents.length === 0 ? (
                <p className="text-[11px] text-[var(--ink-muted)]">
                  تم استيراد جميع وكلاء مساحتك الخارجية بالفعل، أو يمكنك إنشاء وكيل جديد من الصفحة الرئيسية.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {importableWorkspaceAgents.map((wa) => (
                    <div
                      key={wa.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white"
                          style={{ backgroundColor: wa.color || '#FF6700' }}
                        >
                          <Bot className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[12px] font-semibold text-[var(--ink-primary)]">
                            {wa.name}
                          </div>
                          {wa.role && (
                            <div className="truncate text-[10.5px] text-[var(--ink-muted)]">
                              {wa.role}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onHostWorkspaceAgent(wa, ownerId);
                          setShowImport(false);
                        }}
                        className="shrink-0 rounded-md bg-[#FF6700] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#e85d00]"
                      >
                        استيراد
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Target scope */}
        <div className="flex rounded-xl bg-[var(--surface-sidebar)] p-1">
          <button
            type="button"
            disabled={!activeConversation}
            onClick={() => setTargetType('conversation')}
            className={cn(
              'flex-1 rounded-lg py-1.5 text-[12px] font-medium transition disabled:opacity-45',
              targetType === 'conversation'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)]'
            )}
          >
            عميل المحادثة الحالية
          </button>
          <button
            type="button"
            onClick={() => setTargetType('segment')}
            className={cn(
              'flex-1 rounded-lg py-1.5 text-[12px] font-medium transition',
              targetType === 'segment'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)]'
            )}
          >
            مجموعة / مجلد عملاء
          </button>
        </div>

        {targetType === 'segment' && (
          <select
            value={segmentId}
            onChange={(e) => setSegmentId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px]"
          >
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                مجلد: {f.name}
              </option>
            ))}
          </select>
        )}

        <div>
          <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
            وصف المهمة / الهدف
          </label>
          <textarea
            rows={3}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="مثال: اقفل صفقة باقة المتجر السنوية مع خصم 10% وتأكيد عنوان الشحن..."
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[12.5px] focus:border-[#FF6700] focus:outline-none"
          />
        </div>

        <div className="space-y-2 text-[12px] text-[var(--ink-secondary)]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={autoReply}
              onChange={(e) => setAutoReply(e.target.checked)}
              className="h-4 w-4 rounded accent-[#FF6700]"
            />
            <span>اقتراح ردود ذكية تلقائياً في المسودة للمراجعة قبل الإرسال</span>
          </label>
          {targetType === 'conversation' && activeConversation && (
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={insertOpeningDraft}
                onChange={(e) => setInsertOpeningDraft(e.target.checked)}
                className="h-4 w-4 rounded accent-[#FF6700]"
              />
              <span>إدراج مسودة افتتاحية في صندوق الرد (لا تُرسل تلقائياً)</span>
            </label>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-[12.5px] text-[var(--ink-secondary)]"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={!goal.trim()}
            onClick={handleConfirm}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FF6700] px-5 text-[12.5px] font-medium text-white hover:bg-[#e85d00] disabled:opacity-45"
          >
            <Target className="h-3.5 w-3.5" />
            <span>تفعيل التوكيل</span>
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 6. Inbox Settings Modal (screenshot 11 sections + Connected Stores)
 * ========================================================================= */
export type InboxSettingsTab = 'agents' | 'keys' | 'folders' | 'team' | 'stores';

export function InboxSettingsModal({
  open,
  initialTab,
  agents,
  workspaceAgents = [],
  teamMembers,
  folders,
  stores,
  onClose,
  onAddAgent,
  onHostWorkspaceAgent,
  onUpdateAgent,
  onDeleteAgent,
  onOpenWorkspaceAgents,
  onAddMember,
  onDeleteMember,
  onAddFolder,
  onDeleteFolder,
  onToggleStore,
}: {
  open: boolean;
  initialTab: InboxSettingsTab;
  agents: InboxAgentConfig[];
  workspaceAgents?: Agent[];
  teamMembers: InboxTeamMember[];
  folders: InboxFolder[];
  stores: ConnectedStore[];
  onClose: () => void;
  onAddAgent: (payload: { name: string; responsibleMemberId: string | null }) => void;
  onHostWorkspaceAgent?: (wsAgent: Agent, responsibleMemberId: string | null) => void;
  onUpdateAgent: (agentId: string, partial: Partial<InboxAgentConfig>) => void;
  onDeleteAgent?: (agentId: string) => void;
  onOpenWorkspaceAgents?: () => void;
  onAddMember: (payload: { name: string; role: string; handle: string }) => void;
  onDeleteMember: (memberId: string) => void;
  onAddFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onToggleStore: (storeId: string) => void;
}) {
  const [tab, setTab] = useState<InboxSettingsTab>(initialTab);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentOwner, setNewAgentOwner] = useState(teamMembers[0]?.id ?? '');
  const [newFolderName, setNewFolderName] = useState('');
  const [mName, setMName] = useState('');
  const [mRole, setMRole] = useState('');
  const [mHandle, setMHandle] = useState('');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const tabs: Array<{ id: InboxSettingsTab; label: string; icon: typeof Bot }> = [
    { id: 'agents', label: 'الوكلاء والإيجنت', icon: Bot },
    { id: 'keys', label: 'مفاتيح الوكلاء', icon: KeyRound },
    { id: 'folders', label: 'المجلدات والشارات', icon: FolderPlus },
    { id: 'team', label: 'فريق العمل', icon: Users },
    { id: 'stores', label: 'المتاجر المربوطة', icon: Store },
  ];

  const hostedWsIds = new Set(
    agents.map((a) => a.workspaceAgentId).filter(Boolean) as string[]
  );

  return (
    <InboxModalShell open={open} title="إعدادات مركز خدمة العملاء" onClose={onClose} maxWidth="max-w-2xl">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1 rounded-xl bg-[var(--surface-sidebar)] p-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition',
                  tab === item.id
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'agents' && (
          <div className="space-y-4">
            {/* Onboarding Guide */}
            <div className="rounded-xl border border-[#FF6700]/25 bg-[#FF6700]/6 p-3.5 space-y-2">
              <div className="text-[13px] font-bold text-[var(--ink-primary)]">
                كيف تضيف أو تستضيف وكلاء في خدمة العملاء؟
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[12px] leading-relaxed text-[var(--ink-secondary)]">
                <li>
                  الوكيل الافتراضي <strong className="text-[var(--ink-primary)]">Zinok Customer</strong> مخصص لخدمة العملاء وجاهز للعمل فوراً.
                </li>
                <li>
                  يمكنك <strong>استضافة أي وكيل</strong> أنشأته بالفعل في مساحة عمل Zinok من القائمة أدناه بنقرة واحدة، أو <strong>إنشاء وكيل جديد</strong> مباشرة هنا.
                </li>
                <li>
                  عند رد أي وكيل داخل المحادثة، يظهر للعميل وللفريق فقط باسم{' '}
                  <span dir="ltr" className="font-semibold text-[#FF6700]">Agent - اسم الموظف</span>{' '}
                  دون إظهار اسم الوكيل الداخلي.
                </li>
              </ol>
              {onOpenWorkspaceAgents && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWorkspaceAgents();
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#FF6700]/40 bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[#FF6700] hover:bg-[#FF6700]/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>إنشاء وكيل جديد في مساحة العمل الرئيسية</span>
                </button>
              )}
            </div>

            {/* Active Agents in Customer Service */}
            <div className="space-y-2">
              <div className="text-[12px] font-semibold text-[var(--ink-muted)]">
                الوكلاء المفعّلون في خدمة العملاء ({agents.length})
              </div>
              {agents.map((ag) => (
                <div
                  key={ag.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: ag.color }}
                    >
                      <Bot className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                          {ag.name}
                        </span>
                        {ag.isDefault && (
                          <span className="rounded bg-[#FF6700]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#FF6700]">
                            افتراضي
                          </span>
                        )}
                        {ag.source === 'workspace' && (
                          <span className="rounded bg-sky-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                            مستضاف من مساحتك
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        يظهر في الشات بصيغة <span dir="ltr">Agent - اسم الموظف</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={ag.responsibleMemberId ?? ''}
                      onChange={(e) =>
                        onUpdateAgent(ag.id, { responsibleMemberId: e.target.value || null })
                      }
                      className="h-8 rounded-lg border border-[var(--border-hairline)] px-2 text-[12px]"
                    >
                      {teamMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAgent(ag.id, { autoReplyEnabled: !ag.autoReplyEnabled })
                      }
                      className={cn(
                        'h-8 rounded-lg px-2.5 text-[11.5px] font-medium',
                        ag.autoReplyEnabled
                          ? 'bg-emerald-500/12 text-emerald-700'
                          : 'bg-[var(--surface-active)] text-[var(--ink-muted)]'
                      )}
                    >
                      {ag.autoReplyEnabled ? 'رد تلقائي: مفعّل' : 'رد يدوي'}
                    </button>
                    {!ag.isDefault && onDeleteAgent && (
                      <button
                        type="button"
                        onClick={() => onDeleteAgent(ag.id)}
                        aria-label="إزالة الوكيل"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Host Existing Workspace Agents */}
            {workspaceAgents.length > 0 && onHostWorkspaceAgent && (
              <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
                <div className="text-[12px] font-semibold text-[var(--ink-muted)]">
                  استضافة وكلاء موجودين في مساحتك ({workspaceAgents.length})
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {workspaceAgents.map((wa) => {
                    const isHosted = hostedWsIds.has(wa.id);
                    return (
                      <div
                        key={wa.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{ backgroundColor: wa.color || '#FF6700' }}
                          >
                            <Bot className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-semibold text-[var(--ink-primary)]">
                              {wa.name}
                            </div>
                            <div className="truncate text-[10.5px] text-[var(--ink-muted)]">
                              {wa.role || 'وكيل مساحة العمل'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isHosted}
                          onClick={() => onHostWorkspaceAgent(wa, newAgentOwner || null)}
                          className={cn(
                            'h-7 shrink-0 rounded-lg px-2.5 text-[11px] font-semibold transition',
                            isHosted
                              ? 'bg-emerald-500/10 text-emerald-700 cursor-default'
                              : 'bg-[#FF6700] text-white hover:bg-[#e85d00]'
                          )}
                        >
                          {isHosted ? 'مستضاف ✓' : 'استضافة'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Create Custom Agent */}
            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
              <div className="text-[12px] font-semibold text-[var(--ink-muted)]">
                أو أنشئ وكيلاً مخصصاً لخدمة العملاء مباشرة
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newAgentName}
                  onChange={(e) => setNewAgentName(e.target.value)}
                  placeholder="اسم الوكيل الجديد..."
                  className="h-9 flex-1 min-w-[160px] rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px]"
                />
                <select
                  value={newAgentOwner}
                  onChange={(e) => setNewAgentOwner(e.target.value)}
                  className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[12.5px]"
                >
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      المسؤول: {m.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!newAgentName.trim()}
                  onClick={() => {
                    onAddAgent({
                      name: newAgentName.trim(),
                      responsibleMemberId: newAgentOwner || null,
                    });
                    setNewAgentName('');
                  }}
                  className="h-9 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white disabled:opacity-45"
                >
                  إنشاء
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'keys' && (
          <div className="space-y-2">
            {agents.map((ag) => (
              <div
                key={ag.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-3"
              >
                <div>
                  <div className="text-[13px] font-semibold text-[var(--ink-primary)]">{ag.name}</div>
                  <div dir="ltr" className="font-mono text-[11.5px] text-[var(--ink-muted)]">
                    {ag.apiKeyLabel}
                  </div>
                </div>
                <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  معرّف جاهز
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'folders' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="اسم المجلد أو الشارة..."
                className="h-9 flex-1 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px]"
              />
              <button
                type="button"
                disabled={!newFolderName.trim()}
                onClick={() => {
                  onAddFolder(newFolderName.trim());
                  setNewFolderName('');
                }}
                className="h-9 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white disabled:opacity-45"
              >
                إضافة مجلد
              </button>
            </div>
            <div className="space-y-1.5">
              {folders.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] px-3 py-2"
                >
                  <div className="flex items-center gap-2 text-[13px]">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                    <span>{f.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(f.id)}
                    aria-label="حذف المجلد"
                    className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'team' && (
          <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-4">
              <input
                type="text"
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                placeholder="الاسم"
                className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[12.5px]"
              />
              <input
                type="text"
                value={mRole}
                onChange={(e) => setMRole(e.target.value)}
                placeholder="الدور"
                className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[12.5px]"
              />
              <input
                type="text"
                dir="ltr"
                value={mHandle}
                onChange={(e) => setMHandle(e.target.value)}
                placeholder="@handle"
                className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[12.5px]"
              />
              <button
                type="button"
                disabled={!mName.trim() || !mHandle.trim()}
                onClick={() => {
                  onAddMember({ name: mName.trim(), role: mRole.trim(), handle: mHandle.trim() });
                  setMName('');
                  setMRole('');
                  setMHandle('');
                }}
                className="h-9 rounded-lg bg-[#FF6700] px-3 text-[12.5px] font-medium text-white disabled:opacity-45"
              >
                + عضو
              </button>
            </div>
            <div className="space-y-1.5">
              {teamMembers.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <CustomerAvatar name={m.name} color={m.color} size="sm" />
                    <div>
                      <div className="text-[13px] font-semibold">{m.name}</div>
                      <div className="text-[11.5px] text-[var(--ink-muted)]">
                        {m.role} · <span dir="ltr">{m.handle}</span>
                      </div>
                    </div>
                  </div>
                  {teamMembers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteMember(m.id)}
                      aria-label="حذف العضو"
                      className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'stores' && (
          <div className="space-y-2.5">
            {stores.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: st.accentColor }}
                  >
                    <Store className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
                      {st.name}
                    </div>
                    <div dir="ltr" className="truncate text-[11.5px] text-[var(--ink-muted)]">
                      {st.domain}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleStore(st.id)}
                  className={cn(
                    'h-8 shrink-0 rounded-lg px-3.5 text-[12px] font-medium transition',
                    st.connected
                      ? 'bg-emerald-500/12 text-emerald-700 hover:bg-rose-500/12 hover:text-rose-600'
                      : 'bg-[#FF6700] text-white hover:bg-[#e85d00]'
                  )}
                >
                  {st.connected ? 'مربوط' : 'ربط المتجر'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </InboxModalShell>
  );
}
