@echo off
echo ========================================
echo Starting BIDWISE Frontend Server
echo ========================================
echo.
echo Frontend will run at: http://localhost:5173
echo.
echo Press Ctrl+C to stop the server
echo.

cd /d "%~dp0frontend"
call npm run dev
