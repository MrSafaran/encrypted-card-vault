import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  digitsOnly,
  formatCardNumber,
  formatExpiryInput,
  SUGGESTED_BANKS,
} from '../lib/cardFormat';
import type { CardPayload, DecryptedCard } from '../types/vault';

interface CardModalProps {
  isOpen: boolean;
  editingCard: DecryptedCard | null;
  onClose: () => void;
  onSave: (payload: CardPayload) => Promise<void>;
}

const emptyForm: CardPayload = {
  title: '',
  bank: '',
  cardholderName: '',
  cardNumber: '',
  expiry: '',
  notes: '',
};

export function CardModal({ isOpen, editingCard, onClose, onSave }: CardModalProps) {
  const [form, setForm] = useState<CardPayload>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingCard) {
      setForm({
        ...editingCard.payload,
        cardNumber: formatCardNumber(editingCard.payload.cardNumber),
      });
    } else {
      setForm(emptyForm);
    }
    setError(null);
  }, [editingCard, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const rawNumber = digitsOnly(form.cardNumber);
    if (rawNumber.length < 12 || rawNumber.length > 19) {
      setError('شماره کارت باید بین ۱۲ تا ۱۹ رقم باشد.');
      return;
    }

    if (!/^\d{2}\/(0[1-9]|1[0-2])$/.test(form.expiry)) {
      setError('تاریخ انقضا باید با فرمت YY/MM وارد شود (مثلاً 08/05).');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        bank: form.bank.trim(),
        cardholderName: form.cardholderName.trim(),
        cardNumber: rawNumber,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره کارت');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {editingCard ? 'ویرایش کارت' : 'افزودن کارت جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                عنوان کارت
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="مثلاً کارت حقوق"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                نام بانک
              </label>
              <input
                type="text"
                list="iranian-banks"
                required
                value={form.bank}
                onChange={(e) => setForm({ ...form, bank: e.target.value })}
                placeholder="مثلاً بانک سامان"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <datalist id="iranian-banks">
                {SUGGESTED_BANKS.map((bank) => (
                  <option key={bank} value={bank} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              نام دارنده کارت
            </label>
            <input
              type="text"
              required
              value={form.cardholderName}
              onChange={(e) => setForm({ ...form, cardholderName: e.target.value })}
              placeholder="نام و نام خانوادگی"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                شماره کارت
              </label>
              <input
                type="text"
                dir="ltr"
                inputMode="numeric"
                required
                value={form.cardNumber}
                onChange={(e) =>
                  setForm({ ...form, cardNumber: formatCardNumber(e.target.value) })
                }
                placeholder="6037 9974 0000 0000"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                تاریخ انقضا (YY/MM)
              </label>
              <input
                type="text"
                dir="ltr"
                inputMode="numeric"
                required
                value={form.expiry}
                onChange={(e) =>
                  setForm({ ...form, expiry: formatExpiryInput(e.target.value) })
                }
                placeholder="08/05"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              یادداشت (اختیاری)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="توضیحات دلخواه (مثلاً کارت اصلی خرید روزمره)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            برای رعایت اصول امنیتی (PCI DSS)، کد CVV2 در این سامانه ذخیره نمی‌شود.
          </p>

          {error && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'در حال رمزنگاری و ذخیره...' : 'ذخیره کارت'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
