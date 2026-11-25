package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"encrypted-card-vault/internal/models"
	"encrypted-card-vault/internal/repositories"
	"encrypted-card-vault/internal/services"
	"github.com/gin-gonic/gin"
)

type mockUserRepo struct {
	users map[string]models.User
}

func newMockUserRepo() *mockUserRepo {
	return &mockUserRepo{users: make(map[string]models.User)}
}

func (m *mockUserRepo) Create(_ context.Context, email, passwordHash, vaultSalt string) (models.User, error) {
	if _, exists := m.users[email]; exists {
		return models.User{}, repositories.ErrUserExists
	}
	u := models.User{
		ID:           "11111111-1111-1111-1111-111111111111",
		Email:        email,
		PasswordHash: passwordHash,
		VaultSalt:    vaultSalt,
		CreatedAt:    time.Now().UTC(),
	}
	m.users[email] = u
	return u, nil
}

func (m *mockUserRepo) GetByEmail(_ context.Context, email string) (models.User, error) {
	u, exists := m.users[email]
	if !exists {
		return models.User{}, repositories.ErrUserNotFound
	}
	return u, nil
}

func (m *mockUserRepo) SetVaultVerifier(_ context.Context, userID, verifier string) error {
	for email, u := range m.users {
		if u.ID == userID {
			u.VaultVerifier = &verifier
			m.users[email] = u
			return nil
		}
	}
	return repositories.ErrUserNotFound
}

func setupAuthRouter(repo repositories.UserRepository) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	authSvc := services.NewAuthService(repo, "test-jwt-secret")
	h := NewAuthHandler(authSvc)
	r.POST("/api/auth/register", h.Register)
	r.POST("/api/auth/login", h.Login)
	return r
}

func TestRegisterSuccessAndDuplicate(t *testing.T) {
	repo := newMockUserRepo()
	router := setupAuthRouter(repo)

	body := []byte(`{"email":"alice@example.com","password":"strongpassword123"}`)

	req := httptest.NewRequest(http.MethodPost, "/api/auth/register", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d: %s", rec.Code, rec.Body.String())
	}

	var resp models.AuthResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if resp.Token == "" {
		t.Fatal("expected non-empty JWT token")
	}
	if resp.User.VaultSalt == "" {
		t.Fatal("expected non-empty vault_salt")
	}

	// Duplicate registration should return 409 Conflict
	req2 := httptest.NewRequest(http.MethodPost, "/api/auth/register", bytes.NewReader(body))
	req2.Header.Set("Content-Type", "application/json")
	rec2 := httptest.NewRecorder()
	router.ServeHTTP(rec2, req2)

	if rec2.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict on duplicate email, got %d", rec2.Code)
	}
}

func TestLoginSuccessAndInvalidPassword(t *testing.T) {
	repo := newMockUserRepo()
	router := setupAuthRouter(repo)

	regBody := []byte(`{"email":"bob@example.com","password":"correcthorse99"}`)
	regReq := httptest.NewRequest(http.MethodPost, "/api/auth/register", bytes.NewReader(regBody))
	regReq.Header.Set("Content-Type", "application/json")
	regRec := httptest.NewRecorder()
	router.ServeHTTP(regRec, regReq)
	if regRec.Code != http.StatusCreated {
		t.Fatalf("setup register failed: %d", regRec.Code)
	}

	// Valid login
	loginReq := httptest.NewRequest(http.MethodPost, "/api/auth/login", bytes.NewReader(regBody))
	loginReq.Header.Set("Content-Type", "application/json")
	loginRec := httptest.NewRecorder()
	router.ServeHTTP(loginRec, loginReq)
	if loginRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on valid login, got %d", loginRec.Code)
	}

	// Wrong password
	badBody := []byte(`{"email":"bob@example.com","password":"wrongpassword"}`)
	badReq := httptest.NewRequest(http.MethodPost, "/api/auth/login", bytes.NewReader(badBody))
	badReq.Header.Set("Content-Type", "application/json")
	badRec := httptest.NewRecorder()
	router.ServeHTTP(badRec, badReq)
	if badRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized on wrong password, got %d", badRec.Code)
	}
}

func TestRegisterValidationError(t *testing.T) {
	repo := newMockUserRepo()
	router := setupAuthRouter(repo)

	body := []byte(`{"email":"not-an-email","password":"123"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/auth/register", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 Bad Request, got %d", rec.Code)
	}
}
