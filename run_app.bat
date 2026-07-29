@echo off
echo ========================================================
echo  🚀 Launching Industry Cloud Web Application...
echo ========================================================
cd /d "%~dp0"

echo  🌐 Opening Dashboard in Web Browser (http://localhost:3000)...
start http://localhost:3000

node server.js
pause
