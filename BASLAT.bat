@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22 veya ustunu kurun: https://nodejs.org/ & pause & exit /b 1)
start "Nexus" cmd /k "node scripts\serve.mjs"
timeout /t 2 /nobreak >nul
start "" "http://localhost:4173"
