#!/bin/bash
set -e

# ============================================
# DR Detection Website — Firebase Deployment
# ============================================
# Prerequisites:
#   1. Install Firebase CLI:    npm install -g firebase-tools
#   2. Install Google Cloud SDK: https://cloud.google.com/sdk/docs/install
#   3. Login to both:
#        firebase login
#        gcloud auth login
#   4. Create a Firebase project at https://console.firebase.google.com
#   5. Create a Google Cloud project (same project) at https://console.cloud.google.com
#   6. Enable Cloud Run API:
#        gcloud services enable run.googleapis.com
#   7. Enable Container Registry / Artifact Registry:
#        gcloud services enable artifactregistry.googleapis.com
#
# Usage:
#   chmod +x scripts/deploy-firebase.sh
#   ./scripts/deploy-firebase.sh YOUR_PROJECT_ID europe-west1
# ============================================

PROJECT_ID=${1:?"Usage: ./deploy-firebase.sh PROJECT_ID REGION"}
REGION=${2:-"europe-west1"}
SERVICE_NAME="dr-detection-api"
IMAGE_NAME="gcr.io/$PROJECT_ID/$SERVICE_NAME"

echo ""
echo "=========================================="
echo "  Deploying DR Detection Website"
echo "  Project: $PROJECT_ID"
echo "  Region:  $REGION"
echo "=========================================="
echo ""

# --- Step 1: Set the project ---
echo "[1/6] Setting Google Cloud project..."
gcloud config set project $PROJECT_ID

# --- Step 2: Build and push Docker image ---
echo "[2/6] Building Docker image..."
docker build -t $IMAGE_NAME .

echo "      Pushing to Google Container Registry..."
docker push $IMAGE_NAME

# --- Step 3: Deploy to Cloud Run ---
echo "[3/6] Deploying backend to Cloud Run..."
gcloud run deploy $SERVICE_NAME \
  --image $IMAGE_NAME \
  --region $REGION \
  --platform managed \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 1 \
  --timeout 60 \
  --set-env-vars "MODEL_PATH=./64x3-CNN.model,DATABASE_URL=sqlite:///./dr_detection.db,ALLOWED_ORIGINS=https://$PROJECT_ID.web.app" \
  --min-instances 0 \
  --max-instances 3

echo "      Backend deployed!"

# --- Step 4: Build frontend ---
echo "[4/6] Building frontend..."
cd frontend
npm install
npm run build
cd ..

# --- Step 5: Update firebase.json with correct region ---
echo "[5/6] Configuring Firebase..."
# Update .firebaserc with project ID
cat > .firebaserc << EOF
{
  "projects": {
    "default": "$PROJECT_ID"
  }
}
EOF

# --- Step 6: Deploy to Firebase Hosting ---
echo "[6/6] Deploying frontend to Firebase Hosting..."
firebase deploy --only hosting --project $PROJECT_ID

echo ""
echo "=========================================="
echo "  DEPLOYMENT COMPLETE!"
echo ""
echo "  Frontend: https://$PROJECT_ID.web.app"
echo "  Backend:  https://$SERVICE_NAME-xxxxx-xx.a.run.app"
echo "  API calls from frontend are auto-proxied"
echo "  via Firebase Hosting rewrites."
echo "=========================================="
echo ""
