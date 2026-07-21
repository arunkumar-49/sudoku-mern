# 🎯 Sudoku Game — MERN Stack

A full-featured, production-ready Sudoku game built with the MERN stack (MongoDB, Express, React, Node.js).

![License](https://img.shields.io/badge/license-MIT-blue)
![Node](https://img.shields.io/badge/node-%3E%3D18-green)
![React](https://img.shields.io/badge/react-18-61dafb)

## ✨ Features

- 🎮 **4 Difficulty Levels** — Easy, Medium, Hard, Expert
- 🔐 **Authentication** — Email/password + Google Sign-In
- 📧 **Email Verification** — 6-digit OTP via Gmail SMTP
- 👤 **Guest Play** — Play without signing up
- 📅 **Daily Challenge** — One shared puzzle per day
- 🏆 **Global Leaderboard** — Filter by difficulty & period
- 💡 **Hint System** — Up to 3 hints (reduces score)
- 👀 **Solution Reveal** — Shows answer but gives 0 score
- ✏️ **Notes Mode** — Pencil marks per cell
- ↩️ **Undo System** — Undo your moves
- ⏱️ **Live Timer** — Time affects your final score
- 🔄 **Auto-save** — Progress saved every 30 seconds
- 📱 **Responsive** — Works on mobile and desktop
- 🔥 **Daily Streak** — Track your consecutive daily plays

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + React Router v6 |
| Styling | Vanilla CSS (dark mode, glassmorphism) |
| Backend | Node.js + Express.js |
| Database | MongoDB Atlas + Mongoose |
| Auth | JWT + bcryptjs + Google OAuth (Passport.js) |
| Email | Nodemailer + Gmail SMTP |
| Scheduling | node-cron (daily puzzle generation) |

## 🚀 Getting Started

### Prerequisites
- Node.js >= 18
- MongoDB Atlas account (free)
- Gmail account with App Password enabled
- Google Cloud Console project (for OAuth)

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/sudoku-mern.git
cd sudoku-mern
```

### 2. Setup Environment Variables

**Server** — Copy and fill in `server/.env.example`:
```bash
cp server/.env.example server/.env
```

**Client** — Copy and fill in `client/.env.example`:
```bash
cp client/.env.example client/.env
```

### 3. Install Dependencies

```bash
npm run install-all
```

### 4. Run Development Server

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- API Health: http://localhost:5000/api/health

## 📁 Project Structure

```
sudoku-mern/
├── client/          # React + Vite frontend
│   └── src/
│       ├── api/     # Axios API client
│       ├── components/
│       ├── context/ # Auth context
│       └── pages/   # All page components
└── server/          # Express backend
    ├── config/      # DB, Passport, Mailer
    ├── controllers/ # Route handlers
    ├── middleware/  # Auth, error handler
    ├── models/      # Mongoose schemas
    ├── routes/      # API routes
    └── utils/       # Sudoku engine, scheduler
```

## 📊 Score Formula

```
Final Score = Max(0, BaseScore - (time × 0.5) - (hints × 50))

Base Scores:
  Easy:   1000 pts  (1× multiplier)
  Medium: 1500 pts  (1.5×)
  Hard:   2000 pts  (2×)
  Expert: 3000 pts  (3×)

Penalty Rules:
  ✅ Normal solve   → Full score formula
  💡 Hints used     → -50 pts per hint
  👀 Solution shown → 0 pts (game ends)
  ⏰ Time expired   → 0 pts
  👤 Guest play     → No score saved
```

## 🌐 Deployment

| Service | Platform | URL |
|---|---|---|
| Frontend | Vercel | https://your-app.vercel.app |
| Backend | Render | https://your-api.onrender.com |
| Database | MongoDB Atlas | Cloud M0 (Free) |

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full deployment guide.

## 🐙 Git Branches

- `main` — Production-ready code
- `develop` — Active development
- `feature/*` — Individual features

## 📄 License

MIT © 2026 — Made with ♟️
