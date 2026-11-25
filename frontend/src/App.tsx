import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { VaultPage } from './pages/VaultPage';
import type { AuthResponse, User } from './types/vault';

const AUTH_STORAGE_KEY = 'vault_auth_session';
const THEME_STORAGE_KEY = 'vault_dark_mode';

function loadStoredSession(): { token: string; user: User } | null {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { token: string; user: User };
  } catch {
    return null;
  }
}

export function App() {
  const [session, setSession] = useState<{ token: string; user: User } | null>(() =>
    loadStoredSession(),
  );
  // Vault encryption key lives strictly in React memory and is cleared on lock/logout/refresh.
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'true';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem(THEME_STORAGE_KEY, String(darkMode));
  }, [darkMode]);

  const handleAuthSuccess = (auth: AuthResponse) => {
    const next = { token: auth.token, user: auth.user };
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
    setSession(next);
    setVaultKey(null);
  };

  const handleVerifierSaved = (verifier: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        user: { ...prev.user, vault_verifier: verifier },
      };
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const handleLogout = () => {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    setSession(null);
    setVaultKey(null);
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <Navbar
          userEmail={session?.user.email}
          isVaultUnlocked={vaultKey !== null}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onLockVault={() => setVaultKey(null)}
          onLogout={handleLogout}
        />

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Routes>
            <Route
              path="/login"
              element={
                session ? (
                  <Navigate to="/vault" replace />
                ) : (
                  <LoginPage onAuthSuccess={handleAuthSuccess} />
                )
              }
            />
            <Route
              path="/register"
              element={
                session ? (
                  <Navigate to="/vault" replace />
                ) : (
                  <RegisterPage onAuthSuccess={handleAuthSuccess} />
                )
              }
            />
            <Route
              path="/vault"
              element={
                session ? (
                  <VaultPage
                    token={session.token}
                    user={session.user}
                    vaultKey={vaultKey}
                    onUnlockKey={setVaultKey}
                    onVerifierSaved={handleVerifierSaved}
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route
              path="*"
              element={<Navigate to={session ? '/vault' : '/login'} replace />}
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
