import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { BUSINESS, buildWhatsAppUrl, type ServiceId } from '../data/business';

type FulfillmentMode = 'delivery' | 'dropoff';

interface BookingOption {
  id: ServiceId;
  label: string;
  unit: string;
}

const BOOKING_OPTIONS: BookingOption[] = [
  { id: 'carpet', label: 'سجاد', unit: 'قطعة' },
  { id: 'blanket', label: 'بطاطين', unit: 'بطانية' },
  { id: 'car', label: 'سيارة', unit: 'سيارة' },
  { id: 'scooter', label: 'اسكوتر', unit: 'اسكوتر' },
  { id: 'motorcycle', label: 'موتوسيكل', unit: 'موتوسيكل' },
];

interface SavedOrder {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  mode: FulfillmentMode;
  address: string;
  items: Partial<Record<ServiceId, number>>;
  notes: string;
  message: string;
}

const STORAGE_KEY = 'awlad_kettana_orders_v1';

interface BookingSectionProps {
  externalServiceSelection: { id: ServiceId; nonce: number } | null;
}

function loadSavedOrders(): SavedOrder[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function BookingSection({ externalServiceSelection }: BookingSectionProps) {
  const [quantities, setQuantities] = useState<Partial<Record<ServiceId, number>>>({
    carpet: 1,
  });
  const [mode, setMode] = useState<FulfillmentMode>('delivery');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<SavedOrder | null>(null);
  const [savedOrders, setSavedOrders] = useState<SavedOrder[]>(loadSavedOrders);

  useEffect(() => {
    if (!externalServiceSelection) return;
    const { id } = externalServiceSelection;
    setQuantities((prev) => ({
      ...prev,
      [id]: prev[id] && prev[id]! > 0 ? prev[id] : 1,
    }));
    if (id === 'car' || id === 'scooter' || id === 'motorcycle') {
      setMode('dropoff');
    } else {
      setMode('delivery');
    }
    setSubmittedOrder(null);
    setError('');
  }, [externalServiceSelection]);

  const selectedEntries = useMemo(() => {
    return BOOKING_OPTIONS.filter((opt) => (quantities[opt.id] ?? 0) > 0).map((opt) => ({
      ...opt,
      count: quantities[opt.id] ?? 0,
    }));
  }, [quantities]);

  const formattedMessage = useMemo(() => {
    const lines: string[] = [`السلام عليكم ${BUSINESS.name}،`, 'أرغب في طلب خدمة:'];
    if (selectedEntries.length > 0) {
      for (const entry of selectedEntries) {
        lines.push(`- ${entry.label}: ${entry.count} ${entry.unit}`);
      }
    } else {
      lines.push('- (لم يتم تحديد الخدمة بعد)');
    }
    lines.push(
      `طريقة الخدمة: ${
        mode === 'delivery' ? 'استلام وتوصيل للمنزل' : 'سأحضر إلى مقر المغسلة'
      }`
    );
    if (name.trim()) lines.push(`الاسم: ${name.trim()}`);
    if (phone.trim()) lines.push(`رقم الموبايل: ${phone.trim()}`);
    if (mode === 'delivery' && address.trim()) lines.push(`العنوان: ${address.trim()}`);
    if (notes.trim()) lines.push(`ملاحظات: ${notes.trim()}`);
    return lines.join('\n');
  }, [address, mode, name, notes, phone, selectedEntries]);

  const whatsAppHref = useMemo(
    () => buildWhatsAppUrl(submittedOrder ? submittedOrder.message : formattedMessage),
    [formattedMessage, submittedOrder]
  );

  const toggleService = (id: ServiceId) => {
    setSubmittedOrder(null);
    setError('');
    setQuantities((prev) => {
      const next = { ...prev };
      if ((next[id] ?? 0) > 0) {
        delete next[id];
      } else {
        next[id] = 1;
      }
      return next;
    });
  };

  const adjustCount = (id: ServiceId, delta: number) => {
    setSubmittedOrder(null);
    setError('');
    setQuantities((prev) => {
      const current = prev[id] ?? 0;
      const nextVal = Math.max(0, Math.min(25, current + delta));
      const next = { ...prev };
      if (nextVal === 0) {
        delete next[id];
      } else {
        next[id] = nextVal;
      }
      return next;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (selectedEntries.length === 0) {
      setError('من فضلك اختر خدمة واحدة على الأقل.');
      return;
    }
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('من فضلك اكتب اسمك الكريم.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (!/^01[0125]\d{8}$/.test(digits)) {
      setError('من فضلك أدخل رقم موبايل مصري صحيح مكون من 11 رقماً (يبدأ بـ 01).');
      return;
    }
    if (mode === 'delivery' && address.trim().length < 5) {
      setError('من فضلك اكتب العنوان أو الشارع لاستلام الطلب.');
      return;
    }

    setError('');
    const order: SavedOrder = {
      id: `${Date.now()}`,
      createdAt: new Date().toLocaleDateString('ar-EG', {
        day: 'numeric',
        month: 'long',
      }),
      name: cleanName,
      phone: digits,
      mode,
      address: address.trim(),
      items: { ...quantities },
      notes: notes.trim(),
      message: formattedMessage,
    };

    const nextOrders = [order, ...savedOrders].slice(0, 5);
    setSavedOrders(nextOrders);
    setSubmittedOrder(order);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextOrders));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(submittedOrder ? submittedOrder.message : formattedMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const reuseOrder = (order: SavedOrder) => {
    setQuantities({ ...order.items });
    setMode(order.mode);
    setName(order.name);
    setPhone(order.phone);
    setAddress(order.address);
    setNotes(order.notes);
    setSubmittedOrder(null);
    setError('');
  };

  const clearHistory = () => {
    setSavedOrders([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <section
      id="booking"
      className="scroll-mt-20 border-t border-wash-line bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-wash-sky">طلب سريع وتوصيل</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-wash-navy sm:text-4xl">
            جهّز طلبك وأرسله مباشرة عبر واتساب
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            اختر الخدمات المطلوبة وحدد الاستلام من المنزل أو الحضور للمغسلة، وسيتحول طلبك
            إلى رسالة جاهزة لإرسالها فوراً إلى رقم المغسلة. السعر يُحدد حسب المقاس
            والكمية عند المعاينة أو الاتصال.
          </p>
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
          {/* Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border border-wash-line bg-wash-foam p-5 sm:p-8 lg:col-span-7"
          >
            {/* Service selection */}
            <div>
              <span className="block text-sm font-bold text-wash-navy">
                1. اختر الخدمات المطلوبة
              </span>
              <div className="mt-3 flex flex-wrap gap-2">
                {BOOKING_OPTIONS.map((opt) => {
                  const active = (quantities[opt.id] ?? 0) > 0;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleService(opt.id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-wash-deep bg-wash-deep text-white'
                          : 'border-wash-line bg-white text-wash-navy hover:border-wash-sky'
                      }`}
                    >
                      {active && <Check className="h-4 w-4 shrink-0" />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {selectedEntries.length > 0 && (
                <div className="mt-4 divide-y divide-wash-line border-y border-wash-line">
                  {selectedEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <span className="text-sm font-bold text-wash-navy">
                        {entry.label}
                        <span className="mr-2 text-xs font-normal text-slate-500">
                          ({entry.unit})
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adjustCount(entry.id, -1)}
                          aria-label={`إنقاص عدد ${entry.label}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-wash-line bg-white text-wash-navy transition-colors hover:border-wash-sky cursor-pointer"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold text-wash-navy tabular-nums">
                          {entry.count}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustCount(entry.id, 1)}
                          aria-label={`زيادة عدد ${entry.label}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-wash-line bg-white text-wash-navy transition-colors hover:border-wash-sky cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Fulfillment mode */}
            <div className="mt-6">
              <span className="block text-sm font-bold text-wash-navy">
                2. طريقة الخدمة
              </span>
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-wash-mist/70 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('delivery');
                    setSubmittedOrder(null);
                  }}
                  aria-pressed={mode === 'delivery'}
                  className={`min-h-[42px] rounded-lg px-3 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'delivery'
                      ? 'bg-white text-wash-deep shadow-sm'
                      : 'text-slate-600 hover:text-wash-navy'
                  }`}
                >
                  استلام وتوصيل
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('dropoff');
                    setSubmittedOrder(null);
                  }}
                  aria-pressed={mode === 'dropoff'}
                  className={`min-h-[42px] rounded-lg px-3 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'dropoff'
                      ? 'bg-white text-wash-deep shadow-sm'
                      : 'text-slate-600 hover:text-wash-navy'
                  }`}
                >
                  زيارة المغسلة
                </button>
              </div>
            </div>

            {/* Contact inputs */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customer-name"
                  className="mb-1.5 block text-sm font-bold text-wash-navy"
                >
                  الاسم
                </label>
                <input
                  id="customer-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                  placeholder="مثال: محمد علي"
                  className="min-h-[44px] w-full rounded-lg border border-wash-line bg-white px-3.5 text-sm text-wash-navy placeholder:text-slate-400 focus:border-wash-sky focus:outline-none focus:ring-2 focus:ring-wash-sky/20"
                />
              </div>

              <div>
                <label
                  htmlFor="customer-phone"
                  className="mb-1.5 block text-sm font-bold text-wash-navy"
                >
                  رقم الموبايل
                </label>
                <input
                  id="customer-phone"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setError('');
                  }}
                  placeholder="012XXXXXXXX"
                  className="min-h-[44px] w-full rounded-lg border border-wash-line bg-white px-3.5 text-right text-sm text-wash-navy tabular-nums placeholder:text-slate-400 focus:border-wash-sky focus:outline-none focus:ring-2 focus:ring-wash-sky/20"
                />
              </div>
            </div>

            {mode === 'delivery' && (
              <div className="mt-4">
                <label
                  htmlFor="customer-address"
                  className="mb-1.5 block text-sm font-bold text-wash-navy"
                >
                  العنوان داخل فيلمنج أو المنطقة القريبة
                </label>
                <input
                  id="customer-address"
                  type="text"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setError('');
                  }}
                  placeholder="الشارع، رقم العمارة، الدور أو علامة مميزة"
                  className="min-h-[44px] w-full rounded-lg border border-wash-line bg-white px-3.5 text-sm text-wash-navy placeholder:text-slate-400 focus:border-wash-sky focus:outline-none focus:ring-2 focus:ring-wash-sky/20"
                />
              </div>
            )}

            <div className="mt-4">
              <label
                htmlFor="customer-notes"
                className="mb-1.5 block text-sm font-bold text-wash-navy"
              >
                ملاحظات إضافية (اختياري)
              </label>
              <textarea
                id="customer-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: موعد الاستلام المناسب، أو نوع البقع أو السيارة"
                className="w-full rounded-lg border border-wash-line bg-white px-3.5 py-2.5 text-sm text-wash-navy placeholder:text-slate-400 focus:border-wash-sky focus:outline-none focus:ring-2 focus:ring-wash-sky/20"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
              >
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-wash-deep px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-wash-sky whitespace-nowrap shrink-0 cursor-pointer"
              >
                تجهيز الطلب وحفظه
              </button>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-wash-line bg-white px-5 py-2.5 text-sm font-bold text-wash-navy transition-colors hover:border-wash-sky whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'تم النسخ' : 'نسخ نص الطلب'}</span>
              </button>
            </div>

            {submittedOrder && (
              <div className="mt-6 rounded-xl border border-sky-200 bg-sky-50/80 p-4">
                <p className="text-sm font-bold text-wash-deep">
                  تم تجهيز طلبك بنجاح! اضغط بالأسفل لإرساله مباشرة عبر واتساب أو الاتصال
                  بالمغسلة.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>إرسال الطلب عبر واتساب</span>
                  </a>
                  <a
                    href={`tel:${BUSINESS.phoneRaw}`}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-wash-line bg-white px-5 py-2 text-sm font-bold text-wash-navy transition-colors hover:border-wash-sky whitespace-nowrap shrink-0"
                  >
                    <Phone className="h-4 w-4" />
                    <span className="tabular-nums" dir="ltr">
                      {BUSINESS.phoneRaw}
                    </span>
                  </a>
                </div>
              </div>
            )}
          </form>

          {/* Live WhatsApp message preview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-wash-line bg-white p-6">
              <div className="flex items-center justify-between gap-3 border-b border-wash-line pb-3">
                <h3 className="text-base font-bold text-wash-navy">معاينة رسالة الطلب</h3>
                <span className="text-xs text-slate-500">تُحدّث تلقائياً</span>
              </div>

              <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-wash-foam p-4 font-sans text-sm leading-7 text-wash-navy">
                {submittedOrder ? submittedOrder.message : formattedMessage}
              </pre>

              <div className="mt-5 flex flex-col gap-2.5">
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-800"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>فتح واتساب وإرسال الرسالة</span>
                </a>
                <a
                  href={`tel:${BUSINESS.phoneRaw}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-wash-line bg-white px-5 py-2 text-sm font-bold text-wash-navy transition-colors hover:border-wash-sky"
                >
                  <Phone className="h-4 w-4" />
                  <span>
                    اتصال مباشر:{' '}
                    <span className="tabular-nums" dir="ltr">
                      <span className="text-wash-red">{BUSINESS.phonePrefix}</span>
                      {BUSINESS.phoneRest}
                    </span>
                  </span>
                </a>
              </div>
            </div>

            {savedOrders.length > 0 && (
              <div className="mt-6 rounded-2xl border border-wash-line bg-wash-foam/70 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-wash-navy">طلباتك السابقة على هذا الجهاز</h3>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-wash-red cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>مسح السجل</span>
                  </button>
                </div>
                <ul className="mt-3 divide-y divide-wash-line">
                  {savedOrders.map((order) => (
                    <li key={order.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-wash-navy">{order.name}</p>
                        <p className="text-xs text-slate-500">
                          {order.createdAt} ·{' '}
                          {order.mode === 'delivery' ? 'توصيل' : 'زيارة المغسلة'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => reuseOrder(order)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-wash-line bg-white px-3 py-1.5 text-xs font-bold text-wash-deep transition-colors hover:border-wash-sky whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>إعادة</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
