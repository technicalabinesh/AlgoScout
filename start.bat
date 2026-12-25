@echo off
title AlgoScout AutoML Launcher
echo Starting AlgoScout FastAPI Live Arena Backend on http://127.0.0.1:8000 ...
start "AlgoScout Backend" cmd /k "python -m uvicorn backend.main:app --reload --port 8000"
timeout /t 2 >nul
echo Starting AlgoScout Frontend on http://localhost:5173 ...
start "AlgoScout Frontend" cmd /k "npm --prefix frontend run dev"
timeout /t 2 >nul
start http://localhost:5173
