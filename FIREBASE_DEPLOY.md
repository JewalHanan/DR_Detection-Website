### Prerequisites
1. Install Node.js 18+ (needed for Firebase CLI)
2. Install Firebase CLI: `npm install -g firebase-tools`
3. Install Google Cloud SDK: https://cloud.google.com/sdk/docs/install
4. Install Docker Desktop
5. Login:
   ```
   firebase login
   gcloud auth login
   ```

### Step 1: Create Firebase Project
1. Go to https://console.firebase.google.com
2. Click "Add project"
3. Name it (e.g., "dr-detection")
4. Disable Google Analytics (optional, not needed)
5. Note your Project ID (e.g., "dr-detection-12345")

### Step 2: Enable Required Google Cloud APIs
```bash
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com
gcloud services enable artifactregistry.googleapis.com
gcloud services enable containerregistry.googleapis.com
```

### Step 3: Deploy Backend to Cloud Run
```bash
# Build the Docker image
docker build -t gcr.io/YOUR_PROJECT_ID/dr-detection-api .

# Push to Google Container Registry
docker push gcr.io/YOUR_PROJECT_ID/dr-detection-api

# Deploy to Cloud Run
gcloud run deploy dr-detection-api \
  --image gcr.io/YOUR_PROJECT_ID/dr-detection-api \
  --region europe-west1 \
  --platform managed \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 1 \
  --timeout 60 \
  --set-env-vars "MODEL_PATH=./64x3-CNN.model,DATABASE_URL=sqlite:///./dr_detection.db"
```
After this, Cloud Run gives you a URL. Test it:
```
curl https://dr-detection-api-xxxxx-xx.a.run.app/api/health
```

### Step 4: Build and Deploy Frontend to Firebase Hosting
```bash
# Build React app
cd frontend && npm install && npm run build && cd ..

# Update .firebaserc with your project ID
# Update firebase.json region if needed

# Initialize Firebase (first time only)
firebase init hosting
# Select: Use an existing project → your project
# Public directory: frontend/dist
# Single-page app: Yes
# Don't overwrite index.html: No

# Deploy
firebase deploy --only hosting
```

### Step 5: Test Everything
1. Open https://YOUR_PROJECT_ID.web.app
2. Register a new account
3. Upload a retinal image
4. Check results appear with Grad-CAM heatmap

### Costs (Google Cloud Free Tier)
- Firebase Hosting: 10 GB storage, 360 MB/day transfer — FREE
- Cloud Run: 2 million requests/month, 360,000 GB-seconds — FREE
- Container Registry: 0.5 GB storage — FREE
- Your project will likely stay within free tier for demo/portfolio use
