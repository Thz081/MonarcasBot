@echo off
TITLE Monarcas RPG - Auto Revival
SET "CYAN=[96m"
SET "GREEN=[92m"
SET "RED=[91m"
SET "RESET=[0m"

:inicio
cls
echo %GREEN%=============================================%RESET%
echo %GREEN%  👑 MONARCAS RPG - SISTEMA DE REVIVÊNCIA%RESET%
echo %GREEN%=============================================%RESET%
echo.
echo %CYAN%[INFO]%RESET% O Bot sera reiniciado automaticamente se cair ou mudar o codigo.
echo.

:: Verifica se o nodemon esta instalado
where nodemon >nul 2>&1
if %errorlevel% == 0 (
    echo %CYAN%[CMD]%RESET% Executando via NODEMON...
    npm run dev
) else (
    echo %RED%[AVISO]%RESET% Nodemon nao encontrado. Rodando via NODE padrão...
    npm start
)

echo.
echo %RED%[ALERTA]%RESET% O script parou! Reiniciando em 5 segundos...
timeout /t 5
goto inicio
