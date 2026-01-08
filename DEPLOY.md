# VibeLink - Quick Deployment Guide

## 🚀 Deploy Frontend (Vercel)

1. **Install Vercel CLI** (if not installed):
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel**:
   ```bash
   vercel login
   ```

3. **Deploy Frontend**:
   ```bash
   cd c:\Users\golde\Downloads\vibelink
   vercel
   ```
   - Follow prompts
   - Select "Yes" to setup and deploy
   - Note the deployment URL

## 🚀 Deploy Backend (Railway)

1. **Install Railway CLI** (if not installed):
   ```bash
   npm i -g @railway/cli
   ```

2. **Login to Railway**:
   ```bash
   railway login
   ```

3. **Deploy Backend**:
   ```bash
   cd c:\Users\golde\Downloads\vibelink\server
   railway init
   ```

4. **Add Database & Redis**:
   ```bash
   railway add --plugin postgresql
   railway add --plugin redis
   ```

5. **Set Environment Variables**:
   ```bash
   railway variables set NODE_ENV=production
   railway variables set JWT_SECRET=your-secret-key-here
   railway variables set CORS_ORIGIN=https://your-frontend-url.vercel.app
   ```

6. **Deploy**:
   ```bash
   railway up
   ```

7. **Run Database Migrations**:
   ```bash
   railway run psql $DATABASE_URL -f database/schema.sql
   railway run psql $DATABASE_URL -f database/seeds/002_question_packs.sql
   ```

## 🔗 Connect Frontend to Backend

After backend is deployed, update frontend API URL:

1. Create `.env.production` in frontend root:
   ```
   VITE_API_URL=https://your-backend-url.railway.app
   ```

2. Update `services/apiService.ts`:
   ```typescript
   const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
   ```

3. Redeploy frontend:
   ```bash
   vercel --prod
   ```

## ✅ Verify Deployment

- Frontend: Visit your Vercel URL
- Backend: Visit `https://your-backend-url.railway.app/health`
- API Docs: Visit `https://your-backend-url.railway.app/api-docs`

**Your VibeLink is now live! 🎉**
