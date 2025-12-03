@echo off
title Apex Editor - Development Mode
color 0B

echo.
echo  ========================================
echo     APEX EDITOR - DEVELOPMENT MODE
echo  ========================================
echo.

:: Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js 18+ from https://nodejs.org
    echo.
    pause
    exit /b 1
)

:: Check if pnpm is installed
where pnpm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [INFO] pnpm not found. Installing pnpm...
    npm install -g pnpm
)

:: Check if node_modules exists
if not exist "node_modules" (
    echo [INFO] Installing dependencies...
    call pnpm install
)

echo.
echo Starting Apex Editor in development mode...
echo.
echo Web version will be available at: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server.
echo.

call pnpm dev
