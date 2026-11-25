import { Lock, LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';

interface NavbarProps {
  userEmail?: string;
  isVaultUnlocked: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLockVault: () => void;
  onLogout: () => void;
}

export function Navbar({
  userEmail,
  isVaultUnlocked,
  darkMode,
  onToggleDarkMode,
  onLockVault,
  onLogout,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              گاوصندوق کارت بانکی
            </h1>
            <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
              رمزنگاری سرتاسری در مرورگر (AES-GCM)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {userEmail && (
            <span
              dir="ltr"
              className="hidden rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300 md:inline-block"
            >
              {userEmail}
            </span>
          )}

          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'حالت روشن' : 'حالت تاریک'}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {userEmail && isVaultUnlocked && (
            <button
              type="button"
              onClick={onLockVault}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>قفل کردن</span>
            </button>
          )}

          {userEmail && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>خروج</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
