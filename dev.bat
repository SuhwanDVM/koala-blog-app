@echo off
echo ========================================
echo  코알라 블로그 - 로컬 개발 서버 시작
echo ========================================

:: FastAPI 백엔드 (포트 8000)
echo [1/2] FastAPI 백엔드 시작 중...
start "FastAPI Backend" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000"

:: 잠시 대기
timeout /t 3 /nobreak >nul

:: React 프론트엔드 (포트 5173, Vite)
echo [2/2] React 프론트엔드 시작 중...
start "React Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ✓ 백엔드: http://localhost:8000
echo ✓ 프론트엔드: http://localhost:5173
echo ✓ API 문서: http://localhost:8000/docs
echo.
echo 두 창이 열렸습니다. 브라우저에서 http://localhost:5173 를 여세요.
pause
