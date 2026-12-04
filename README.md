# VidyaSarthi

A MERN school-support and authority command portal. The client works with seeded data when MongoDB is unavailable, and persists to MongoDB when `MONGO_URI` is configured.

## Run

1. Copy `.env.example` to `.env` and optionally configure MongoDB.
2. Run `npm install`, then `npm run install:client` is not needed; run `npm --prefix client install`.
3. Start with `npm run dev` and open the Vite URL (normally `http://localhost:5173`).

Demo officer sign-in accepts any non-empty Officer ID and password. The API also exposes `/api/issues`, `/api/orders`, and `/api/reports/summary`.
