@echo off
echo ===========================================
echo       VIBELINK AUTO-DEPLOY SCRIPT
echo ===========================================
echo.
echo Phase 1: Configuring Repository...
echo.

REM Log in to GitHub if needed (checks status first)
call gh auth status >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Please login to GitHub CLI...
    gh auth login
)

echo Phase 2: Updating codebase...

REM Initialize git if not present
if not exist .git (
    git init
    git branch -M main
    git remote add origin https://github.com/businessvikramadityapathak-del/VibeLink.git
)

REM Force set remote URL to be sure
git remote set-url origin https://github.com/businessvikramadityapathak-del/VibeLink.git

echo.
echo Phase 3: Pushing Critical Fixes...
echo [Files Included: App.tsx, tsconfig.json, .vercelignore]
echo.

git add .
git commit -m "FIX: Vercel build (Imports, TSConfig, Ignore)"
git push -u origin main --force

echo.
echo ===========================================
echo       DEPLOYMENT SENT TO GITHUB
echo ===========================================
echo Check Vercel Dashboard in 30 seconds for the green light! 🟢
pause
