![Seraphim](docs/banner.png)

# Seraphim - Student Marketplace

A marketplace for students of every faculty and university. Sell the books, notes and things you no longer need, offer a service like tutoring, and chat with buyers in real time.

**Live:** [seraphim.martinjakovoski.dev](https://seraphim.martinjakovoski.dev)

## Features

- **Listings:** items with up to 5 photos, or services, with a price, description and status (active or sold)
- **Nearby feed:** listings within 50 km of you, with search, type and price filters and 4 sort orders. Without location sharing you see all listings.
- **Real-time chat:** messages arrive live over WebSockets, with unread badges, "Seen" receipts and a typing indicator
- **Saved listings:** bookmark listings and find them again on one page
- **Accounts:** register and log in with short-lived access tokens and rotating refresh tokens, so you stay logged in safely
- **Profile:** your listings, mark them as sold or delete them
- **Mobile first:** every page is designed for phones first, then larger screens

## Tech stack

| Part | Tech |
|---|---|
| Frontend | React, TypeScript, Vite, React Router |
| Backend | Go, Gin, gorilla/websocket |
| Database | PostgreSQL with PostGIS, sqlc, goose migrations |
| Photos | Cloudinary |
| Hosting | Render (Docker), Neon (database) |

## Architecture

- **One deployable service:** the Go server serves the API, the WebSocket and the built React app, so there is one URL and no CORS. Unknown paths fall back to `index.html` so React Router can handle them.
- **Backend layers:** each feature (`auth`, `listings`, `messages`, `realtime`) has a handler (HTTP), a service (rules) and a store interface (database). Interfaces are defined where they are used, so services can be tested with fakes.
- **SQL first:** queries are written by hand in `backend/queries` and turned into typed Go code by sqlc.
- **Location:** listings are stored as PostGIS points, rounded to about 1 km, and the feed uses `ST_DWithin` for the 50 km radius.
- **Live updates:** a hub keeps every user's open WebSocket connections (one user can be on a laptop and a phone). Sending a message saves it and pushes it to both people in the chat.

## Running locally

You need Docker, Go and Node.js.

1. Copy `.env.example` to `.env` (database user and password) and `backend/.env.example` to `backend/.env` (database URL, JWT secret, Cloudinary keys).
2. Install the dependencies:
   ```bash
   npm install
   npm install --prefix frontend
   go install github.com/air-verse/air@latest
   go install github.com/pressly/goose/v3/cmd/goose@latest
   ```
3. Start the database and run the migrations from `backend/`:
   ```bash
   docker compose up -d
   cd backend
   goose postgres "<your DATABASE_URL>" -dir migrations up
   ```
4. Start the API and the frontend together from the root:
   ```bash
   npm run dev
   ```

The app runs at `http://localhost:5173` and the API at `http://localhost:8081`.

## Development log

How the project was built, the decisions along the way and the mistakes, in [DEVLOG.md](DEVLOG.md).

## Use of AI

I wrote the application code myself, with Claude (Claude Code) as a tutor: it explained concepts, reviewed and tested my code, and pointed out mistakes. Some parts were written by Claude on my request, such as the text of the About, Terms and Privacy pages, turning my logo drawing into an SVG, the Saved icon, the banner and a few fixes. The DEVLOG lists where AI helped and where it got things wrong.
