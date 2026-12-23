@echo off
rem Owner shortcut for Windows previews and hosts without Jekyll.
rem Rebuild the local catalog from only the files in this folder.
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $names=@(Get-ChildItem -File | Where-Object { $_.Extension -in '.cur','.png','.svg' } | Sort-Object Name | ForEach-Object { $_.Name }); Set-Content -Encoding UTF8 -LiteralPath 'local.js' -Value ('const localCursors = ' + (ConvertTo-Json -InputObject $names -Compress) + ';')"
if errorlevel 1 pause
