# Racetrack Backend

Real-time race management system built with Node.js and Socket.IO.

## Setup

### Requirements
- Node.js v18+
- npm

### Installation
```bash
npm install
```

### Environment Variables
Set these before starting the server:
```bash
export RECEPTIONIST_KEY=yourkey
export OBSERVER_KEY=yourkey
export SAFETY_KEY=yourkey
```

### Start Server
```bash
# Normal mode (10 min race)
npm start

# Dev mode (1 min race)
npm run dev
```

Server runs on `http://localhost:3000`

---

## Socket.IO API

### Connection
Connect to `http://localhost:3000` using Socket.IO.

On connection, server immediately sends current state:
```json
{
  "sessions": [],
  "currentSession": null,
  "raceMode": "danger",
  "timeRemaining": 0,
  "lapData": {}
}
```

---

### Authentication
All employee interfaces require authentication before sending commands.

**Event:** `auth`
```json
{ "role": "receptionist", "key": "abc123" }
```
**Roles:** `receptionist` | `safety` | `observer`

**Response (success):**
```json
{ "success": true }
```
**Response (failure) — 500ms delay:**
```json
{ "success": false, "message": "Incorrect access key" }
```

---

### Receptionist Events

**Add Session**
```json
event: "addSession"
body: {}
response: { "success": true, "session": { "id": 1, "drivers": [] } }
```

**Remove Session**
```json
event: "removeSession"
body: { "sessionId": 1 }
response: { "success": true }
```

**Add Driver**
```json
event: "addDriver"
body: { "sessionId": 1, "name": "Alex" }
response: { "success": true }
```
- Max 8 drivers per session
- Driver name must be unique within session
- Car number assigned automatically (1-8)

**Remove Driver**
```json
event: "removeDriver"
body: { "sessionId": 1, "name": "Alex" }
response: { "success": true }
```

**Edit Driver**
```json
event: "editDriver"
body: { "sessionId": 1, "oldName": "Alex", "newName": "Alexander" }
response: { "success": true }
```

---

### Safety Official Events

**Start Race**
```json
event: "startRace"
body: {}
response: { "success": true }
```
- Takes first session from queue
- Sets raceMode to "safe"
- Starts countdown timer

**Change Mode**
```json
event: "changeMode"
body: { "mode": "hazard" }
response: { "success": true }
```
- Modes: `safe` | `hazard` | `danger` | `finish`
- Cannot change mode after "finish"

**End Session**
```json
event: "endSession"
body: {}
response: { "success": true }
```
- Only available when raceMode is "finish"
- Resets state, sets raceMode to "danger"

---

### Lap Observer Events

**Record Lap**
```json
event: "recordLap"
body: { "carNumber": 1 }
response: { "success": true }
```
- First crossing starts the timer
- Subsequent crossings record lap time and update fastest lap

---

### Server Events (server → client)

**stateUpdate** — sent to all clients on any state change
```json
{
  "sessions": [{ "id": 1, "drivers": [{ "name": "Alex", "car": 1 }] }],
  "currentSession": { "id": 1, "drivers": [{ "name": "Alex", "car": 1 }] },
  "raceMode": "safe",
  "timeRemaining": 600,
  "lapData": {
    "1": { "laps": 2, "fastestLap": 45231, "lastCrossing": 1234567890 }
  }
}
```

**timerUpdate** — sent every second during active race
```json
{ "timeRemaining": 599 }
```

---

### Race Modes
| Mode | Description | Flag Display |
|---|---|---|
| `safe` | Race running normally | Solid Green |
| `hazard` | Drive slowly | Solid Yellow |
| `danger` | Stop driving | Solid Red |
| `finish` | Return to pit lane | Chequered Black/White |

---

## Routes
| Route | Interface | Role |
|---|---|---|
| `/front-desk` | Front Desk | Receptionist |
| `/race-control` | Race Control | Safety Official |
| `/lap-line-tracker` | Lap Line Tracker | Lap Observer |
| `/leader-board` | Leader Board | Spectator |
| `/next-race` | Next Race | Race Driver |
| `/race-countdown` | Race Countdown | Race Driver |
| `/race-flags` | Race Flags | Race Driver |

---

## File Structure
```
racetrack/
├── src/
│   ├── server.js          # Express + Socket.IO setup
│   ├── state.js           # Application state
│   ├── raceManager.js     # Race logic and timer
│   └── socketHandlers.js  # Socket event handlers
├── public/                # Frontend files
├── package.json
└── README.md
```