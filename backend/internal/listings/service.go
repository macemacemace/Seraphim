package listings

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log"
	"math"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/macemacemace/seraphim/backend/internal/db"
)

var (
	ErrInvalidType     = errors.New("type must be ITEM or SERVICE")
	ErrTitleRequired   = errors.New("title is required")
	ErrInvalidPrice    = errors.New("price must be 0 or more")
	ErrNotFound        = errors.New("listing not found")
	ErrInvalidLocation = errors.New("invalid location")
	ErrNotYourListing  = errors.New("you can only change your own listing")
	ErrTooManyPhotos   = errors.New("a listing can have at most 5 photos")
	ErrInvalidSort     = errors.New("sort must be oldest, price_asc or price_desc")
	ErrInvalidStatus   = errors.New("status must be ACTIVE or SOLD")
	ErrOwnListing      = errors.New("you cannot report your own listing")
	ErrInvalidReason   = errors.New("invalid reason")
)

type listingStore interface {
	CreateListing(ctx context.Context, arg db.CreateListingParams) (db.CreateListingRow, error)
	GetListing(ctx context.Context, id uuid.UUID) (db.GetListingRow, error)
	ListNearbyListings(ctx context.Context, arg db.ListNearbyListingsParams) ([]db.ListNearbyListingsRow, error)
	ListRecentListings(ctx context.Context, arg db.ListRecentListingsParams) ([]db.ListRecentListingsRow, error)
	CreateListingPhoto(ctx context.Context, arg db.CreateListingPhotoParams) (db.ListingPhoto, error)
	ListListingPhotos(ctx context.Context, listingID uuid.UUID) ([]db.ListingPhoto, error)
	ListListingsBySeller(ctx context.Context, sellerID uuid.UUID) ([]db.ListListingsBySellerRow, error)
	UpdateListingStatus(ctx context.Context, arg db.UpdateListingStatusParams) error
	DeleteListing(ctx context.Context, id uuid.UUID) error
	SaveListing(ctx context.Context, arg db.SaveListingParams) error
	UnsaveListing(ctx context.Context, arg db.UnsaveListingParams) error
	IsListingSaved(ctx context.Context, arg db.IsListingSavedParams) (bool, error)
	ListSavedListings(ctx context.Context, userID uuid.UUID) ([]db.ListSavedListingsRow, error)
	CreateReport(ctx context.Context, arg db.CreateReportParams) error
	ListReportedListings(ctx context.Context) ([]db.ListReportedListingsRow, error)
	DeleteReports(ctx context.Context, listingID uuid.UUID) error
}

type photoUploader interface {
	Upload(ctx context.Context, file io.Reader) (string, string, error)
	Delete(ctx context.Context, publicID string) error
}

type Service struct {
	store  listingStore
	photos photoUploader
}

func NewService(store listingStore, photos photoUploader) *Service {
	return &Service{store: store, photos: photos}

}

type CreateInput struct {
	SellerID    uuid.UUID
	Type        string
	Title       string
	Description string
	Price       int32
	Lat         float64
	Lng         float64
}

type FeedFilters struct {
	Search      string
	ListingType string
	MinPrice    int32
	MaxPrice    int32
	Sort        string
}

func (s *Service) Create(ctx context.Context, input CreateInput) (db.CreateListingRow, error) {

	input.Title = strings.TrimSpace(input.Title)

	if input.Title == "" {
		return db.CreateListingRow{}, ErrTitleRequired
	}

	if input.Price < 0 {
		return db.CreateListingRow{}, ErrInvalidPrice
	}

	if input.Type != "ITEM" && input.Type != "SERVICE" {
		return db.CreateListingRow{}, ErrInvalidType
	}

	lat := math.Round(input.Lat*100) / 100
	lng := math.Round(input.Lng*100) / 100

	listing, err := s.store.CreateListing(ctx, db.CreateListingParams{

		SellerID:    input.SellerID,
		Type:        input.Type,
		Title:       input.Title,
		Description: input.Description,
		Price:       input.Price,
		Lat:         lat,
		Lng:         lng,
	})

	if err != nil {
		return db.CreateListingRow{}, fmt.Errorf("create listing: %w", err)

	}

	return listing, nil
}

