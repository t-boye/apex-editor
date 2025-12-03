@echo off
title Apex Editor - One-Click Installer
color 0A

echo.
echo  ========================================
echo     APEX EDITOR - ONE-CLICK INSTALLER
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
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install pnpm
        pause
        exit /b 1
    )
)

echo [1/4] Installing dependencies...
call pnpm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [2/4] Building web application...
call pnpm build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to build web application
    pause
    exit /b 1
)

echo.
echo [3/4] Building Windows installer...
call pnpm electron:build:win
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to build Windows installer
    pause
    exit /b 1
)

echo.
echo [4/4] Build complete!
echo.
echo  ========================================
echo     BUILD SUCCESSFUL!
echo  ========================================
echo.
echo  The installer is located at:
echo  dist\Apex-Editor-Setup-0.1.0.exe
echo.

:: Ask user if they want to run the installer
set /p INSTALL="Do you want to run the installer now? (Y/N): "
if /i "%INSTALL%"=="Y" (
    echo.
    echo Launching installer...
    start "" "dist\Apex-Editor-Setup-0.1.0.exe"
)

echo.
echo Thank you for using Apex Editor!
echo.
pause
