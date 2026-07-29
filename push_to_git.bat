@echo off
echo ========================================================
echo  📤 Pushing Project to GitHub Repository
echo ========================================================
cd /d "%~dp0"

git init
git add .
git commit -m "Add Industry-Oriented Cloud-Based Web Application Deployment and Scaling"
git branch -M main
git remote remove origin >nul 2>&1
git remote add origin https://github.com/ravisankar752006-max/industry-deployment.git
git push -u origin main

echo.
echo ========================================================
echo  ✅ Successfully Pushed to GitHub!
echo ========================================================
pause
