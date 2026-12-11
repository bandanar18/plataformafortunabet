@echo off
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0scripts\servidor.ps1" iniciar
exit /b %errorlevel%
