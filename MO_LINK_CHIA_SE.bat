@echo off
chcp 65001 >nul
title Triet Hoc Master - Khoi chay & Tao Link Chia Se
echo ========================================================
echo   TRIET HOC MASTER - KHOI CHAY MAY CHU & LINK CONG KHAI
echo ========================================================
echo.
echo [1/2] Dang khoi chay may chu web tai http://localhost:4000 ...
start "Triet Hoc Master Server" /D "%~dp0server" cmd /k "node dist\index.js"
timeout /t 3 /nobreak >nul
echo.
echo [2/2] Dang tao duong link HTTPS cong khai qua Cloudflare Tunnel...
echo Hay copy dong link https://....trycloudflare.com hien ra ben duoi de gui cho ban be!
echo (Giu cua so nay mo trong suot thoi gian chia se)
echo.
"%~dp0tools\cloudflared.exe" tunnel --url http://127.0.0.1:4000 --no-autoupdate
pause
