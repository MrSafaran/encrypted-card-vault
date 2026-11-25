package repositories

import (
	"context"
	"database/sql"
	"errors"

	"encrypted-card-vault/internal/models"
)

var ErrCardNotFound = errors.New("card not found")

type CardRepository interface {
	ListByUser(ctx context.Context, userID string) ([]models.Card, error)
	Create(ctx context.Context, userID, encryptedBlob string) (models.Card, error)
	Update(ctx context.Context, cardID, userID, encryptedBlob string) (models.Card, error)
	Delete(ctx context.Context, cardID, userID string) error
}

type PostgresCardRepository struct {
	db *sql.DB
}

func NewPostgresCardRepository(db *sql.DB) *PostgresCardRepository {
	return &PostgresCardRepository{db: db}
}

func (r *PostgresCardRepository) ListByUser(ctx context.Context, userID string) ([]models.Card, error) {
	const query = `
		SELECT id, user_id, encrypted_blob, created_at, updated_at
		FROM cards
		WHERE user_id = $1
		ORDER BY created_at DESC
	`
	rows, err := r.db.QueryContext(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	cards := make([]models.Card, 0)
	for rows.Next() {
		var c models.Card
		if err := rows.Scan(&c.ID, &c.UserID, &c.EncryptedBlob, &c.CreatedAt, &c.UpdatedAt); err != nil {
			return nil, err
		}
		cards = append(cards, c)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return cards, nil
}

func (r *PostgresCardRepository) Create(ctx context.Context, userID, encryptedBlob string) (models.Card, error) {
	const query = `
		INSERT INTO cards (user_id, encrypted_blob)
		VALUES ($1, $2)
		RETURNING id, user_id, encrypted_blob, created_at, updated_at
	`
	var c models.Card
	err := r.db.QueryRowContext(ctx, query, userID, encryptedBlob).Scan(
		&c.ID, &c.UserID, &c.EncryptedBlob, &c.CreatedAt, &c.UpdatedAt,
	)
	if err != nil {
		return models.Card{}, err
	}
	return c, nil
}

func (r *PostgresCardRepository) Update(ctx context.Context, cardID, userID, encryptedBlob string) (models.Card, error) {
	const query = `
		UPDATE cards
		SET encrypted_blob = $1, updated_at = NOW()
		WHERE id = $2 AND user_id = $3
		RETURNING id, user_id, encrypted_blob, created_at, updated_at
	`
	var c models.Card
	err := r.db.QueryRowContext(ctx, query, encryptedBlob, cardID, userID).Scan(
		&c.ID, &c.UserID, &c.EncryptedBlob, &c.CreatedAt, &c.UpdatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return models.Card{}, ErrCardNotFound
	}
	if err != nil {
		return models.Card{}, err
	}
	return c, nil
}

func (r *PostgresCardRepository) Delete(ctx context.Context, cardID, userID string) error {
	const query = `
		DELETE FROM cards
		WHERE id = $1 AND user_id = $2
	`
	res, err := r.db.ExecContext(ctx, query, cardID, userID)
	if err != nil {
		return err
	}
	rows, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return ErrCardNotFound
	}
	return nil
}
