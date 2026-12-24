# Seraphim development log

A short log of what I worked on, what I decided, where I got stuck and where AI helped or got things wrong.

**How this log is written:** I write all the app code myself, with Claude (Claude Code) as a tutor that explains, reviews my code and checks it. Claude keeps notes after every session, and drafts the entries in this log from those notes every few sessions. I read every entry before committing it.

Entries up to 15 Nov 2026 were written on 15 Nov from those session notes, when I received the official project guidelines and learned a log was required. From then on the log is updated as the project goes.

---

## 28 Sep - 5 Oct: setup

- Set up the monorepo: Go backend in `backend/`, React + TypeScript (Vite) in `frontend/`, Postgres with PostGIS in Docker, GitHub Actions CI.
- **Decision: a real Go backend instead of a mock.** Only the frontend is graded, but I wanted to learn Go and WebSockets, and a real API makes the frontend work against real data.
- **Decision: React instead of Angular.** I already used React in my Eclipse project and wanted to go deeper with it rather than learn two new things at once (Go and Angular).
- **Decision: tooling.** goose for migrations, sqlc to generate typed Go code from SQL (instead of an ORM, so I write and understand the SQL myself).
- First week of the plan was finished on day 1.

## 29 Sep - 17 Oct: authentication

- Register, login with a JWT access token, auth middleware, `GET /api/me`, register and login pages with styling.
- **Decision: build auth by hand (bcrypt + JWT) instead of Supabase Auth.** I used Supabase Auth before, and building it myself was the point.
- **Decision: any email can register.** Many students don't have a university email, and graduates selling books are welcome too.
- **Decision: refresh tokens and email verification moved to later,** so listings could start on time.
- Chose the colour palette and set it up as CSS variables from the start, mobile-first.
- Stuck on: CI went red only because a file was not formatted with gofmt. I learned to format before committing.
- Stuck on: I worked on a feature branch on my laptop and my PC didn't have it, because sync only pulls the current branch. Decided to work on main.
- My mistakes: VS Code auto-imported a crypto package (`secretbox`) when I typed `secret`; `=` instead of `==`; I copied the register page for login and forgot to change the URL.
- AI helped: explaining `errors.As` (compared it to `instanceof` in JavaScript) and Go error wrapping.

## 18 - 27 Oct: listings, feed, sell and detail pages

- Listings table with a PostGIS location, endpoints to create a listing, get one, and a feed of listings within 50 km.
- **Decision: seller location is rounded to about 1 km before it is stored,** so the exact home address is never saved.
- **Decision: if the user blocks location, the feed shows all listings, newest first,** instead of an error page.
- Feed page with the browser geolocation API, a card grid, loading dots and an empty state. Sell page and listing detail page (`/listings/:id`).
- **Decision: nav bar postponed** until messaging, because messages need a badge in it. The feed got its own Sell button for now.
- Stuck on: location was "automatically blocked" in Chrome, so the feed never loaded nearby listings. Resetting the site permission fixed it.
- Stuck on: I pushed a broken commit to main once (CI red) and fixed it the same evening.
- My mistakes: one condition in the Sell page set the wrong variable, and `eslint --fix` turned it into a `const` and hid the bug. Lesson: auto-fix silences warnings, it doesn't fix logic.
- My mistakes: `==` instead of `===` in TypeScript, code typed into the wrong file.

## 28 Oct - 5 Nov: photos

- **Decision: Cloudinary for photo storage.** MinIO no longer has a free tier. I compared Cloudinary, Cloudflare R2 and Supabase Storage and picked Cloudinary.
- Up to 5 photos per listing, required for items, optional for services. Max 5 MB, JPG, PNG or WebP only. The Go API checks the real file type from the first bytes of the file, not just the file name.
- Upload endpoint, file picker on the Sell page, photos on the detail page with arrows and thumbnails.
- **Decision: the arrows wrap around** (next on the last photo goes to the first).
- Thumbnails are buttons, not plain images, so they work with the keyboard.
- Stuck on: my ownership check compared the listing ID instead of the seller ID, so anyone could add photos to any listing. Caught it in review and fixed it before it was used.
- Stuck on: new backend code "didn't work" because an old Go server was still running on the port and answering instead of the new one. I learned to check which process holds the port.
- AI got it wrong: Claude told me my photo viewer code was deleted, because it only read part of the file. It wasn't.
- Took 30 Oct - 4 Nov off for midterms.

