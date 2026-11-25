package handlers

import (
	"errors"
	"net/http"

	"encrypted-card-vault/internal/middleware"
	"encrypted-card-vault/internal/models"
	"encrypted-card-vault/internal/repositories"
	"encrypted-card-vault/internal/services"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type CardHandler struct {
	cards *services.CardService
}

func NewCardHandler(cards *services.CardService) *CardHandler {
	return &CardHandler{cards: cards}
}

func (h *CardHandler) List(c *gin.Context) {
	userID := c.GetString(middleware.ContextUserIDKey)
	items, err := h.cards.List(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "خطا در بارگذاری کارت‌ها."})
		return
	}
	c.JSON(http.StatusOK, items)
}

func (h *CardHandler) Create(c *gin.Context) {
	var req models.CardPayloadRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "داده رمزنگاری‌شده کارت الزامی است."})
		return
	}

	userID := c.GetString(middleware.ContextUserIDKey)
	card, err := h.cards.Create(c.Request.Context(), userID, req.EncryptedBlob)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "خطا در ذخیره کارت."})
		return
	}
	c.JSON(http.StatusCreated, card)
}

func (h *CardHandler) Update(c *gin.Context) {
	cardID := c.Param("id")
	if _, err := uuid.Parse(cardID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "شناسه کارت معتبر نیست."})
		return
	}

	var req models.CardPayloadRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "داده رمزنگاری‌شده کارت الزامی است."})
		return
	}

	userID := c.GetString(middleware.ContextUserIDKey)
	card, err := h.cards.Update(c.Request.Context(), cardID, userID, req.EncryptedBlob)
	if err != nil {
		if errors.Is(err, repositories.ErrCardNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "کارت مورد نظر پیدا نشد."})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "خطا در ویرایش کارت."})
		return
	}
	c.JSON(http.StatusOK, card)
}

func (h *CardHandler) Delete(c *gin.Context) {
	cardID := c.Param("id")
	if _, err := uuid.Parse(cardID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "شناسه کارت معتبر نیست."})
		return
	}

	userID := c.GetString(middleware.ContextUserIDKey)
	if err := h.cards.Delete(c.Request.Context(), cardID, userID); err != nil {
		if errors.Is(err, repositories.ErrCardNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "کارت مورد نظر پیدا نشد."})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "خطا در حذف کارت."})
		return
	}
	c.Status(http.StatusNoContent)
}