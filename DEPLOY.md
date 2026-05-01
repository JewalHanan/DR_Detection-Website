### Deploying the Backend (Render)
1. Push your code to a GitHub repository
2. Go to https://render.com → sign up with GitHub
3. Click "New" → "Web Service"
4. Connect your GitHub repo
5. Settings:
   - Name: dr-detection-api
   - Runtime: Python 3
   - Build command: pip install -r ml/requirements.txt && pip install -r backend/requirements.txt
   - Start command: uvicorn backend.main:app --host 0.0.0.0 --port $PORT
6. Add environment variables:
   - SECRET_KEY: (click "Generate")
   - MODEL_PATH: ./64x3-CNN.model
   - ALLOWED_ORIGINS: https://your-vercel-app.vercel.app (update after deploying frontend)
7. Click "Create Web Service" and wait for deployment
8. Copy your Render URL (e.g., https://dr-detection-api.onrender.com)

### Deploying the Frontend (Vercel)
1. Go to https://vercel.com → sign up with GitHub
2. Click "Import Project" → select your GitHub repo
3. Settings:
   - Framework Preset: Vite
   - Root Directory: frontend
   - Build Command: npm run build
   - Output Directory: dist
4. Add environment variable:
   - VITE_API_URL: https://dr-detection-api.onrender.com (your Render URL from step 8 above)
5. Click "Deploy"
6. After deployment, copy your Vercel URL
7. Go back to Render → update ALLOWED_ORIGINS with your Vercel URL

### After Both Are Deployed
- Test: visit your Vercel URL → register → upload an image
- Note: Render free tier spins down after 15 min of inactivity.
  The first request after idle may take 30-60 seconds to respond (cold start).
  This is normal. Upgrade to Render paid ($7/mo) to avoid this.
