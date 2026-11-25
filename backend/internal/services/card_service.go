package services

import (
	"context"

	"encrypted-card-vault/internal/models"
	"encrypted-card-vault/internal/repositories"
)

type CardService struct {
	cards repositories.CardRepository
}

func NewCardService(cards repositories.CardRepository) *CardService {
	return &CardService{cards: cards}
}

// Note: The server never inspects or decrypts encrypted_blob; it stores and
// returns opaque base64 ciphertext produced by the client via Web Crypto API.

func (s *CardService) List(ctx context.Context, userID string) ([]models.Card, error) {
	return s.cards.ListByUser(ctx, userID)
}

func (s *CardService) Create(ctx context.Context, userID, encryptedBlob string) (models.Card, error) {
	return s.cards.Create(ctx, userID, encryptedBlob)
}

func (s *CardService) Update(ctx context.Context, cardID, userID, encryptedBlob string) (models.Card, error) {
	return s.cards.Update(ctx, cardID, userID, encryptedBlob)
}

func (s *CardService) Delete(ctx context.Context, cardID, userID string) error {
	return s.cards.Delete(ctx, cardID, userID)
}
