# 🏎️ PitLane — The Ultimate F1 Dashboard

A full-stack Formula 1 dashboard built with **React + FastAPI**, powered by the live [OpenF1 API](https://openf1.org). Features real-time race data, historical standings, a race simulation replay, and a dynamic checkered-flag live-wallpaper background.

---

## ✨ Features

| Page | Description |
|---|---|
| **🏠 Home** | App hub with animated checkered-flag background and dynamic live wallpaper |
| **🔴 Live** | Real-time race leaderboard, pit stops & race control messages |
| **📊 Standings** | Driver & Constructor championship standings with points-bar charts |
| **🏁 Predictor** | AI-powered race outcome predictions based on form & circuit data |
| **📖 Wiki** | Team profiles, driver headshots, car liveries & championship history |
| **📈 History** | All-time champions, win leaders, head-to-head records & season archives |
| **🔁 Replay** | Full 2024 Monaco GP race simulation with GPS track map, position order, pit stops & chequered flag |

---

## 🖼️ Background

The app features a **canvas-based live wallpaper** running at 60 fps:
- Waving checkered-flag pattern (per-column sine-wave fabric ripple)
- Pulsing red radial glow
- Horizontal speed lines
- F1 floor sparks with physics-based arcs and trail history

---

## 🛠️ Tech Stack

**Frontend**
- [React 19](https://react.dev) + [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vitejs.dev) — dev server & bundler
- [Tailwind CSS v4](https://tailwindcss.com)
- [React Router v6](https://reactrouter.com)
- [TanStack Query](https://tanstack.com/query) — data fetching & caching
- [Recharts](https://recharts.org) — championship trend charts
- [Framer Motion](https://www.framer.com/motion/) — animations

**Backend**
- [FastAPI](https://fastapi.tiangolo.com) — async Python API
- [httpx](https://www.python-httpx.org) — async HTTP client
- [OpenF1 API](https://openf1.org) — live & historical F1 data
- In-memory cache with 24 h TTL for GPS/simulation data

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Python 3.11+

### 1. Clone
```bash
git clone https://github.com/YOUR_USERNAME/F1_PitWall.git
cd F1_PitWall
```

### 2. Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open [https://Formula1-Pitlane-Racing.replit.app](https://Formula1-Pitlane-Racing.replit.app) in your browser.

> **Note:** The race simulation page fetches ~2 hours of GPS data from OpenF1 on first load (~90 s). It is cached for 24 hours after that.

---

## 🏁 Race Simulation (Replay)

The Replay page animates the full **2024 Monaco Grand Prix** (78 laps, Leclerc wins):

- **GPS track map** — all 6 featured drivers (LEC, PIA, SAI, NOR, RUS, VER) animated in real time
- **Race order panel** — live position updates for all 20 drivers with position-change deltas
- **Pit stop badges** — PIT indicator on the race order panel + "in pits" counter
- **Lap counter** — 1/78 → 78/78 synced to lap timestamps
- **Chequered flag** — fires at race end with winner banner

---

## 📁 Project Structure

```
F1_PitWall/
├── backend/
│   ├── main.py              # FastAPI app + CORS + lifespan
│   ├── cache.py             # In-memory TTL cache
│   ├── config.py            # OpenF1 base URL
│   └── routers/
│       ├── leaderboard.py   # Live leaderboard
│       ├── pitstops.py      # Pit stop events
│       ├── race_control.py  # Race control messages
│       ├── standings.py     # Championship standings
│       ├── predictor.py     # Race outcome predictor
│       ├── wiki.py          # Teams & driver wiki
│       ├── history.py       # Historical records
│       └── simulation.py    # Monaco 2024 full-race replay
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── layout/
    │   │       ├── AppShell.tsx         # Nav + layout wrapper
    │   │       ├── CircuitBackground.tsx # Canvas live-wallpaper
    │   │       ├── TopNav.tsx
    │   │       └── BottomTabBar.tsx
    │   └── pages/
    │       ├── HomePage.tsx
    │       ├── LivePage.tsx
    │       ├── StandingsPage.tsx
    │       ├── PredictorPage.tsx
    │       ├── WikiPage.tsx
    │       ├── HistoryPage.tsx
    │       └── SimulationPage.tsx
    └── package.json
```

---

## 🔌 API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/session/current` | Current/next session info |
| GET | `/api/leaderboard` | Live race leaderboard |
| GET | `/api/pitstops` | Recent pit stops |
| GET | `/api/race_control` | Race control messages |
| GET | `/api/standings/drivers` | Driver championship |
| GET | `/api/standings/constructors` | Constructor championship |
| GET | `/api/predictor` | Race outcome predictions |
| GET | `/api/wiki/teams` | Team profiles |
| GET | `/api/wiki/drivers` | Driver profiles |
| GET | `/api/history/champions` | All-time champions |
| GET | `/api/simulation/sessions` | Available replay sessions |
| GET | `/api/simulation/race/{session_key}` | Full race data for replay |

---

## 📄 License

MIT
