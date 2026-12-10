@echo off
cd /d "%~dp0"
echo Page number hata rahe hain...
powershell -NoProfile -Command "Expand-Archive -Path 'dk_pg.zip' -DestinationPath 'adv_bank' -Force"
if errorlevel 1 (
  echo GADBAD HUI - screenshot bhejo
  pause
  exit /b 1
)
del dk_pg.zip
echo Ho gaya! 619 images update ho gayi.
pause
del "%~f0"
