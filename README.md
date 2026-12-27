<div align="center">

# StudioSpace API

**Hardened REST API & authentication service powering the StudioSpace creative studio marketplace.**

<p>
  <a href="https://studiospace-server-weld.vercel.app"><strong>Live API</strong></a> &nbsp;·&nbsp;
  <a href="https://studiospace-client-blush.vercel.app"><strong>Live Client</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/Mahathir003/studiospace-client"><strong>Client Repo</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20+" />
  <img src="https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Better--Auth-OAuth_2.0-111111?style=flat-square" alt="Better-Auth" />
  <img src="https://img.shields.io/badge/Deployed-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
</p>

</div>

---

## Live Production Response & Security Headers

<div align="center">
  <img src="./docs/screenshots/api-security-headers.png" alt="StudioSpace Live API Response Headers on Vercel" width="100%" />
  <br />
  <sub>Live response from <code>studiospace-server-weld.vercel.app</code> showing HSTS, <code>X-Frame-Options: DENY</code>, <code>X-Content-Type-Options: nosniff</code>, strict referrer policy, and credentialed CORS.</sub>
</div>

---

## Security Architecture

- **Session-Verified JWT Issuance:** `POST /api/jwt` validates the active **Better-Auth** session via `fromNodeHeaders(req.headers)` before minting an HTTP-only JWT cookie — caller-supplied identity fields are never trusted.
- **First-Party OAuth Proxy Support:** Better-Auth `baseURL` binds to `CLIENT_URL` in production so OAuth state and session cookies stay first-party on the client domain (preventing `state_mismatch` errors across domains).
- **Owner-Only & Role-Based Guards:** `PATCH`/`DELETE /api/studios/:id` enforce `ownerEmail === req.user.email`. `PATCH /api/bookings/:id` restricts cancelling to the guest/host and confirming/completing exclusively to the studio host.
- **Server-Side Pricing & Input Sanitization:** `POST /api/bookings` recomputes totals from authoritative MongoDB studio records and rejects past dates or invalid time ranges. All studio writes pass explicit field allowlists (`src/lib/validation.ts`), and search queries are regex-escaped.
- **Double-Booking Prevention:** Time-slot overlaps against `Confirmed` bookings are checked on both creation (`POST /api/bookings`) and host approval (`PATCH /api/bookings/:id`).
- **Privacy by Default:** Host `ownerEmail` addresses are stripped from public `GET /api/studios` and `GET /api/studios/:id` responses and exposed only to the verified owner.
- **HTTP Hardening:** `x-powered-by` disabled, `1mb` JSON payload cap, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and safe JSON 404/error handlers.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Health check (`{"status":"ok","message":"StudioSpace API is running"}`) |
| `ALL` | `/api/auth/*splat` | Public | Better-Auth handler (email/password, Google OAuth, sessions) |
| `POST` | `/api/jwt` | Session Required | Exchanges verified Better-Auth session for HTTP-only JWT cookie |
| `POST` | `/api/logout` | Public | Clears the HTTP-only JWT cookie |
| `GET` | `/api/studios` | Public | List studios (`?category=`, `?search=`, `?limit=`) |
| `GET` | `/api/studios/mine` | Protected | List studios owned by authenticated user |
| `GET` | `/api/studios/:id` | Public | Fetch studio details (`ownerEmail` included only for owner) |
| `POST` | `/api/studios` | Protected | Create a validated studio listing |
| `PATCH` | `/api/studios/:id` | Owner Only | Update an existing studio listing |
| `DELETE` | `/api/studios/:id` | Owner Only | Delete a studio listing |
| `GET` | `/api/bookings` | Protected | Fetch authenticated user's bookings |
| `GET` | `/api/bookings/incoming` | Protected | Fetch incoming booking requests for host-owned studios |
| `POST` | `/api/bookings` | Protected | Create a pending booking (server pricing + conflict check) |
| `PATCH` | `/api/bookings/:id` | Guest / Host | Update booking status with role-based transition rules |

---

## Environment Variables

Copy `.env.example` to `.env` and configure your environment:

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

> **Production note:** Set `CLIENT_URL` to your deployed frontend origin (e.g. `https://studiospace-client-blush.vercel.app`) without a trailing slash so CORS, Better-Auth trusted origins, and OAuth callbacks remain aligned.

---

## Project Structure

```text
src/
├── index.ts                 # Express app, security headers, CORS, auth mount & error handlers
├── auth.ts                  # Better-Auth config (MongoDB adapter, Google OAuth, cookies)
├── db.ts                    # MongoDB Atlas client & collections (studios, bookings)
├── seed.ts                  # Sample studio seed script (6 studios)
├── lib/
│   ├── dynamicImport.ts     # Runtime ESM import bridge for CommonJS builds
│   └── validation.ts        # Input sanitization, allowlists, date/time & regex helpers
├── middleware/
│   └── verifyToken.ts       # Strict JWT guard + optional user helper
└── routes/
    ├── studios.ts           # Studio CRUD & owner-only guards
    └── bookings.ts          # Booking creation, incoming requests & conflict checks
```

---

## Local Development

```bash
git clone https://github.com/Mahathir003/studiospace-server.git
cd studiospace-server
cp .env.example .env
npm install
npm run seed   # Optional: inserts 6 sample studios when collection is empty
npm run dev    # http://localhost:5000
```

### Scripts

```bash
npm run dev     # Watch mode with tsx
npm run build   # Compile TypeScript to dist/
npm run start   # Run compiled server from dist/index.js
npm run seed    # Seed sample studios
```

---

<div align="center">
  <sub>Built by <a href="https://github.com/Mahathir003">Mahathir003</a> · <a href="https://studiospace-server-weld.vercel.app">Live API</a></sub>
</div>