func (s *Service) Get(ctx context.Context, id uuid.UUID) (db.GetListingRow, error) {
	listing, err := s.store.GetListing(ctx, id)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return db.GetListingRow{}, ErrNotFound
		}

		return db.GetListingRow{}, fmt.Errorf("get listing: %w", err)
	}
	return listing, nil

}

func (s *Service) ListNearby(ctx context.Context, lat, lng float64, filters FeedFilters) ([]db.ListNearbyListingsRow, error) {
	if lat < -90 || lat > 90 || lng < -180 || lng > 180 {
		return nil, ErrInvalidLocation
	}

	listings, err := s.store.ListNearbyListings(ctx, db.ListNearbyListingsParams{
		Lat:         lat,
		Lng:         lng,
		Search:      filters.Search,
		ListingType: filters.ListingType,
		MinPrice:    filters.MinPrice,
		MaxPrice:    filters.MaxPrice,
		Sort:        filters.Sort,
	})

	if err != nil {
		return nil, fmt.Errorf("list nearby listings: %w", err)
	}

	return listings, nil

}

func (s *Service) ListRecent(ctx context.Context, filters FeedFilters) ([]db.ListRecentListingsRow, error) {

	listings, err := s.store.ListRecentListings(ctx, db.ListRecentListingsParams{
		Search:      filters.Search,
		ListingType: filters.ListingType,
		MinPrice:    filters.MinPrice,
		MaxPrice:    filters.MaxPrice,
		Sort:        filters.Sort,
	})

	if err != nil {
		return nil, fmt.Errorf("list recent listings: %w", err)
	}

	return listings, nil

}

func (s *Service) ListBySeller(ctx context.Context, sellerID uuid.UUID) ([]db.ListListingsBySellerRow, error) {
	listings, err := s.store.ListListingsBySeller(ctx, sellerID)

	if err != nil {
		return nil, fmt.Errorf("list listings by seller: %w", err)
	}

	return listings, nil
}

func (s *Service) AddPhoto(ctx context.Context, listingID, sellerID uuid.UUID, file io.Reader) (db.ListingPhoto, error) {
	listing, err := s.Get(ctx, listingID)
	if err != nil {
		return db.ListingPhoto{}, err
	}

	if listing.SellerID != sellerID {
		return db.ListingPhoto{}, ErrNotYourListing
	}

	existing, err := s.store.ListListingPhotos(ctx, listingID)
	if err != nil {
		return db.ListingPhoto{}, fmt.Errorf("list photos: %w", err)
	}

	if len(existing) >= 5 {
		return db.ListingPhoto{}, ErrTooManyPhotos
	}

	url, publicID, err := s.photos.Upload(ctx, file)
	if err != nil {
		return db.ListingPhoto{}, err
	}
	return s.store.CreateListingPhoto(ctx, db.CreateListingPhotoParams{
		ListingID: listingID,
		Url:       url,
		PublicID:  publicID,
		Position:  int32(len(existing)),
	})

}

func (s *Service) ListingPhotos(ctx context.Context, listingID uuid.UUID) ([]db.ListingPhoto, error) {

	photos, err := s.store.ListListingPhotos(ctx, listingID)

	if err != nil {
		return nil, fmt.Errorf("list photos: %w", err)
	}

	return photos, nil
}

