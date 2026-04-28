#!/usr/bin/env bash
set -e

echo "=== PitLane deploy script ==="

# ── 1. Build the React frontend ──────────────────────────────────────────────
echo "[1/3] Installing frontend dependencies..."
cd frontend
npm install --silent
echo "[2/3] Building React app..."
npm run build
cd ..

# ── 2. Install Python backend dependencies ───────────────────────────────────
echo "[3/3] Installing backend dependencies..."
cd backend
pip install -r requirements.txt -q

# ── 3. Start the FastAPI server (serves both API + built frontend) ────────────
echo "Starting server on port 8080..."
exec uvicorn main:app --host 0.0.0.0 --port 8080
