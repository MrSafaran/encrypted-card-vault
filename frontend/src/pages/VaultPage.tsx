import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, Plus, Search } from 'lucide-react';
import { api } from '../api/client';
import { CardItem } from '../components/CardItem';
import { CardModal } from '../components/CardModal';
import { VaultUnlock } from '../components/VaultUnlock';
import {
  createVaultVerifier,
  decryptJson,
  deriveVaultKey,
  encryptJson,
  verifyVaultKey,
} from '../lib/crypto';
import type { CardPayload, DecryptedCard, User } from '../types/vault';

interface VaultPageProps {
  token: string;
  user: User;
  vaultKey: CryptoKey | null;
  onUnlockKey: (key: CryptoKey) => void;
  onVerifierSaved: (verifier: string) => void;
}

export function VaultPage({
  token,
  user,
  vaultKey,
  onUnlockKey,
  onVerifierSaved,
}: VaultPageProps) {
  const [cards, setCards] = useState<DecryptedCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<DecryptedCard | null>(null);

  const loadCards = useCallback(
    async (key: CryptoKey) => {
      setLoading(true);
      setError(null);
      try {
        const records = await api.listCards(token);
        const decrypted = await Promise.all(
          records.map(async (record) => {
            const payload = await decryptJson<CardPayload>(key, record.encrypted_blob);
            return {
              id: record.id,
              createdAt: record.created_at,
              updatedAt: record.updated_at,
              payload,
            };
          }),
        );
        setCards(decrypted);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'خطا در بارگذاری کارت‌ها');
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    if (vaultKey) {
      loadCards(vaultKey);
    } else {
      setCards([]);
    }
  }, [vaultKey, loadCards]);

  const handleUnlock = async (vaultPassword: string) => {
    const key = await deriveVaultKey(vaultPassword, user.vault_salt);

    if (!user.vault_verifier) {
      const verifier = await createVaultVerifier(key);
      await api.setVaultVerifier(token, verifier);
      onVerifierSaved(verifier);
      onUnlockKey(key);
      return;
    }

    const valid = await verifyVaultKey(key, user.vault_verifier);
    if (!valid) {
      throw new Error('رمز گاوصندوق نادرست است.');
    }

    onUnlockKey(key);
  };

  const handleSaveCard = async (payload: CardPayload) => {
    if (!vaultKey) return;
    const encryptedBlob = await encryptJson(vaultKey, payload);

    if (editingCard) {
      const updated = await api.updateCard(token, editingCard.id, encryptedBlob);
      setCards((prev) =>
        prev.map((item) =>
          item.id === editingCard.id
            ? {
                id: updated.id,
                createdAt: updated.created_at,
                updatedAt: updated.updated_at,
                payload,
              }
            : item,
        ),
      );
      return;
    }

    const created = await api.createCard(token, encryptedBlob);
    setCards((prev) => [
      {
        id: created.id,
        createdAt: created.created_at,
        updatedAt: created.updated_at,
        payload,
      },
      ...prev,
    ]);
  };

  const handleDeleteCard = async (card: DecryptedCard) => {
    if (!window.confirm(`آیا از حذف کارت «${card.payload.title}» مطمئن هستید؟`)) {
      return;
    }
    try {
      await api.deleteCard(token, card.id);
      setCards((prev) => prev.filter((item) => item.id !== card.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حذف کارت ناموفق بود.');
    }
  };

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        c.payload.title.toLowerCase().includes(q) ||
        c.payload.bank.toLowerCase().includes(q),
    );
  }, [cards, search]);

  if (!vaultKey) {
    return (
      <VaultUnlock
        isFirstSetup={!user.vault_verifier}
        onUnlock={handleUnlock}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس عنوان یا نام بانک..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingCard(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          <span>افزودن کارت جدید</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
          در حال رمزگشایی و بارگذاری کارت‌ها...
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <CreditCard className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {search ? 'کارتی با این مشخصات پیدا نشد' : 'هنوز کارتی ثبت نشده است'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {search
              ? 'عبارت جستجو را تغییر دهید یا پاک کنید.'
              : 'اولین کارت بانکی خود را با رمزنگاری سرتاسری اضافه کنید.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCards.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              onEdit={(item) => {
                setEditingCard(item);
                setModalOpen(true);
              }}
              onDelete={handleDeleteCard}
            />
          ))}
        </div>
      )}

      <CardModal
        isOpen={modalOpen}
        editingCard={editingCard}
        onClose={() => {
          setModalOpen(false);
          setEditingCard(null);
        }}
        onSave={handleSaveCard}
      />
    </div>
  );
}
