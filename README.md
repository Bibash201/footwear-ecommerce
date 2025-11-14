Modern Footwear E-commerce (SQLite)

Overview:
- Frontend: React + Vite + Tailwind + Stripe Elements (client skeleton)
- Backend: Node + Express + SQLite, image uploads, JWT + Refresh tokens, Stripe create-payment-intent
- Database: SQLite (local file db.sqlite)
- Seed includes admin user: admin@example.com / adminpass

How to run locally:
1) Backend
   cd backend
   npm install
   node seed.js
   export STRIPE_SECRET="sk_test_..."
   npm start
   backend will run at http://localhost:4000

2) Frontend (dev)
   cd frontend
   npm install
   npm run dev
   open the Vite URL (usually http://localhost:5173)

To serve the built frontend from the backend:
   cd frontend
   npm run build
   copy the `dist` output into backend/public (or configure build to output there)
   then run backend; it will serve the static files.

Notes:
- Stripe integration is functional server-side; to accept real cards set STRIPE_SECRET and VITE_STRIPE_PUBLISHABLE_KEY.
- SQLite is used by design per your request (not recommended for heavy production but OK for small stores or prototypes).
"# footwear-ecommerce" 