## 5 - 8 Nov: cover photos and search

- First photo of each listing on the feed cards, using one SQL subquery instead of one extra request per card (avoiding the N+1 problem).
- Search in title and description.
- **Decision: search lives in the URL (`/?q=laptop`)**, so a search can be shared and the back button works.
- "Add photos" button instead of the default file input. The real input is visually hidden but still keyboard accessible.
- Tested the bad cases of photo upload: no token (401), a .txt file (400), someone else's listing (403), missing listing (404).
- Stuck on: sqlc said a column was "ambiguous" after I added the subquery. Fixed by naming the table (`listings.created_at`).
- AI got it wrong: Claude first told me to use `hidden` on the file input, which would have made it unreachable with the keyboard. Corrected to `opacity: 0`.
- AI got it wrong: Claude gave me `git add` paths relative to the wrong folder.

## 8 - 13 Nov: filters, sort, hot reload, profile

- Filters by type (item or service) and price range, and sort (newest, oldest, price up, price down). All of them live in the URL like search.
- **Decision: max price uses -1 for "no limit", not 0,** because a max price of 0 is a real search (free items). The API rejects negative prices from the URL, so -1 can't be sent by a user.
- Set up air for hot reload of the Go server, so the old-server-on-the-port problem is gone.
- Avatar button with the first letter of the name, profile page with log out, and an endpoint for my own listings.
- **Decision: the profile has no photo upload,** just a letter avatar. Google sign-in comes after messaging.
- My mistakes: I cut a SQL block instead of copying it, so one of the two feed queries lost the filters; a typo (`filers`) got copied to 5 lines; I wrote the max price check with the sign the wrong way round twice.
- AI got it wrong: Claude said both feed queries had the filter block when only one did, because it only read the top half of the file. Since then it reads whole files when checking.
- Stuck on: after a sync script ran, Vite kept serving an old version of the feed page, so the filters looked ignored even though my code was right. Saving the file again fixed it.

## 15 Nov: project guidelines

- Received the official guidelines on 13 Nov and compared the project against them.
- Missing: this log, a proposal (27 Nov), a deployed URL (14 Dec checkpoint), frontend tests, reusable components, error states for failed requests, README with AI disclosure, removing leftover starter files.
- **Decision: state management is `useState` plus the URL.** Search, filters and sort are URL search params (`useSearchParams`), so links can be shared and the back button works. Everything else is local component state. I didn't add Redux or a global store because no state is shared between pages yet. When the nav bar needs the logged-in user on every page, React Context is the likely next step.
- **Plan:** tests and README at the end before the deadline; reusable components and error states while finishing the profile page.

## 15 - 16 Nov: components, mark as sold, delete listing

- Moved the listing card out of the feed into its own `ListingCard` component, so the feed and my profile use the same card. Then a `LoadingDots` component for the loading state on three pages, and a `useCurrentUser` hook that loads the logged-in user.
- "My listings" grid on the profile page, Sold badge on the card.
- Mark as sold: a `PATCH /api/listings/:id/status` endpoint and a button that only the seller sees. It works both ways (sold and back to active), so a wrong click can be undone.
- Delete listing: removes the listing and its photos from Cloudinary. It asks for confirmation first.
- **Decision: delete the database row first, then the photos.** If deleting a photo fails, the listing is still gone for users, and the failure is only logged. The other order could leave a listing with broken photos.
- **Decision: edit listing waits** until after messaging, because messaging is the core feature.
- Stuck on: the profile showed the same photo on every card. My query compared `listing_id` without a table name, and SQL used the column from the inner table, so the condition was always true. Fixed with `listings.id`.
- Stuck on: deleted photos still loaded from Cloudinary's CDN cache. Fixed by asking Cloudinary to invalidate the cached file.
- My mistakes: the owner check compared the listing ID with the user ID again (the same mistake as in October); I forgot the `-- name:` line that sqlc needs, twice; a function pasted inside another function's closing brace; TypeScript's null check doesn't carry into a nested function, which confused me.
- **Process: fewer commits.** I was committing after every small step, so now I commit when a whole feature works, usually 2 to 4 times per session.

