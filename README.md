# Dukaan Munshi

A voice-first udhaar (credit) ledger for kirana shopkeepers. Say "Sharma ji ko 200 ka udhaar", confirm with "haan", and the balance updates.

## Run
    docker compose up
Open http://localhost:3000 in **Chrome** (needed for voice). No secret keys, no .env file required.

## Without Docker
    cd public && python3 -m http.server 3000

## How it works
- Speech in/out: browser Web Speech API (hi-IN, en-IN)
- Data: localStorage on the device, nothing leaves the phone
- Fallback: tap-only entry if the microphone fails twice or is blocked
