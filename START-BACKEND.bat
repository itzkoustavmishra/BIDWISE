@echo off
echo ========================================
echo Starting BIDWISE Backend Server
echo ========================================
echo.
echo Backend will run at: http://localhost:8000
echo API docs available at: http://localhost:8000/docs
echo.
echo Press Ctrl+C to stop the server
echo.

cd /d "%~dp0backend"

if exist "venv\Scripts\python.exe" (
    "venv\Scripts\python.exe" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
    goto :eof
)

if exist "%LOCALAPPDATA%\Python\bin\python.exe" (
    "%LOCALAPPDATA%\Python\bin\python.exe" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
    goto :eof
)

where py >nul 2>&1
if %errorlevel%==0 (
    py -3.15 -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
    goto :eof
)

python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
