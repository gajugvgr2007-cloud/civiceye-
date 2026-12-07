@echo off
setlocal

set "ROOT=%~dp0"
for %%I in ("%ROOT%..") do set "PARENT=%%~fI"
set "VENV_PY=%PARENT%\.venv\Scripts\python.exe"
if not exist "%VENV_PY%" set "VENV_PY=%ROOT%.venv\Scripts\python.exe"

if not exist "%VENV_PY%" (
    echo [ERROR] Python virtual environment not found at "%VENV_PY%".
    pause
    exit /b 1
)

echo Starting CivicEye Backend (FastAPI + YOLOv8n) on http://0.0.0.0:8000 ...
start "CivicEye Backend (FastAPI)" /D "%ROOT%backend" cmd /k "%VENV_PY%" -m uvicorn app.main:app --host 0.0.0.0 --port 8000

echo Starting CivicEye Frontend (Vite PWA) on http://0.0.0.0:5173 ...
start "CivicEye Frontend (Vite)" /D "%ROOT%frontend" cmd /k npm run dev -- --host 0.0.0.0 --port 5173

echo.
echo CivicEye servers are launching in separate windows:
echo   Citizen Portal : http://localhost:5173/
echo   Admin Dashboard: http://localhost:5173/admin
echo   Backend Docs   : http://127.0.0.1:8000/docs
