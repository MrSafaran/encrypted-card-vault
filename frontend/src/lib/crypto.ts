const PBKDF2_ITERATIONS = 310_000;
const IV_LENGTH = 12;
const VERIFIER_MAGIC = 'VAULT_VERIFIED_V1';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function deriveVaultKey(vaultPassword: string, base64Salt: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(vaultPassword),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );

  const salt = base64ToBytes(base64Salt);

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptJson<T>(key: CryptoKey, data: T): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const encoded = new TextEncoder().encode(JSON.stringify(data));

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    encoded,
  );

  const combined = new Uint8Array(IV_LENGTH + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), IV_LENGTH);

  return bytesToBase64(combined);
}

export async function decryptJson<T>(key: CryptoKey, base64Blob: string): Promise<T> {
  const combined = base64ToBytes(base64Blob);
  if (combined.length <= IV_LENGTH) {
    throw new Error('Invalid encrypted payload');
  }

  const iv = combined.slice(0, IV_LENGTH);
  const ciphertext = combined.slice(IV_LENGTH);

  const plaintextBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    ciphertext.buffer as ArrayBuffer,
  );

  const jsonText = new TextDecoder().decode(plaintextBuffer);
  return JSON.parse(jsonText) as T;
}

export async function createVaultVerifier(key: CryptoKey): Promise<string> {
  return encryptJson(key, { v: VERIFIER_MAGIC });
}

export async function verifyVaultKey(key: CryptoKey, verifierBlob: string): Promise<boolean> {
  try {
    const parsed = await decryptJson<{ v: string }>(key, verifierBlob);
    return parsed.v === VERIFIER_MAGIC;
  } catch {
    return false;
  }
}
