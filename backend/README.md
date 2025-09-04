# Realtime Chat Backend + ML Toxicity Guard

This package contains:
- `server/`: Node.js + Socket.IO server
- `ml/`: Python FastAPI microservice with a tiny profanity/toxicity classifier

## How it works
1. Client connects to Socket.IO server and emits `register` with `{ name }`.
2. Create or join a 4-digit room using `createRoom` or `joinRoom`.
3. On `sendMessage` the server calls the ML service `/predict`. If `toxic_prob` >= `TOXICITY_THRESHOLD` (from `.env`), the user is kicked from the room.

## Socket events
- `register` -> ack `{ ok, error?, name? }`
- `createRoom` -> ack `{ ok, error?, pin, users }`
- `joinRoom` -> ack `{ ok, error?, pin, users }`
- `sendMessage` -> ack `{ ok, error? }`
- Server emits:
  - `message` -> `{ from, text, ts }`
  - `system` -> `{ text }`
  - `userKicked` -> `{ reason }`

## Run
See `server/README.md` and `ml/README.md` for step-by-step instructions.
