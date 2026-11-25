package models

import "time"

type User struct {
	ID            string    `json:"id"`
	Email         string    `json:"email"`
	PasswordHash  string    `json:"-"`
	VaultSalt     string    `json:"vault_salt"`
	VaultVerifier *string   `json:"vault_verifier"`
	CreatedAt     time.Time `json:"created_at"`
}

type Card struct {
	ID            string    `json:"id"`
	UserID        string    `json:"user_id"`
	EncryptedBlob string    `json:"encrypted_blob"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type AuthRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=8,max=128"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type SetVaultVerifierRequest struct {
	VaultVerifier string `json:"vault_verifier" binding:"required"`
}

type CardPayloadRequest struct {
	EncryptedBlob string `json:"encrypted_blob" binding:"required"`
}
