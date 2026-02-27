# moviCast

Personal remote desktop application. Control your PC from anywhere via a web browser.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Go Backend API                        │
│  POST /api/login     → JWT auth token                   │
│  POST /api/session   → create session, generate key     │
│  POST /api/join      → validate key, return LK token    │
│  GET  /api/session   → get active session info          │
│  DELETE /api/session  → end session                     │
└─────────────────┬───────────────────────┬───────────────┘
                  │                       │
          ┌───────┴───────┐       ┌───────┴───────┐
          │ Electron Host │       │  Web Client   │
          │               │       │               │
          │ - screen cap  │       │ - LK video    │
          │ - nut.js input│       │   subscribe   │
          │ - LK publish  │       │ - mouse/kb    │
          │ - data channel│       │   capture     │
          │   listener    │       │ - data channel│
          │ - clipboard   │       │   send        │
          │   sync        │       │ - clipboard   │
          └───────────────┘       └───────────────┘
```

**Electron host** captures your desktop screens and publishes them via LiveKit. **Web client** connects from any browser, subscribes to the video streams, and sends mouse/keyboard input back through a data channel. **Go backend** handles authentication and session management.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Go, Gin, JWT, LiveKit Server SDK |
| Frontend | React, Vite, livekit-client |
| Desktop | Electron, nut.js |
| Streaming | LiveKit (WebRTC) |

## Prerequisites

- [Go 1.22+](https://go.dev/dl/)
- [Node.js 20+](https://nodejs.org/)
- A running [LiveKit server](https://docs.livekit.io/home/self-hosting/local/)

## Setup

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your credentials and LiveKit server info
```

Generate a password hash:

```bash
# Using htpasswd or a Go snippet:
go run -e 'import "golang.org/x/crypto/bcrypt"; h,_:=bcrypt.GenerateFromPassword([]byte("yourpassword"),10); println(string(h))'
```

Or use this one-liner:

```bash
echo 'package main; import ("fmt";"golang.org/x/crypto/bcrypt"); func main() { h,_:=bcrypt.GenerateFromPassword([]byte("yourpassword"),10); fmt.Println(string(h)) }' > /tmp/hash.go && go run /tmp/hash.go
```

Start the backend:

```bash
go run .
```

### 2. React App (Web Client)

```bash
cd app
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

### 3. Electron Host (Desktop App)

```bash
cd electron
npm install
npm run dev
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Backend port (default: 8080) |
| `CORS_ORIGIN` | Allowed origin (default: http://localhost:5173) |
| `MOVICAST_USERNAME` | Login username |
| `MOVICAST_PASSWORD_HASH` | bcrypt hash of password |
| `JWT_SECRET` | Secret for signing JWT tokens |
| `LIVEKIT_URL` | LiveKit server WebSocket URL |
| `LIVEKIT_API_KEY` | LiveKit API key |
| `LIVEKIT_API_SECRET` | LiveKit API secret |

## Usage

1. Start the Go backend on your server
2. Open the Electron app on your PC → Login → **Host** → Create session → Start sharing
3. Open `http://your-server:5173` in a browser → Login → **Client** → Enter session key → Connect
4. Control your PC remotely with mouse, keyboard, and clipboard sync

## Project Structure

```
moviCast/
├── backend/           # Go REST API
│   ├── config/        # Environment configuration
│   ├── handler/       # HTTP endpoint handlers
│   ├── middleware/     # Auth, CORS, rate limiting, logging
│   ├── model/         # Request/response structs
│   ├── service/       # Business logic (auth, session, livekit)
│   └── main.go        # Entry point, DI wiring
├── app/               # React app (browser + Electron)
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── context/     # Auth + LiveKit providers
│   │   ├── hooks/       # useLiveKit, useInputCapture, etc.
│   │   ├── lib/         # API client, clipboard, constants
│   │   └── theme/       # Design system tokens
│   └── vite.config.js
├── electron/          # Electron shell
│   ├── native/        # Screen capture, input sim, clipboard
│   ├── main.js        # Main process
│   ├── preload.js     # Context bridge
│   └── channels.js    # IPC channel constants
└── docker-compose.yml
```

## Build

```bash
# Backend binary
cd backend && go build -o movicast .

# React app static files
cd app && npm run build

# Electron installer
cd electron && npm run build
```

## License

MIT
