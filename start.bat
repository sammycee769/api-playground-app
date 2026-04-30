@echo off
echo Starting API Playground...
echo.

start "API Playground Backend" cmd /k "cd backend && npm install && npm start"
timeout /t 3 /nobreak >nul
start "API Playground Frontend" cmd /k "cd frontend && npm install && npm start"

echo.
echo Backend:  http://localhost:4000
echo Frontend: http://localhost:3000
echo.
pause
