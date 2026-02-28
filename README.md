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

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Backend port | `8080` |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:5173` |
| `MOVICAST_USERNAME` | Login username | *(required)* |
| `MOVICAST_PASSWORD_HASH` | bcrypt hash of your password | *(required)* |
| `JWT_SECRET` | Random secret string for signing JWT tokens | *(required)* |
| `LIVEKIT_URL` | LiveKit server WebSocket URL (e.g. `wss://lk.example.com`) | *(required)* |
| `LIVEKIT_API_KEY` | LiveKit API key | *(required)* |
| `LIVEKIT_API_SECRET` | LiveKit API secret | *(required)* |
| `STATIC_DIR` | Path to built React app (optional) | `../app/dist` |

## Usage

1. Start the Go backend on your server
2. Open the Electron app on your PC → Login → **Host** → Create session → Start sharing
3. Open your server URL in a browser → Login → **Client** → Enter session key → Connect
4. Control your PC remotely with mouse, keyboard, and clipboard sync

## Deployment

This section explains how to deploy moviCast on a Linux server so you can access it from anywhere.

### What you need

- A Linux server (Ubuntu/Debian recommended) with a public IP
- A domain name pointing to your server (e.g. `cast.example.com`)
- A running [LiveKit server](https://docs.livekit.io/home/self-hosting/local/) (can be on the same server)
- [Go 1.22+](https://go.dev/dl/) installed on the server
- [Node.js 20+](https://nodejs.org/) installed on the server
- A reverse proxy like [Caddy](https://caddyserver.com/) or Nginx for HTTPS

### Step 1: Clone and build

```bash
# Clone the repository
git clone https://github.com/akinalpfdn/moviCast.git
cd moviCast

# Build the React app (creates app/dist/)
cd app
npm install
npm run build
cd ..

# Build the Go backend binary
cd backend
go build -o movicast .
cd ..
```

After this step you should have:
- `app/dist/` — the built React app (HTML, JS, CSS)
- `backend/movicast` — the compiled backend binary

### Step 2: Configure environment

```bash
cd backend
cp .env.example .env
```

Edit the `.env` file with your actual values:

```env
PORT=8080
CORS_ORIGIN=https://cast.example.com
MOVICAST_USERNAME=admin
MOVICAST_PASSWORD_HASH=$2a$10$...
JWT_SECRET=some-long-random-string
LIVEKIT_URL=wss://lk.example.com
LIVEKIT_API_KEY=your-livekit-api-key
LIVEKIT_API_SECRET=your-livekit-api-secret
```

**Generate your password hash:**

```bash
echo 'package main
import (
    "fmt"
    "golang.org/x/crypto/bcrypt"
)
func main() {
    hash, _ := bcrypt.GenerateFromPassword([]byte("YOUR_PASSWORD_HERE"), 10)
    fmt.Println(string(hash))
}' > /tmp/hash.go && go run /tmp/hash.go
```

Replace `YOUR_PASSWORD_HERE` with your desired password. Copy the output into `MOVICAST_PASSWORD_HASH`.

**Generate a JWT secret:**

```bash
openssl rand -hex 32
```

Copy the output into `JWT_SECRET`.

### Step 3: Configure reverse proxy

The Go backend serves both the API and the React app from a single port (default 8080). You just need to point your reverse proxy at it.

**Caddy** (recommended — automatic HTTPS):

Add this to your Caddyfile:

```
cast.example.com {
    reverse_proxy localhost:8080
}
```

Then reload Caddy:

```bash
sudo systemctl reload caddy
```

**Nginx** alternative:

```nginx
server {
    listen 443 ssl;
    server_name cast.example.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Step 4: Set up DNS

Add an **A record** in your DNS provider pointing your subdomain to your server's public IP:

| Type | Name | Content |
|------|------|---------|
| A | cast | YOUR_SERVER_IP |

If you use Cloudflare, you can enable the proxy (orange cloud) for DDoS protection.

### Step 5: Start the backend

```bash
cd backend
./movicast
```

The backend will:
- Start the API on port 8080
- Automatically detect and serve the React build from `../app/dist/`
- Log `serving static files` on startup if the build is found

### Step 6: Keep it running (systemd)

Create a systemd service so the backend starts automatically and survives reboots:

```bash
sudo nano /etc/systemd/system/movicast.service
```

```ini
[Unit]
Description=moviCast Backend
After=network.target

[Service]
Type=simple
User=YOUR_USERNAME
WorkingDirectory=/path/to/moviCast/backend
ExecStart=/path/to/moviCast/backend/movicast
EnvironmentFile=/path/to/moviCast/backend/.env
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Replace the paths and username, then enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable movicast
sudo systemctl start movicast
sudo systemctl status movicast
```

### Step 7: Verify

1. Open `https://cast.example.com` in your browser
2. You should see the moviCast login page
3. Log in with your username and password
4. On your desktop PC, open the Electron app and create a host session
5. Back in the browser, enter the session key and connect

### Troubleshooting

| Problem | Solution |
|---------|----------|
| Blank page at your domain | Check that `app/dist/` exists and the backend logs show `serving static files` |
| API returns 404 | Make sure the backend is running and the reverse proxy points to the correct port |
| Login fails | Verify `MOVICAST_USERNAME` and `MOVICAST_PASSWORD_HASH` in `.env` are correct |
| LiveKit connection fails | Check `LIVEKIT_URL` uses `wss://` (not `ws://`) in production and the LiveKit server is reachable |
| CORS errors in browser console | Set `CORS_ORIGIN` to your exact domain (e.g. `https://cast.example.com`) |

## Project Structure

```
moviCast/
├── backend/           # Go REST API + static file server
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
# React app (creates app/dist/)
cd app && npm install && npm run build

# Backend binary
cd backend && go build -o movicast .

# Electron installer (desktop app)
cd electron && npm install && npm run build
```

## License

MIT
