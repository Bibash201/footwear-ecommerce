Deployment instructions (automated & manual)
============================================
Because I don't have your cloud credentials or access to your accounts, I cannot perform live deployment.
I've added the following automation so you can deploy easily from GitHub:

1) GitHub Actions (./.github/workflows/ci-deploy.yml)
   - Builds the frontend, copies the built files into backend/public, runs backend tests.
   - You should edit the "Prepare deployment" step to add provider-specific deployment commands using secrets.

2) Render (render.yaml)
   - Create a new service on Render and connect your GitHub repo. Add required environment variables:
     STRIPE_SECRET, JWT_SECRET, REFRESH_SECRET, CLOUDINARY_URL (optional)
   - The service will run 'cd backend && npm start' as configured.

3) Vercel (frontend)
   - Add your repo to Vercel and set build command 'npm run build' (frontend). Set environment variable VITE_STRIPE_PUBLISHABLE_KEY if using Stripe.
   - Alternatively, let GitHub Actions build the frontend and copy dist into backend/public, and deploy backend only (serves static files).

4) Cloudinary (optional)
   - Create a Cloudinary account, get CLOUDINARY_URL (like cloudinary://API_KEY:API_SECRET@CLOUD_NAME)
   - Set CLOUDINARY_URL in Render or your environment; server will upload product images to Cloudinary if provided.

5) Local deploy (quick)
   - Build frontend locally: cd frontend && npm install && npm run build
   - Copy 'dist' into backend/public: rm -rf backend/public/* && cp -r frontend/dist/* backend/public/
   - Start backend: cd backend && npm install && node seed.js && npm start
   - Open http://localhost:4000

If you'd like, provide me with the GitHub repo URL and tell me which provider you prefer and I can give exact deploy steps for that provider (including the exact GitHub Actions deploy steps). I cannot run the deployment myself without your cloud credentials.
