@echo off
setlocal
pushd "%~dp0StudyPaw"
if errorlevel 1 exit /b 1
if not exist ".env" copy /-Y ".env.example" ".env" >nul
echo Sesuaikan DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, dan DB_PASSWORD.
echo Simpan lalu tutup Notepad. Setelah itu buka MULAI-WINDOWS.bat.
notepad.exe "%CD%\.env"
popd
endlocal
