@echo off
setlocal
cd /d "%~dp0"

rem Prefer the existing working virtual environment.
set "VENV_PY=.venv\Scripts\python.exe"
if exist "%VENV_PY%" (
  "%VENV_PY%" --version >nul 2>&1
  if errorlevel 1 (
    echo Existing virtual environment is damaged; rebuilding it...
    rmdir /s /q ".venv"
  )
)

if not exist "%VENV_PY%" (
  set "BASE_PY="
  where py >nul 2>&1 && set "BASE_PY=py -3"
  if not defined BASE_PY (
    python --version >nul 2>&1 && set "BASE_PY=python"
  )
  if not defined BASE_PY (
    if exist "C:\Python38\python.exe" set "BASE_PY=C:\Python38\python.exe"
  )
  if not defined BASE_PY (
    echo Python was not found. Install Python 3.8+ and run this file again.
    exit /b 1
  )
  echo Creating virtual environment...
  %BASE_PY% -m venv ".venv"
  if errorlevel 1 (
    echo Failed to create the virtual environment.
    exit /b 1
  )
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Created .env from .env.example. Please edit .env and set OPENAI_API_KEY.
)

"%VENV_PY%" -m pip install --disable-pip-version-check -q -r requirements.txt
if errorlevel 1 (
  echo Failed to install dependencies from requirements.txt.
  exit /b 1
)

echo.
echo Starting Ghana Law Bot on http://127.0.0.1:5000
"%VENV_PY%" app.py
