export interface User {
  id: string;
  email: string;
  vault_salt: string;
  vault_verifier: string | null;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface CardRecord {
  id: string;
  user_id: string;
  encrypted_blob: string;
  created_at: string;
  updated_at: string;
}

// Note: CVV is intentionally excluded — storing CVV violates PCI DSS best practices.
export interface CardPayload {
  title: string;
  bank: string;
  cardholderName: string;
  cardNumber: string;
  expiry: string;
  notes: string;
}

export interface DecryptedCard {
  id: string;
  createdAt: string;
  updatedAt: string;
  payload: CardPayload;
}