func (s *Service) UpdateStatus(ctx context.Context, listingID, sellerID uuid.UUID, status string) error {
	if status != "ACTIVE" && status != "SOLD" {
		return ErrInvalidStatus
	}

	listing, err := s.Get(ctx, listingID)
	if err != nil {
		return err
	}

	if listing.SellerID != sellerID {
		return ErrNotYourListing
	}

	err = s.store.UpdateListingStatus(ctx, db.UpdateListingStatusParams{
		Status: status,
		ID:     listingID,
	})

	if err != nil {
		return fmt.Errorf("update listing status: %w", err)
	}
	return nil
}
func (s *Service) Delete(ctx context.Context, listingID, sellerID uuid.UUID) error {
	listing, err := s.Get(ctx, listingID)
	if err != nil {
		return err
	}

	if listing.SellerID != sellerID {
		return ErrNotYourListing
	}

	photos, err := s.store.ListListingPhotos(ctx, listingID)
	if err != nil {
		return fmt.Errorf("list photos: %w", err)
	}

	if err := s.store.DeleteListing(ctx, listingID); err != nil {
		return fmt.Errorf("delete listing: %w", err)
	}

	for _, p := range photos {
		if err := s.photos.Delete(ctx, p.PublicID); err != nil {
			log.Println("delete photo from cloudinary:", err)
		}
	}

	return nil
}

func (s *Service) Save(ctx context.Context, userID, listingID uuid.UUID) error {
	_, err := s.store.GetListing(ctx, listingID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		return fmt.Errorf("get listing: %w", err)
	}

	err = s.store.SaveListing(ctx, db.SaveListingParams{UserID: userID, ListingID: listingID})
	if err != nil {
		return fmt.Errorf("save listing: %w", err)
	}
	return nil
}

func (s *Service) Unsave(ctx context.Context, userID, listingID uuid.UUID) error {
	err := s.store.UnsaveListing(ctx, db.UnsaveListingParams{UserID: userID, ListingID: listingID})
	if err != nil {
		return fmt.Errorf("unsave listing: %w", err)
	}
	return nil
}

func (s *Service) IsSaved(ctx context.Context, userID, listingID uuid.UUID) (bool, error) {
	saved, err := s.store.IsListingSaved(ctx, db.IsListingSavedParams{UserID: userID, ListingID: listingID})
	if err != nil {
		return false, fmt.Errorf("is listing saved: %w", err)
	}
	return saved, nil
}

func (s *Service) ListSaved(ctx context.Context, userID uuid.UUID) ([]db.ListSavedListingsRow, error) {
	listings, err := s.store.ListSavedListings(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("list saved listings: %w", err)
	}
	return listings, nil
}

var reportReasons = map[string]bool{
	"SCAM":       true,
	"OFFENSIVE":  true,
	"PROHIBITED": true,
	"AI":         true,
	"OTHER":      true,
}

func (s *Service) Report(ctx context.Context, listingID, reporterID uuid.UUID, reason, details string) error {
	if !reportReasons[reason] {
		return ErrInvalidReason
	}

	details = strings.TrimSpace(details)
	runes := []rune(details)
	if len(runes) > 500 {
		details = string(runes[:500])
	}

	listing, err := s.Get(ctx, listingID)
	if err != nil {
		return err
	}

	if listing.SellerID == reporterID {
		return ErrOwnListing
	}

	err = s.store.CreateReport(ctx, db.CreateReportParams{
		ListingID:  listingID,
		ReporterID: reporterID,
		Reason:     reason,
		Details:    details,
	})
	if err != nil {
		return fmt.Errorf("create report: %w", err)
	}
	return nil
}

func (s *Service) ListReported(ctx context.Context) ([]db.ListReportedListingsRow, error) {
	listings, err := s.store.ListReportedListings(ctx)
	if err != nil {
		return nil, fmt.Errorf("list reported listings: %w", err)
	}
	return listings, nil
}

func (s *Service) DismissReports(ctx context.Context, listingID uuid.UUID) error {
	if err := s.store.DeleteReports(ctx, listingID); err != nil {
		return fmt.Errorf("dismiss reports: %w", err)
	}
	return nil
}

func (s *Service) AdminDelete(ctx context.Context, listingID uuid.UUID) error {
	listing, err := s.Get(ctx, listingID)
	if err != nil {
		return err
	}
	return s.Delete(ctx, listingID, listing.SellerID)
}
