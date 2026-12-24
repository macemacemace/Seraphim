package listings

import (
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"io"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type feedListingResponse struct {
	createListingResponse
	CoverURL string `json:"coverUrl"`
}
type photoResponse struct {
	ID       uuid.UUID `json:"id"`
	URL      string    `json:"url"`
	Position int32     `json:"position"`
}

type updateStatusRequest struct {
	Status string `json:"status"`
}

type listingDetailResponse struct {
	createListingResponse
	Photos     []photoResponse `json:"photos"`
	Status     string          `json:"status"`
	SellerName string          `json:"sellerName"`
}
type createListingRequest struct {
	Type        string  `json:"type"`
	Title       string  `json:"title"`
	Description string  `json:"description"`
	Price       int32   `json:"price"`
	Lat         float64 `json:"lat"`
	Lng         float64 `json:"lng"`
}

type createListingResponse struct {
	ID          uuid.UUID `json:"id"`
	SellerID    uuid.UUID `json:"sellerId"`
	Type        string    `json:"type"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Price       int32     `json:"price"`
	Lat         float64   `json:"lat"`
	Lng         float64   `json:"lng"`
	CreatedAt   time.Time `json:"createdAt"`
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Create(c *gin.Context) {
	sellerID := c.MustGet("userID").(uuid.UUID)
	var req createListingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	listing, err := h.service.Create(c.Request.Context(), CreateInput{

		SellerID:    sellerID,
		Type:        req.Type,
		Title:       req.Title,
		Description: req.Description,
		Price:       req.Price,
		Lat:         req.Lat,
		Lng:         req.Lng,
	})

	if err != nil {
		if errors.Is(err, ErrInvalidType) || errors.Is(err, ErrInvalidPrice) || errors.Is(err, ErrTitleRequired) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		log.Println("create listing:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}
	c.JSON(http.StatusCreated, createListingResponse{
		ID:          listing.ID,
		SellerID:    listing.SellerID,
		Type:        listing.Type,
		Title:       listing.Title,
		Description: listing.Description,
		Price:       listing.Price,
		Lat:         listing.Lat,
		Lng:         listing.Lng,
		CreatedAt:   listing.CreatedAt,
	})

}

func (h *Handler) Get(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	listing, err := h.service.Get(c.Request.Context(), id)

	if err != nil {
		if errors.Is(err, ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}

		log.Println("get listing:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return

	}

	photos, err := h.service.ListingPhotos(c.Request.Context(), id)

	if err != nil {
		log.Println("list photos: ", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	photoList := make([]photoResponse, 0, len(photos))
	for _, p := range photos {
		photoList = append(photoList, photoResponse{
			ID:       p.ID,
			URL:      p.Url,
			Position: p.Position,
		})
	}

	c.JSON(http.StatusOK, listingDetailResponse{
		createListingResponse: createListingResponse{
			ID:          listing.ID,
			SellerID:    listing.SellerID,
			Type:        listing.Type,
			Title:       listing.Title,
			Description: listing.Description,
			Price:       listing.Price,
			Lat:         listing.Lat,
			Lng:         listing.Lng,
			CreatedAt:   listing.CreatedAt,
		},
		Photos:     photoList,
		Status:     listing.Status,
		SellerName: listing.SellerName,
	})

}

type myListingResponse struct {
	feedListingResponse
	Status string `json:"status"`
}

func (h *Handler) Mine(c *gin.Context) {
	sellerID := c.MustGet("userID").(uuid.UUID)

	listings, err := h.service.ListBySeller(c.Request.Context(), sellerID)
	if err != nil {
		log.Println("list my listings:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	response := make([]myListingResponse, 0, len(listings))
	for _, l := range listings {
		response = append(response, myListingResponse{
			feedListingResponse: feedListingResponse{
				createListingResponse: createListingResponse{
					ID:          l.ID,
					SellerID:    l.SellerID,
					Type:        l.Type,
					Title:       l.Title,
					Description: l.Description,
					Price:       l.Price,
					Lat:         l.Lat,
					Lng:         l.Lng,
					CreatedAt:   l.CreatedAt,
				},
				CoverURL: l.CoverUrl,
			},
			Status: l.Status,
		})
	}

	c.JSON(http.StatusOK, response)
}

func parseFeedFilters(c *gin.Context) (FeedFilters, error) {
	filters := FeedFilters{
		Search:      strings.TrimSpace(c.Query("q")),
		ListingType: c.Query("type"),
		MinPrice:    0,
		MaxPrice:    -1,
		Sort:        c.Query("sort"),
	}
	if filters.Sort != "" && filters.Sort != "oldest" && filters.Sort != "price_asc" && filters.Sort != "price_desc" {
		return filters, ErrInvalidSort
	}
	if filters.ListingType != "" && filters.ListingType != "ITEM" && filters.ListingType != "SERVICE" {
		return filters, ErrInvalidType
	}
	if c.Query("minPrice") != "" {
		minPrice, err := strconv.ParseInt(c.Query("minPrice"), 10, 32)
		if err != nil || minPrice < 0 {
			return filters, ErrInvalidPrice
		}
		filters.MinPrice = int32(minPrice)
	}

	if c.Query("maxPrice") != "" {
		maxPrice, err := strconv.ParseInt(c.Query("maxPrice"), 10, 32)
		if err != nil || maxPrice < 0 {
			return filters, ErrInvalidPrice
		}
		filters.MaxPrice = int32(maxPrice)

	}
	return filters, nil
}

func (h *Handler) ListNearby(c *gin.Context) {
	filters, err := parseFeedFilters(c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if c.Query("lat") == "" && c.Query("lng") == "" {

		listings, err := h.service.ListRecent(c.Request.Context(), filters)

		if err != nil {
			log.Println("list recent listings:", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
			return
		}
		response := make([]feedListingResponse, 0, len(listings))
		for _, l := range listings {
			response = append(response, feedListingResponse{
				createListingResponse: createListingResponse{
					ID:          l.ID,
					SellerID:    l.SellerID,
					Type:        l.Type,
					Title:       l.Title,
					Description: l.Description,
					Price:       l.Price,
					Lat:         l.Lat,
					Lng:         l.Lng,
					CreatedAt:   l.CreatedAt,
				},
				CoverURL: l.CoverUrl,
			})

		}
		c.JSON(http.StatusOK, response)
		return
	}
	lat, err := strconv.ParseFloat(c.Query("lat"), 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "lat and lng are required numbers"})
		return
	}
	lng, err := strconv.ParseFloat(c.Query("lng"), 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "lat and lng are required numbers"})
		return
	}

	listings, err := h.service.ListNearby(c.Request.Context(), lat, lng, filters)
	if err != nil {
		if errors.Is(err, ErrInvalidLocation) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		log.Println("list nearby listings:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	response := make([]feedListingResponse, 0, len(listings))
	for _, l := range listings {
		response = append(response, feedListingResponse{
			createListingResponse: createListingResponse{
				ID:          l.ID,
				SellerID:    l.SellerID,
				Type:        l.Type,
				Title:       l.Title,
				Description: l.Description,
				Price:       l.Price,
				Lat:         l.Lat,
				Lng:         l.Lng,
				CreatedAt:   l.CreatedAt,
			},
			CoverURL: l.CoverUrl,
		})
	}
	c.JSON(http.StatusOK, response)

}

type Handler struct {
	service *Service
}

const maxPhotoSize = 5 << 20

func (h *Handler) AddPhoto(c *gin.Context) {
	sellerID := c.MustGet("userID").(uuid.UUID)

	listingID, err := uuid.Parse(c.Param("id"))

	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxPhotoSize+1024)

	fileHeader, err := c.FormFile("photo")

	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "photo is required and must be under 5MB"})
		return
	}

	file, err := fileHeader.Open()

	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "could not read photo"})
		return
	}

	defer file.Close()

	head := make([]byte, 512)
	n, err := file.Read(head)
	if err != nil && err != io.EOF {
		c.JSON(http.StatusBadRequest, gin.H{"error": "could not read photo"})
		return
	}

	contentType := http.DetectContentType(head[:n])
	if contentType != "image/png" && contentType != "image/jpeg" && contentType != "image/webp" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "photo must be JPG, PNG or WebP"})
		return
	}

	if _, err := file.Seek(0, io.SeekStart); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	photo, err := h.service.AddPhoto(c.Request.Context(), listingID, sellerID, file)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotYourListing) {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrTooManyPhotos) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		log.Println("add photo:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.JSON(http.StatusCreated, photoResponse{
		ID:       photo.ID,
		URL:      photo.Url,
		Position: photo.Position,
	})

}

func (h *Handler) UpdateStatus(c *gin.Context) {
	sellerID := c.MustGet("userID").(uuid.UUID)

	listingID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	var req updateStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}
	err = h.service.UpdateStatus(c.Request.Context(), listingID, sellerID, req.Status)
	if err != nil {
		if errors.Is(err, ErrInvalidStatus) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotYourListing) {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}

		log.Println("update listing status:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": req.Status})
}

func (h *Handler) Delete(c *gin.Context) {
	sellerID := c.MustGet("userID").(uuid.UUID)

	listingID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	err = h.service.Delete(c.Request.Context(), listingID, sellerID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotYourListing) {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}

		log.Println("delete listing:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.Status(http.StatusNoContent)
}

type savedListingResponse struct {
	ID        uuid.UUID `json:"id"`
	SellerID  uuid.UUID `json:"sellerId"`
	Type      string    `json:"type"`
	Title     string    `json:"title"`
	Price     int32     `json:"price"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"createdAt"`
	CoverURL  string    `json:"coverUrl"`
}

func (h *Handler) Save(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)
	listingID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	err = h.service.Save(c.Request.Context(), userID, listingID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "listing not found"})
			return
		}
		log.Println("save listing:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.Status(http.StatusNoContent)
}

func (h *Handler) Unsave(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)
	listingID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	err = h.service.Unsave(c.Request.Context(), userID, listingID)
	if err != nil {
		log.Println("unsave listing:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.Status(http.StatusNoContent)
}

func (h *Handler) IsSaved(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)
	listingID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	saved, err := h.service.IsSaved(c.Request.Context(), userID, listingID)
	if err != nil {
		log.Println("is listing saved:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"saved": saved})
}

func (h *Handler) Saved(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)

	listings, err := h.service.ListSaved(c.Request.Context(), userID)
	if err != nil {
		log.Println("list saved listings:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	response := make([]savedListingResponse, 0, len(listings))
	for _, l := range listings {
		response = append(response, savedListingResponse{
			ID:        l.ID,
			SellerID:  l.SellerID,
			Type:      l.Type,
			Title:     l.Title,
			Price:     l.Price,
			Status:    l.Status,
			CreatedAt: l.CreatedAt,
			CoverURL:  l.CoverUrl,
		})
	}

	c.JSON(http.StatusOK, response)
}

type reportRequest struct {
	Reason  string `json:"reason"`
	Details string `json:"details"`
}

func (h *Handler) Report(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)
	listingID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	var req reportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	err = h.service.Report(c.Request.Context(), listingID, userID, req.Reason, req.Details)
	if err != nil {
		if errors.Is(err, ErrInvalidReason) || errors.Is(err, ErrOwnListing) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "listing not found"})
			return
		}
		log.Println("report listing:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.Status(http.StatusNoContent)
}

type reportedListingsResponse struct {
	ID          uuid.UUID `json:"id"`
	Title       string    `json:"title"`
	SellerName  string    `json:"sellerName"`
	ReportCount int64     `json:"reportCount"`
	Reasons     []string  `json:"reasons"`
	Details     []string  `json:"details"`
}

func (h *Handler) Reported(c *gin.Context) {
	listings, err := h.service.ListReported(c.Request.Context())

	if err != nil {
		log.Println("list reported listings:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	response := make([]reportedListingsResponse, 0, len(listings))
	for _, l := range listings {
		response = append(response, reportedListingsResponse{

			ID:          l.ID,
			Title:       l.Title,
			SellerName:  l.SellerName,
			ReportCount: l.ReportCount,
			Reasons:     l.Reasons,
			Details:     l.Details,
		})
	}

	c.JSON(http.StatusOK, response)
}

func (h *Handler) DismissReports(c *gin.Context) {
	listingID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	if err := h.service.DismissReports(c.Request.Context(), listingID); err != nil {
		log.Println("dismiss reports:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.Status(http.StatusNoContent)
}

func (h *Handler) AdminDelete(c *gin.Context) {
	listingID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}

	if err := h.service.AdminDelete(c.Request.Context(), listingID); err != nil {
		if errors.Is(err, ErrNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		log.Println("admin delete listing:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.Status(http.StatusNoContent)
}
