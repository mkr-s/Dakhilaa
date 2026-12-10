@echo off
cd /d "%~dp0"
echo Dakhilaa: clean images aur question lists apply ho rahe hain...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Get-ChildItem -Filter 'dk_part*.zip' | Sort-Object Name | ForEach-Object { Expand-Archive -LiteralPath $_.FullName -DestinationPath '.' -Force }"
if errorlevel 1 (
  echo.
  echo ERROR: kuch galat hua. Zip files delete nahi ki gayi. Claude ko batayein.
  pause
  exit /b 1
)
del /q "dk_part*.zip"
echo.
echo DONE! Saari clean images aur 4 JSON files replace ho gayi.
echo Ab GitHub Desktop kholo aur push karo.
pause
(goto) 2>nul & del "%~f0"
