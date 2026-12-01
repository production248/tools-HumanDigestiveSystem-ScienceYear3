@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto visualstudio
node scripts/preview-server.mjs
exit /b %errorlevel%
:visualstudio
set "EDCLOUD_PREVIEW_NODE=C:\Program Files\Microsoft Visual Studio\18\Community\MSBuild\Microsoft\VisualStudio\NodeJs\node.exe"
if not exist "%EDCLOUD_PREVIEW_NODE%" goto missing
"%EDCLOUD_PREVIEW_NODE%" scripts/preview-server.mjs
exit /b %errorlevel%
:missing
echo Node.js is required for the local HTTP preview. Install Node.js, then run this file again.
pause
exit /b 1
