# StudioSpace API (`studiospace-server`)

Backend REST API and authentication service for **StudioSpace**, a peer-to-peer creative studio marketplace.

- **Live API:** https://studiospace-server-weld.vercel.app
- **Live Client:** https://studiospace-client-blush.vercel.app

## Tech Stack

- **Runtime & Framework:** Node.js, Express 5, TypeScript
- **Database:** MongoDB Atlas (Native MongoDB Driver)
- **Authentication:** Better-Auth (Email/Password & optional Google OAuth 2.0), session-verified HTTP-only JWT cookies
- **Hosting:** Vercel Serverless Functions

## Security Highlights

- `POST /api/jwt` verifies the active Better-Auth session before minting a JWT cookie (never trusts caller-supplied identity fields).
- Owner-only enforcement on `PATCH /api/studios/:id` and `DELETE /api/studios/:id`.
- Role-based booking transitions on `PATCH /api/bookings/:id` (guests cancel pending requests; hosts confirm, complete, or decline/cancel).
- Server-side input validation, field allowlisting, escaped regex search, and authoritative booking pricing derived from MongoDB studio documents.
- Double-booking overlap checks on both booking creation and host confirmation.
- Host email addresses are stripped from public studio responses.

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_atlas_connection_string
DB_NAME=studiospaceDB
CLIENT_URL=http://localhost:3000
TRUSTED_ORIGINS=http://localhost:3000
JWT_SECRET=replace_with_a_strong_random_secret
BETTER_AUTH_SECRET=replace_with_a_strong_random_secret
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

## Scripts

```bash
npm install
npm run seed   # Seeds 6 sample studios if the collection is empty
npm run dev    # Starts development server on http://localhost:5000
npm run build  # Compiles TypeScript to dist/
npm run start  # Runs compiled server from dist/index.js
```
