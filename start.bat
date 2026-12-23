@echo off
echo ===================================================
echo       SMART EXAM - STARTUP SCRIPT
echo ===================================================

echo [1/2] Starting Backend (Spring Boot)...
cd SmartExam-backend-new
start "SmartExam Backend" cmd /k "mvnw.cmd spring-boot:run"
cd ..

echo [2/2] Starting Frontend (React/Vite)...
cd SmartExam-frontend
IF NOT EXIST "node_modules\" (
    echo node_modules not found! Installing dependencies...
    call npm install
)
start "SmartExam Frontend" cmd /k "npm run dev"
cd ..

echo.
echo Both Frontend and Backend are starting in separate windows.
echo Please wait a moment for them to initialize!
echo ===================================================
echo You can close this window now. The services are running in new command prompts.
pause
