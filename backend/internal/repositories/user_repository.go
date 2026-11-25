package repositories

import (
	"context"
	"database/sql"
	"errors"

	"encrypted-card-vault/internal/models"
	"github.com/jackc/pgx/v5/pgconn"
)

var (
	ErrUserExists   = errors.New("user already exists")
	ErrUserNotFound = errors.New("user not found")
)

type UserRepository interface {
	Create(ctx context.Context, email, passwordHash, vaultSalt string) (models.User, error)
	GetByEmail(ctx context.Context, email string) (models.User, error)
	SetVaultVerifier(ctx context.Context, userID, verifier string) error
}

type PostgresUserRepository struct {
	db *sql.DB
}

func NewPostgresUserRepository(db *sql.DB) *PostgresUserRepository {
	return &PostgresUserRepository{db: db}
}

func (r *PostgresUserRepository) Create(ctx context.Context, email, passwordHash, vaultSalt string) (models.User, error) {
	const query = `
		INSERT INTO users (email, password_hash, vault_salt)
		VALUES ($1, $2, $3)
		RETURNING id, email, password_hash, vault_salt, vault_verifier, created_at
	`
	var u models.User
	err := r.db.QueryRowContext(ctx, query, email, passwordHash, vaultSalt).Scan(
		&u.ID, &u.Email, &u.PasswordHash, &u.VaultSalt, &u.VaultVerifier, &u.CreatedAt,
	)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return models.User{}, ErrUserExists
		}
		return models.User{}, err
	}
	return u, nil
}

func (r *PostgresUserRepository) GetByEmail(ctx context.Context, email string) (models.User, error) {
	const query = `
		SELECT id, email, password_hash, vault_salt, vault_verifier, created_at
		FROM users
		WHERE email = $1
	`
	var u models.User
	err := r.db.QueryRowContext(ctx, query, email).Scan(
		&u.ID, &u.Email, &u.PasswordHash, &u.VaultSalt, &u.VaultVerifier, &u.CreatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return models.User{}, ErrUserNotFound
	}
	if err != nil {
		return models.User{}, err
	}
	return u, nil
}

func (r *PostgresUserRepository) SetVaultVerifier(ctx context.Context, userID, verifier string) error {
	const query = `
		UPDATE users
		SET vault_verifier = $1
		WHERE id = $2
	`
	res, err := r.db.ExecContext(ctx, query, verifier, userID)
	if err != nil {
		return err
	}
	rows, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return ErrUserNotFound
	}
	return nil
}
