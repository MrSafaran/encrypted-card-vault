# Encrypted Bank Card Vault

A full-stack portfolio project for storing bank cards safely using **end-to-end encryption (E2EE)**.

The main idea is simple: **your card details are encrypted inside your browser before they ever reach the server.** The Go backend and PostgreSQL database only store scrambled text (`encrypted_blob`), so even with full database access, nobody can read your cards without your vault password.

---

## How It Works (The Simple Version)

You have **two separate passwords**:

1. **Account Password** (for logging in)
   - Sent to the backend, hashed with `bcrypt`, and checked on login.
   - Gives you a `JWT` token so the server knows who you are.

2. **Vault Password** (for locking/unlocking your cards)
   - **Never leaves your browser** and is **never saved** on the server or in `localStorage`.
   - It stays only in browser memory (RAM) while the tab is open. Refreshing the page or clicking **Lock** clears it.
   - **How does the app know if your vault password is wrong?**
     - The first time you set a vault password, the browser encrypts a fixed word (`"VAULT_VERIFIED_V1"`) using your password and saves that locked token (`vault_verifier`) in the database.
     - Next time you unlock, the browser tries to decrypt `vault_verifier` with the password you typed. If it decrypts back to `"VAULT_VERIFIED_V1"`, your password is correct. If decryption fails, it's wrong.

---

## Architecture

```
Browser (React + TypeScript)
  |-- Encrypts & decrypts card JSON using Web Crypto API (PBKDF2 + AES-GCM)
  |-- Sends only JWT + encrypted_blob
  v
Go + Gin API (:8080)
  |-- Auth (Register / Login with bcrypt + JWT)
  |-- Saves and returns encrypted_blob without reading it
  v
PostgreSQL (:5432)
  |-- users (id, email, password_hash, vault_salt, vault_verifier)
  |-- cards (id, user_id, encrypted_blob, created_at, updated_at)
```

---

## Tech Stack

- **Backend:** Go 1.22, Gin, PostgreSQL (`pgx`), `bcrypt`, JWT
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Web Crypto API
- **DevOps:** Docker, Docker Compose, Nginx, GitHub Actions CI

---

## Features

- **Register & Login** with email and password
- **Client-side E2EE** using `PBKDF2` (310,000 iterations) + `AES-GCM` (256-bit)
- **Add, Edit, Delete, and Search** cards (by title or bank name)
- **Privacy UX:** card number and expiry are hidden by default with a show/hide button
- **One-click Copy** for card numbers
- **RTL Persian UI** with Dark Mode toggle and no external CDNs

---

## How to Run

### Option 1: Docker Compose (Recommended)

Run everything (PostgreSQL, Go API, and React web app) with one command:

```bash
docker compose up --build
```

Then open **http://localhost:3000** in your browser.

- Web app: `http://localhost:3000`
- API health check: `http://localhost:8080/api/health`

To stop everything:

```bash
docker compose down
```

### Option 2: Run Locally (Without Docker for API/Web)

1. Start PostgreSQL (e.g., `docker compose up postgres -d`).
2. Copy `backend/.env.example` to `backend/.env` and run the backend:
   ```bash
   cd backend
   go mod tidy
   go run ./cmd/server
   ```
3. Copy `frontend/.env.example` to `frontend/.env` and run the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Run Backend Tests

```bash
cd backend
go test ./...
```

---

## Security Notes

- **No CVV stored:** Card payloads include title, bank, cardholder name, card number, expiry (`MM/YY`), and notes. **CVV2 is intentionally excluded** because storing CVV violates PCI DSS guidelines and adds unnecessary risk.
- **Zero-knowledge storage:** The server never sees plaintext card data or your vault password.
- **Trade-off:** If you forget your vault password, your cards cannot be recovered.