## 18 Nov: messaging starts

- **Decision: one conversation per listing per buyer.** A buyer asking about the same listing twice gets the same chat. I rejected one chat per pair of users, because then questions about different listings would mix together.
- Database: `conversations` (listing, buyer, seller, last read times for "Seen") and `messages`. The database blocks a seller from messaging themselves.
- Start conversation endpoint: get or create, using `ON CONFLICT` so two quick clicks can't create two chats.
- **Plan:** REST endpoints first (start chat, send, history, inbox), then the chat page, then WebSockets for live messages, then unread, Seen and typing. Real-time messaging is my "hard part" for the project.
- My mistakes: table references in the singular (`seller` instead of `users`), a unique rule on the wrong columns that would have allowed only one buyer per listing, messages ordered newest first when a chat reads oldest first.
- AI got it wrong: Claude gave me a whole new file at once when we started messaging. That's too much to follow, so we went back to small parts.

## 22 Nov: send, history, inbox, chat page

- REST endpoints for messaging: send a message, load a chat's history, and my inbox (every chat with the listing title, the other person's name and the last message).
- Every endpoint checks that the user is the buyer or the seller of the chat, otherwise 403. Messages are trimmed and limited to 2000 characters, counted as characters and not bytes, because Macedonian text uses Cyrillic letters that take 2 bytes each.
- "Message seller" button on the listing page and a chat page with bubbles (mine on the right, theirs on the left).
- **Decision: the inbox only lists chats that have at least one message,** so clicking "Message seller" and leaving doesn't create empty chats in the seller's inbox.
- My mistakes: I put the happy path inside the `if err != nil` block, pasted query pieces after the `;` of the query twice, and used the chat id where I needed my user id to decide which bubbles are mine.
- AI helped: when my chat page was a mess I asked Claude to rewrite it, and it listed the 5 things it changed so I could see what I had wrong.

## 23 Nov: names, chat header, messages layout

- The listing page shows who listed it. The chat shows a header with who you're talking to and a link to the listing, and each bubble has the sender's name above it.
- A conversation details endpoint that returns both names, with the same participant check.
- **Decision: no separate inbox page.** On desktop the chat list is a sidebar next to the open chat (nested routes with `<Outlet />`). On a phone the open chat is full screen with a "Chats" back link. I rejected a slide-in drawer for now because a back link is simpler and works; the drawer can come in polish week.
- Stuck on: the JSON key from Go, the TypeScript type and the JSX all have to use the same name. I had three different spellings and the name just didn't show up, without any error.
- My mistakes: I put the details fetch outside the `useEffect` twice (no token there, and it fetched on every render), and my phone CSS rules came after the desktop ones, so the later rule won.

## 26 Nov: unread dots

- A dot on chats with messages I haven't read. The inbox query checks if the other person sent a message after the time I last opened the chat.
- Opening a chat calls `POST /conversations/:id/read`, which saves the time for my side only (buyer or seller).
- **Decision: a single unread flag instead of an unread count,** because a dot is enough for the list. A count comes back with the nav bar badge.
- Stuck on: the dot sometimes stayed on the chat I had open, because the list reloads at the same time as the "read" request. Fixed by never showing the dot on the open chat.
- Stuck on: my PC had an unpushed commit for the same feature that I had finished on the laptop, and syncing left git in a half-finished rebase with conflict markers. Fixed by aborting the rebase and resetting the PC to the laptop version, which had everything.
- My mistakes: a `CASE` that returned the user ids instead of the read times (sqlc accepted it, Postgres would have failed at runtime), and I didn't know TypeScript's `!==` yet.

## 29 Nov: scope check, WebSocket hub

