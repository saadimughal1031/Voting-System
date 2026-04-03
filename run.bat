@echo off
echo ========================================
echo   Online Voting System - Launcher
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo.
    echo Please install Node.js LTS from: https://nodejs.org/
    echo After installation, restart this script.
    pause
    exit /b 1
)

echo [OK] Node.js found
node --version
echo.

REM Navigate to backend directory
cd backend
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Backend directory not found!
    pause
    exit /b 1
)

REM Check if node_modules exists, if not install dependencies
if not exist "node_modules" (
    echo [INFO] Installing dependencies...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install dependencies!
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed
) else (
    echo [OK] Dependencies already installed
)
echo.

REM Check if .env exists, if not create from .env.example
if not exist ".env" (
    echo [INFO] Creating .env file...
    if exist ".env.example" (
        copy .env.example .env >nul
        echo [OK] .env file created from .env.example
    ) else (
        echo [INFO] Creating default .env file...
        (
            echo PORT=3000
            echo ADMIN_USERNAME=admin
            echo ADMIN_PASSWORD=admin123
        ) > .env
        echo [OK] Default .env file created
    )
) else (
    echo [OK] .env file exists
)
echo.

REM Ensure data directory exists
if not exist "data" (
    mkdir data
    echo [OK] Created data directory
)

REM Start the server
echo [INFO] Starting server...
echo [INFO] Server will be available at http://localhost:3000
echo [INFO] Press Ctrl+C to stop the server
echo.
echo ========================================
echo.

start "" "http://localhost:3000/index.html"

node server.js

pause
