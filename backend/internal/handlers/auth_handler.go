package handlers

import (
	"errors"
	"net/http"

	"encrypted-card-vault/internal/middleware"
	"encrypted-card-vault/internal/models"
	"encrypted-card-vault/internal/services"
	"github.com/gin-gonic/gin"
)

type AuthHandler struct {
	auth *services.AuthService
}

func NewAuthHandler(auth *services.AuthService) *AuthHandler {
	return &AuthHandler{auth: auth}
}

func (h *AuthHandler) Register(c *gin.Context) {
	var req models.AuthRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ایمیل معتبر نیست یا رمز عبور کمتر از ۸ کاراکتر است."})
		return
	}

	resp, err := h.auth.Register(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		if errors.Is(err, services.ErrEmailTaken) {
			c.JSON(http.StatusConflict, gin.H{"error": "این ایمیل قبلاً ثبت‌نام شده است."})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "خطا در ثبت‌نام کاربر."})
		return
	}

	c.JSON(http.StatusCreated, resp)
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req models.AuthRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ایمیل یا رمز عبور نادرست است."})
		return
	}

	resp, err := h.auth.Login(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		if errors.Is(err, services.ErrInvalidCredentials) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "ایمیل یا رمز عبور نادرست است."})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "خطا در ورود به حساب."})
		return
	}

	c.JSON(http.StatusOK, resp)
}

func (h *AuthHandler) SetVaultVerifier(c *gin.Context) {
	var req models.SetVaultVerifierRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "مقدار تاییدکننده گاوصندوق الزامی است."})
		return
	}

	userID := c.GetString(middleware.ContextUserIDKey)
	if err := h.auth.SetVaultVerifier(c.Request.Context(), userID, req.VaultVerifier); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "خطا در ذخیره تاییدکننده گاوصندوق."})
		return
	}

	c.Status(http.StatusNoContent)
}