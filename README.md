# StudioSpace API (`studiospace-server`)

Backend REST API and authentication service for **StudioSpace**, a peer-to-peer creative studio marketplace.

- **Live API:** [https://studiospace-server-weld.vercel.app](https://studiospace-server-weld.vercel.app)
- **Live Client:** [https://studiospace-client-blush.vercel.app](https://studiospace-client-blush.vercel.app)

## Tech Stack

- **Runtime & Framework:** Node.js, Express 5, TypeScript
- **Database:** MongoDB Atlas
- **Authentication:** Better-Auth (Email/Password & Google OAuth 2.0), JWT (`jsonwebtoken`), HTTP-only cookies
- **Hosting:** Vercel Serverless Functions

## Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
DB_NAME=studiospaceDB
CLIENT_URL=http://localhost:3000
JWT_SECRET=your_jwt_secret
BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=http://localhost:5000
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```