- Compared what's left with the time until 27 Dec. **Decision:** email verification, password reset and Google sign-in move to after the deadline, I'll build them on my own. Favourites stay in, after deploy. Trust and safety (report, block) and the info and legal page come at the end.
- Started WebSockets, my "hard part". The hub is a phone book: user id to the set of that user's open connections (laptop and phone at the same time). It has `Add`, `Remove` and `Send`, and `Send` cleans up dead connections.
- The hub is guarded by a mutex, because every connection runs in its own goroutine and Go maps can't be written from two goroutines at once. It also makes writes take turns, since a WebSocket connection only allows one writer at a time.
- The WebSocket handler checks the token from the URL (`/api/ws?token=...`) before upgrading, because browsers can't send an `Authorization` header when opening a WebSocket. Then it registers the connection and keeps reading until the tab closes.
- To share the token check with the new package I renamed `parseAccessToken` to `ParseAccessToken`: in Go a capital first letter is what makes a function public.
- My mistakes: curly braces instead of brackets around the imports, `Lock` instead of `Unlock` in the `defer` (that would freeze the server the first time anyone connects, a deadlock), and calling `Remove` from inside itself.
- Next: the `/api/ws` route, then pushing new messages through the hub, then the React side.

## 30 Nov: live messages

- Added the `/api/ws` route. Sending a message now also pushes it through the hub to both people in the chat, so it shows up without a refresh.
- The messages service doesn't know about WebSockets. It only gets a small `pusher` interface with one `Send` method, and `main.go` passes the hub in. That keeps the service testable with a fake.
- Stuck on: my own message showed up twice, once from the send request and once from the socket. Fixed by checking the message id before adding it.
- **Decision: one WebSocket per tab, shared by the inbox and the open chat,** instead of each page opening its own. The chat subscribes to events and unsubscribes when it closes.
- My mistakes: I created a second hub in `main.go` instead of passing the same one (messages would have gone to a hub with nobody connected), and wrote a type where a value was needed (`push: pusher`).

## 2 Dec: Seen, typing, reconnect

- "Seen" under my last message once the other person has read it. Opening a chat sends a `read` event to both people, so it updates live.
- Typing indicator: typing in the chat sends a small event over the socket, and the other person sees "is typing..." for 3 seconds. It's throttled to one event every 2 seconds, so 40 keystrokes send 1 event instead of 40.
- **Decision: typing events are never saved in the database.** They only matter for a few seconds, so they go straight from one socket to the other.
- The socket reconnects by itself 2 seconds after it drops (lost wifi, server restart), and then reloads the chat list to catch anything missed.
- Stuck on: the reconnect needs to know if the socket closed by accident or because I left the page, otherwise it reconnects forever after leaving. Fixed with a `stopped` flag that the cleanup sets.
- My mistakes: the typing block ended up nested inside the read block, and I kept old lines next to their replacements twice.

## 3 Dec: nav bar

- A nav bar on every page: logo, search, messages, sell, and the login button or my avatar. The search moved from the feed into the nav, and searching from another page goes back to the feed with the results.
- A pathless `Layout` route wraps every page except login and register, so the nav is written once.
- On phones the search box drops to its own row (flex `order` plus `flex-wrap`).
- Removed CSS that no component used anymore after the move.

## 5 Dec: message icon and unread badge

- Drew a speech bubble icon with typing dots as my own SVG component. It uses `currentColor`, so it takes the link's color and will turn gold in dark mode without extra CSS. I looked at icon libraries like lucide-react (what most projects use), but chose to draw this one myself.
- The "Listings" heading is visually hidden instead of deleted: sighted users see where they are from the nav, but screen readers still need the `<h1>`.
- Unread badge on the message icon, live on every page.
- **Decision: lifted the socket and the chat list up from the inbox page to `Layout`,** because `Layout` is the common parent of the nav and every page. The nav gets the unread count as a prop, the pages get the rest through the router's outlet context. I considered React Context, but `Layout` already sits in the right place, so it wasn't needed.
- Typing events no longer reload the chat list, since the socket now runs on every page.
- My mistakes: I wrote `{MessageIcon}` instead of `<MessageIcon />` (the function instead of calling it), and while adding the prop to the nav I wrote a second `NavBar` function instead of changing the first line of the existing one.

