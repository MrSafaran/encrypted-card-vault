import { FormEvent, useState } from 'react';
import { KeyRound, Lock, ShieldAlert } from 'lucide-react';

interface VaultUnlockProps {
  isFirstSetup: boolean;
  onUnlock: (vaultPassword: string) => Promise<void>;
}

export function VaultUnlock({ isFirstSetup, onUnlock }: VaultUnlockProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('رمز گاوصندوق باید حداقل ۶ کاراکتر باشد.');
      return;
    }

    if (isFirstSetup && password !== confirmPassword) {
      setError('تکرار رمز گاوصندوق مطابقت ندارد.');
      return;
    }

    setLoading(true);
    try {
      await onUnlock(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'بازگشایی گاوصندوق ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          {isFirstSetup ? <KeyRound className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {isFirstSetup ? 'تنظیم رمز گاوصندوق' : 'بازگشایی گاوصندوق'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {isFirstSetup
            ? 'این رمز فقط در حافظه مرورگر برای ساخت کلید رمزنگاری استفاده می‌شود و هرگز به سرور ارسال نمی‌گردد.'
            : 'برای رمزگشایی کارت‌های خود، رمز گاوصندوق را وارد کنید.'}
        </p>
      </div>

      {isFirstSetup && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            در صورت فراموشی رمز گاوصندوق، امکان بازیابی اطلاعات رمزنگاری‌شده وجود ندارد.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            رمز گاوصندوق
          </label>
          <input
            type="password"
            dir="ltr"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        {isFirstSetup && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              تکرار رمز گاوصندوق
            </label>
            <input
              type="password"
              dir="ltr"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {loading
            ? 'در حال پردازش...'
            : isFirstSetup
              ? 'ساخت کلید و ورود به گاوصندوق'
              : 'بازگشایی گاوصندوق'}
        </button>
      </form>
    </div>
  );
}
