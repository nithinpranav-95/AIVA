@echo off
title AIVA Personal Assistant
echo Starting AIVA local server...
start /min "AIVA Server" cmd /c "npx vite dev --port 3000"
echo Waiting for server to initialize...
timeout /t 3 /nobreak >nul
echo Opening AIVA in your browser...
start http://localhost:3000
echo.
echo AIVA is running at http://localhost:3000
echo Minimize this window to keep AIVA running.