## 6 Dec: error states, own icons, logo

- Every fetch now has an error state: if a request fails, the page shows a red error box (one reusable `ErrorMessage` component with `role="alert"`) instead of staying empty or loading forever. That covers the feed, the listing page, my profile, the inbox, the chat and the sell form. The guidelines require loading, empty and error states for every async call.
- The pattern: check the special cases first (404 shows "Listing not found", 401 logs me out), then `!res.ok` throws, and `.catch` sets the error. When sending a chat message fails, the text stays in the box so it isn't lost.
- **Decision: my own SVG icons instead of emojis or an icon library.** Made a folder of small icon components (alert, item, service, message). Emojis look different on every phone and don't feel finished.
- Turned my logo into an SVG and used it in the nav and as the browser tab icon.
- Stuck on: a fetch that fails because of the network never reaches `.then`, it goes straight to `.catch`. A server error (500) does reach `.then`, so both paths need handling.
- My mistakes: the `!res.ok` check nested inside the 404 block, an old `.then` kept next to the new one, a `catch` placed inside an `if`, and twice I asked for a check before saving the file.
- AI helped: Claude untangled one broken edit in the delete handler on my request (a duplicated `.then` and an extra brace).

## 8 - 9 Dec: refresh tokens

- Until now a login gave one token that lived 24 hours, and then you were suddenly logged out, possibly in the middle of the demo.
- Now login returns two tokens: a short access token (15 minutes) sent with every request, and a long refresh token (30 days) that is only used to get a new access token from `POST /api/auth/refresh`.
- The refresh token is 32 random bytes. The database stores only its SHA-256 hash, like a password, so a leaked database doesn't leak working tokens.
- **Rotation:** every refresh deletes the used token and issues a new pair, so a stolen refresh token works at most once. An expired one gets a 401 and its row is deleted.
- Frontend: one `authFetch` helper replaces the plain `fetch` for every request that needs login. It adds the token, and on a 401 it refreshes once and retries the request. If the refresh fails too, both tokens are removed and the page sends me to login.
- Stuck on: the chat page fires three requests at once. With an expired token all three got a 401 and each tried to refresh with the same refresh token, but rotation makes the second and third fail. Fixed by sharing one refresh promise: the first 401 starts the refresh and the others wait for the same one.
- The WebSocket now reads the token fresh on every reconnect, so after a refresh it doesn't keep retrying with the expired one.
- Logout now calls `POST /api/auth/logout`, which deletes the refresh token on the server, and then reloads the page so the open socket and all old state are gone.
- **Decision: tokens stay in localStorage for now.** An httpOnly cookie is safer against XSS (scripts can't read it), but it needs CSRF protection and gets complicated when frontend and backend live on different domains. React escapes everything I render, so the XSS risk is low. Moving the refresh token into an httpOnly cookie is on the list for after the deadline.
- My mistakes: I saved the token under `"refresh"` but read `"refreshToken"`, and wrote `data.refreshTokens` with an extra s. Neither gives an error, they would just log you out after 15 minutes. One rule: the same name everywhere (Go json tag, JSON key, localStorage key). Also `404` where I meant `401`, and a hand-typed block with a `;` after the function signature that pushed half the function outside it.
- AI helped: on my request Claude finished the `authFetch` file, removed the leftover `Authorization` headers from all pages, and changed the socket to read the token fresh. Claude tested it by breaking the token on purpose: the page loaded with exactly one refresh call.

## 9 - 10 Dec: deploy

- **Decision: one Render web service for everything.** Go serves the built React app as well as the API, so there is one URL, no CORS, and `/api` and the WebSocket keep the same paths as in development. I rejected Vercel for the frontend: it can't run a long-lived Go server with WebSockets, so the API would live elsewhere anyway, and Vercel's proxy doesn't forward WebSockets.
- **Decision: Neon for the database** (free Postgres with PostGIS) instead of Render's free Postgres, which expires after a while.
- SPA fallback: Go sends a real file if it exists (JavaScript, CSS, the logo), JSON 404 for unknown `/api/` paths, and `index.html` for everything else, so refreshing on `/me` or `/listings/123` works. `filepath.Clean` keeps requests from reading files outside the build folder.
- A multi-stage Dockerfile: one stage builds React, one builds Go, and the final image only keeps the server binary and the built files (72 MB). `.dockerignore` keeps my local `.env` out of the image; secrets are set in Render's settings instead.
- The chat uses `wss://` when the page is on https (browsers block plain `ws://` there), and the server only accepts WebSocket connections from my own domains (`ALLOWED_ORIGIN`). WebSockets ignore CORS, so this check is the WebSocket version of it.
- `GET /api/ping` answers without touching the database, for a keep-alive pinger. The free server sleeps after 15 minutes, and the database should still be allowed to sleep.
- Ran the migrations on Neon with the direct connection, not the pooled one, because my Go server already has its own connection pool.
- Live at https://seraphim.martinjakovoski.dev (a subdomain of my portfolio domain, one CNAME record at Porkbun).
- Stuck on: the https certificate stayed "pending" for a long time. The first attempt failed because it ran before my DNS record existed. Deleting and re-adding the domain on Render fixed it in 30 seconds.
- My mistakes: `npm run dev` instead of `npm run build` in the Dockerfile (the dev server never finishes, so the build would hang), an empty `STATIC_DIR`, splitting the origin list on `/` instead of `,`, and VS Code auto-importing a random `defaults` package again.
- AI got wrong: the first origin check allowed only one origin, so the chat would have stopped working on the old Render URL once I added my domain. We changed it to accept a comma-separated list.

## 14 Dec: checkpoint

- Submitted the checkpoint with the repo and the deployed URL.

## 14 Dec: footer, info pages, saved listings, README

- A footer on every page with links to new About, Terms and Privacy pages. The app shell is a flex column, so the footer stays at the bottom even on short pages.
- **Saved listings** (I renamed "favourites" to "saved"): a bookmark button next to "Message seller", a Saved page, and a bookmark icon in the nav. The table has a composite primary key (user, listing), so the same listing can't be saved twice, and it cascades when a user or listing is deleted. Saving twice is not an error (`ON CONFLICT DO NOTHING`), and sold listings stay in the list.
- The save button is icon-only, so it has an `aria-label` and `aria-pressed`. When saved, the bookmark fills in.
- The feed grid changed from `auto-fit` to `auto-fill`, so a single card no longer stretches across the whole page.
- Wrote the README with a banner, features, the stack, architecture and an AI disclosure.
- Stuck on: I ran the new migration and it finished in 289 ms, far too slow for my local database. My terminal still had the Neon connection string from deploy day, so it went to production first. No harm done, since production needed it anyway, but now I read the connection string from `.env` every time.
- My mistakes: I nested new routes inside the `/messages` route three times, used POST instead of DELETE for "unsave", put `toggleSave` inside another function, and mixed up 404 and 401 again.
- AI helped: Claude wrote the About, Terms and Privacy texts, the bookmark icon with its filled version, the first draft of the README, and the banner image, all on my request.

## 16 - 17 Dec: tests, accessibility, dark mode colours

- **Frontend tests with Vitest**, jsdom and Testing Library, 9 tests in 3 files:
  - `timeAgo` with fake timers, so "5 minutes ago" doesn't depend on when the test runs.
  - The bookmark icon, filled and outline.
  - `authFetch`, the most important one: a 401 refreshes once and retries, three requests that fail at the same time share ONE refresh, and without a refresh token it gives the 401 back instead of looping.
- **Accessibility pass:**
  - The accent teal had 3.3:1 contrast on white, below the 4.5:1 that text needs. Darkened it to `#147888` (5.2:1), with a separate colour for input borders.
  - Visible labels on the login, register and sell forms, plus `autoComplete` so password managers work.
  - A skip link to the main content, and a focus ring for keyboard users on everything.
  - The chat is a `role="log"`, so screen readers announce new messages, and "is typing" is announced too.
  - The loading dots say "Loading" to screen readers, and animations stop for people who turned off motion in their system settings.
- **Dark mode colours:** every colour was already a CSS variable, so dark mode is one block of different values (navy background, gold accent). The last hard-coded reds became an `--error` variable with a lighter red for the dark background.
- My mistakes: I installed the test packages in the repo root instead of `frontend/`, missed a comma in `package.json`, wrote a test with JSX in a `.ts` file, and made a variable reference itself (`--error: var(--error)`).
- AI helped: on my request Claude did most of the accessibility pass (labels, landmarks, aria attributes, the skip link) and fixed my Vitest config.

## 19 Dec: theme toggle

- **The logo is now a React component** instead of an image. The wings use `currentColor`, so they're dark on the light theme and white on the dark one. The pupil keeps a fixed dark colour, so it still reads as an eye.
- **A sun/moon button in the nav switches the theme.** It sets `data-theme` on `<html>`, the CSS swaps all variables, and the choice is saved in localStorage.
- **No white flash:** a small script in `index.html` picks the theme before the page is drawn (saved choice first, then the system setting). If React did this, dark mode users would see the light page for a moment on every load.
- **The switch fades instead of jumping:** for 0.4 seconds after a click, a class on `<html>` adds a colour transition to every element, and then it's removed again, so hover effects stay fast.
- The new icon rises from below on every click. A new React `key` creates a fresh element, and a fresh element plays its CSS animation again.
- Hover tooltips on every nav item ("Home", "Saved listings", "Messages", "Post a listing", "Your account"), and a "Go back home" button when the Saved page can't load.
- **Decision: kept the native `<select>` for sorting.** I wanted the menu to grow out of the button, but the browser draws a select's list itself and CSS can't animate it. A custom dropdown would need about 90 lines of JavaScript plus keyboard support, for a 0.2 second animation. The native one already works with the keyboard, screen readers and phones.
- Stuck on: the Saved page showed an error on my desktop PC. The table only existed on the laptop and on Neon, because I'd never run that migration on this computer's database.
- My mistakes: I pasted whole `<path>` elements where only the path text belonged, wrote `:root [data-theme]` with a space (that means "inside of", so nothing matched), and saved the theme under the key `"light"` instead of `"theme"`.
- AI helped: Claude drew the sun and moon icons, designed the rise animation and the fade, checked every page in dark mode, and on my request added the tooltips and the home button.

## 21 Dec: more frontend tests

- **7 more tests in 5 files, 16 in total:** the listing card (price, "Free", Sold badge), the unread dot in the inbox, the theme toggle, login (saves both tokens, or shows the server's error), and the Saved page when the server fails.
- Each new test was checked by breaking the code it covers on purpose: every time, exactly that test failed.
- AI helped: Claude wrote these 7 tests and did the check on my request. The professor said AI is fine for this kind of repetitive work.

## 21 - 24 Dec: delete account, reports, admin page

- **Delete account:** hold the button until it fills up, then confirm with your password. It also deletes your listings, messages and photos.
- **Report a listing:** a small window with 5 reasons and an optional text. The database only keeps one report per person for each listing.
- **Admin page:** shows the reported listings, most reported first, with the reasons. I can remove a listing or dismiss the reports.
- If you are not an admin, `/admin` shows a small easter egg.
- The professor asked for realistic demo data, so I replaced the joke listings on the live site.
- What I learned: hiding a page in React does not protect it, because anyone can still call the API. The backend checks the role on every request. 401 means "I don't know who you are" and 403 means "I know, but you're not allowed".
- Stuck on: the backend of the admin page was the hardest part, mostly the SQL query that groups many reports into one row.
- My mistakes: "Dismiss" first called the function that deletes the whole listing, and I had the two routes swapped. We caught it before I used it.
- AI helped: Claude wrote the easter egg, the hold button and password window, and the new privacy text. It also fixed the dismiss and remove code, removed unused CSS and posted the demo listings.
