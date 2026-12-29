# ScamWatch Global

A moderation-first international scam reporting directory. Frontend: static HTML/CSS/JS for Vercel. API: Express on Render. Database: Neon PostgreSQL.

## Important product safeguards
- New reports are private and `pending` until an admin reviews them.
- Only approved reports appear in public search.
- Public reports use cautious language (`reported`, `under review`, `verified by moderation`) and never expose reporter identity or uploaded evidence.
- Reports should concern identifiable scam indicators (domains, phone numbers, emails, payment handles, wallet addresses, social profiles). Do not publish home addresses, identity documents, private conversations, or unrelated personal data.
- Provide a clear dispute channel and correct/remove inaccurate reports promptly.

## 1. Create the Neon database
1. Create a Neon project and copy its pooled connection string.
2. Run `backend/schema.sql` in the Neon SQL Editor.

## 2. Deploy the API to Render
Create a Web Service from this repository:
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`

Set environment variables:
- `DATABASE_URL`: Neon pooled connection string
- `FRONTEND_URL`: exact Vercel URL, e.g. `https://scamwatch-global.vercel.app`
- `SESSION_SECRET`: random secret of at least 32 characters
- `ADMIN_EMAIL`: email for the first admin account
- `NODE_ENV`: `production`
- `PORT`: Render supplies this automatically

After deployment, call `POST /api/setup/claim-admin` once with the email and password for `ADMIN_EMAIL`. This endpoint only works when no admin exists and the email matches the environment variable. Remove `ADMIN_EMAIL` after claiming the admin if desired.

## 3. Deploy the frontend to Vercel
Import the repository into Vercel:
- Root directory: `frontend`
- Framework preset: Other
- Build command: leave empty
- Output directory: `.`

Set `API_BASE_URL` in `frontend/config.js` to the Render service URL (no trailing slash), then redeploy. Example: `https://scamwatch-api.onrender.com`.

## Local development
- API: `cd backend && npm install && cp .env.example .env && npm start`
- Frontend: serve the `frontend` folder with any static server and update `frontend/config.js`.

## Free-tier reality check
Render free services may sleep and are not a dependable production hosting tier. Vercel Hobby is intended for personal, non-commercial use. Check current provider terms and limits before public or commercial launch. Avoid relying on free-tier services for safety-critical reporting.

## Before public launch
This starter is not a substitute for a security or legal review. Add email verification, durable distributed rate limiting, bot protection, automated backups, monitoring, a documented takedown/appeal process, a privacy policy, terms, retention/deletion controls, and a jurisdiction-aware legal review. Test authorization, CORS, session handling, abuse cases, and database access. Never commit `.env` or credentials.
