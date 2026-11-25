import { useState } from 'react';
import { Check, Copy, CreditCard, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { formatCardNumber, maskCardNumber } from '../lib/cardFormat';
import type { DecryptedCard } from '../types/vault';

interface CardItemProps {
  card: DecryptedCard;
  onEdit: (card: DecryptedCard) => void;
  onDelete: (card: DecryptedCard) => void;
}

export function CardItem({ card, onEdit, onDelete }: CardItemProps) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const { payload } = card;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(payload.cardNumber.replace(/\s+/g, ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may fail on non-HTTPS origins; ignore gracefully.
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {payload.title}
              </h3>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {payload.bank}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRevealed((prev) => !prev)}
              title={revealed ? 'مخفی کردن اطلاعات' : 'نمایش اطلاعات'}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onEdit(card)}
              title="ویرایش کارت"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(card)}
              title="حذف کارت"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 p-4 text-white dark:from-slate-800 dark:to-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span
              dir="ltr"
              className="font-mono text-base tracking-wider tabular-nums sm:text-lg"
            >
              {revealed
                ? formatCardNumber(payload.cardNumber)
                : maskCardNumber(payload.cardNumber)}
            </span>

            <button
              type="button"
              onClick={handleCopy}
              title="کپی شماره کارت"
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/20"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  <span>کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>کپی</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{payload.cardholderName}</span>
            <span dir="ltr" className="font-mono tabular-nums">
              انقضا: {revealed ? payload.expiry : '••/••'}
            </span>
          </div>
        </div>

        {payload.notes && (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
            {payload.notes}
          </p>
        )}
      </div>
    </article>
  );
}
