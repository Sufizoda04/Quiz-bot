@echo off
chcp 65001 >nul
title Arba'in Quiz - server
cd /d "%~dp0"
call npm start
echo.
echo Server to'xtadi. Oynani yopish uchun istalgan tugmani bosing...
pause >nul
