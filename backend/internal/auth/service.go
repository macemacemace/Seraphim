package auth

import (
	"context"
	"errors"
	"fmt"
	"log"
	"time"

	"github.com/google/uuid"

	"net/mail"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/macemacemace/seraphim/backend/internal/db"
	"golang.org/x/crypto/bcrypt"
)

var (
	ErrInvalidEmail        = errors.New("invalid email")
	ErrWeakPassword        = errors.New("password must be 8 to 72 characters")
	ErrNameRequired        = errors.New("name is required")
	ErrEmailTaken          = errors.New("email already registered")
	ErrInvalidCredentials  = errors.New("invalid email or password")
	ErrInvalidRefreshToken = errors.New("invalid or expired refresh token")
	ErrWrongPassword       = errors.New("wrong password")
)

type userStore interface {
	CreateUser(ctx context.Context, arg db.CreateUserParams) (db.User, error)
	GetUserByEmail(ctx context.Context, email string) (db.User, error)
	GetUserByID(ctx context.Context, id uuid.UUID) (db.User, error)
	CreateRefreshToken(ctx context.Context, arg db.CreateRefreshTokenParams) error
	DeleteRefreshToken(ctx context.Context, tokenHash string) error
	GetRefreshToken(ctx context.Context, tokenHash string) (db.RefreshToken, error)
	ListSellerPhotoIDs(ctx context.Context, sellerID uuid.UUID) ([]string, error)
	DeleteUser(ctx context.Context, id uuid.UUID) error
}

type photoDeleter interface {
	Delete(ctx context.Context, publicID string) error
}

func NewService(store userStore, photos photoDeleter, secret []byte) *Service {
	return &Service{store: store, photos: photos, secret: secret}
}

func (s *Service) Register(ctx context.Context, email, password, name string) (db.User, error) {
	email = strings.TrimSpace(email)
	email = strings.ToLower(email)

	if _, err := mail.ParseAddress(email); err != nil {
		return db.User{}, ErrInvalidEmail
	}
	if len(password) < 8 || len(password) > 72 {
		return db.User{}, ErrWeakPassword

	}
	name = strings.TrimSpace(name)

	if name == "" {
		return db.User{}, ErrNameRequired
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password),
		bcrypt.DefaultCost)

	if err != nil {
		return db.User{}, fmt.Errorf("hash password: %w", err)
	}

	user, err := s.store.CreateUser(ctx, db.CreateUserParams{
		Email:        email,
		PasswordHash: string(hash),
		Name:         name,
	})
	if err != nil {

		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return db.User{}, ErrEmailTaken
		}
		return db.User{}, fmt.Errorf("create user: %w", err)
	}

	return user, nil

}

func (s *Service) Login(ctx context.Context, email, password string) (Tokens, error) {
	email = strings.TrimSpace(email)
	email = strings.ToLower(email)

	user, err := s.store.GetUserByEmail(ctx, email)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Tokens{}, ErrInvalidCredentials
		}

		return Tokens{}, fmt.Errorf("get user: %w", err)

	}
	err = bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password))
	if err != nil {
		return Tokens{}, ErrInvalidCredentials
	}

	return s.issueTokens(ctx, user.ID)
}

func (s *Service) GetUser(ctx context.Context, id uuid.UUID) (db.User, error) {
	user, err := s.store.GetUserByID(ctx, id)
	if err != nil {
		return db.User{}, fmt.Errorf("get user: %w", err)
	}
	return user, nil
}

type Service struct {
	store  userStore
	secret []byte
	photos photoDeleter
}

type Tokens struct {
	Access  string
	Refresh string
}

func (s *Service) issueTokens(ctx context.Context, userID uuid.UUID) (Tokens, error) {
	access, err := newAccessToken(userID, s.secret)
	if err != nil {
		return Tokens{}, fmt.Errorf("access token: %w", err)
	}

	refresh, err := newRefreshToken()
	if err != nil {
		return Tokens{}, fmt.Errorf("refresh token: %w", err)
	}

	err = s.store.CreateRefreshToken(ctx, db.CreateRefreshTokenParams{
		UserID:    userID,
		TokenHash: hashToken(refresh),
		ExpiresAt: time.Now().Add(refreshTokenTTL),
	})

	if err != nil {
		return Tokens{}, fmt.Errorf("save refresh token: %w", err)
	}

	return Tokens{Access: access, Refresh: refresh}, nil
}

func (s *Service) Refresh(ctx context.Context, refreshToken string) (Tokens, error) {
	hash := hashToken(refreshToken)

	stored, err := s.store.GetRefreshToken(ctx, hash)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Tokens{}, ErrInvalidRefreshToken
		}
		return Tokens{}, fmt.Errorf("get refresh token: %w", err)
	}

	err = s.store.DeleteRefreshToken(ctx, hash)
	if err != nil {
		return Tokens{}, fmt.Errorf("delete refresh token: %w", err)
	}

	if time.Now().After(stored.ExpiresAt) {
		return Tokens{}, ErrInvalidRefreshToken
	}

	return s.issueTokens(ctx, stored.UserID)
}

func (s *Service) Logout(ctx context.Context, refreshToken string) error {
	err := s.store.DeleteRefreshToken(ctx, hashToken(refreshToken))
	if err != nil {
		return fmt.Errorf("delete refresh token: %w", err)
	}
	return nil
}

func (s *Service) DeleteAccount(ctx context.Context, userID uuid.UUID, password string) error {
	user, err := s.store.GetUserByID(ctx, userID)
	if err != nil {
		return fmt.Errorf("get user: %w", err)
	}

	err = bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password))
	if err != nil {
		return ErrWrongPassword
	}

	photoIDs, err := s.store.ListSellerPhotoIDs(ctx, userID)
	if err != nil {
		return fmt.Errorf("list photos: %w", err)
	}

	err = s.store.DeleteUser(ctx, userID)
	if err != nil {
		return fmt.Errorf("delete user: %w", err)
	}

	for _, id := range photoIDs {
		if err := s.photos.Delete(ctx, id); err != nil {
			log.Println("delete photo from cloudinary:", err)

		}
	}

	return nil
}
