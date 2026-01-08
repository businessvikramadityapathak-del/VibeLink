#!/bin/bash

echo "🚀 Deploying VibeLink Frontend to Vercel..."

# Build the frontend
echo "📦 Building frontend..."
npm run build

# Deploy to Vercel
echo "🌐 Deploying to Vercel..."
vercel --prod

echo "✅ Frontend deployed!"
echo ""
echo "Next steps:"
echo "1. Note your frontend URL from Vercel"
echo "2. Deploy backend to Railway/Render"
echo "3. Update VITE_API_URL environment variable in Vercel"
