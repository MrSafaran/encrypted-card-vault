import type { AuthResponse, CardRecord } from '../types/vault';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || 'خطا در ارتباط با سرور', res.status);
  }

  return data as T;
}

export const api = {
  register(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  setVaultVerifier(token: string, vaultVerifier: string): Promise<void> {
    return request<void>(
      '/auth/vault-verifier',
      {
        method: 'PUT',
        body: JSON.stringify({ vault_verifier: vaultVerifier }),
      },
      token,
    );
  },

  listCards(token: string): Promise<CardRecord[]> {
    return request<CardRecord[]>('/cards', { method: 'GET' }, token);
  },

  createCard(token: string, encryptedBlob: string): Promise<CardRecord> {
    return request<CardRecord>(
      '/cards',
      {
        method: 'POST',
        body: JSON.stringify({ encrypted_blob: encryptedBlob }),
      },
      token,
    );
  },

  updateCard(token: string, id: string, encryptedBlob: string): Promise<CardRecord> {
    return request<CardRecord>(
      `/cards/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify({ encrypted_blob: encryptedBlob }),
      },
      token,
    );
  },

  deleteCard(token: string, id: string): Promise<void> {
    return request<void>(`/cards/${id}`, { method: 'DELETE' }, token);
  },
};
