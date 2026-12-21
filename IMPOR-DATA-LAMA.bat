@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0"
if errorlevel 1 goto errorFolder
if not exist "mesin\php.exe" goto incomplete
if not exist "StudyPaw\vendor\autoload.php" goto incomplete
if not exist "StudyPaw\mulai.php" goto incomplete
set "PHPRC="
set "PHP_INI_SCAN_DIR="
set "PHP_CLI_SERVER_WORKERS="
set "PATH=%CD%\mesin;%PATH%"
echo StudyPaw MySQL - memakai PHP 8.4.29 x64 bawaan paket.
"%CD%\mesin\php.exe" -n "%CD%\StudyPaw\mulai.php" --portable --import
if errorlevel 1 goto failed
echo Buka MULAI-WINDOWS.bat untuk mulai belajar.
pause
popd
exit /b 0

:incomplete
echo Folder belum lengkap. Ekstrak SELURUH isi ZIP ke folder baru.
goto failed

:errorFolder
echo Gagal membuka folder. Pindahkan hasil ekstrak ke folder yang dapat ditulis.
pause
exit /b 1

:failed
echo.
echo Lihat pesan di atas dan BACA-DULU.txt. Log tersedia di StudyPaw\storage\logs.
popd
pause
exit /b 1
