# Dukaan Munshi (दुकान मुंशी)

A voice-first udhaar (credit) ledger for kirana shopkeepers in India. Speak a command in **Hindi or English**, hear it read back, say "haan" (हाँ) or "yes" to confirm, and the customer's balance updates.

**Live demo:** https://dukaanmunshi-public.vercel.app/ (open in Google Chrome for voice)

## Languages

Hindi (हिंदी) and English. Switch any time in Settings. The whole screen, the spoken replies and the voice recognition change with the language.

## What you can say

| Hindi | English |
|---|---|
| शर्मा जी को 200 का उधार | Sharma ji 200 credit  |
| वर्मा जी ने ढाई सौ दिए (250) | Sharma ji paid 200 |
| शर्मा जी का कितना बाकी है | Balance of Sharma ji |
| आज का हिसाब | Today's summary |
| चीनी खत्म हो रही है | Sugar is finished |
| पिछली एंट्री हटा दो | Undo the last entry |

Also: say "Munshi ji" / "मुंशी जी" and the mic opens by itself (hands-free). Chrome asks for microphone permission the first time. For this the pill like toggle button should be active.
There is also another way if the user doesn't wants to keep the mic on all the time they could disable the pill like toggle button below the mic symbol. But when they want to record an entry this time they need to click the mic symbol and then speak to record the entry.

## Features

- Voice commands for udhaar, payment received, balance check, daily summary, shopping list, undo and WhatsApp reminder
- Read-back confirmation (Yes/No, by voice or tap) before anything is saved
- Fuzzy name matching, so "Sharma ji" and "शर्मा जी" are the same customer
- Hindi number words (ढाई सौ = 250, do sau = 200)
- Tap-entry fallback if the microphone fails twice or is blocked
- Light and dark mode
- Demo mode in Settings: 5 sample customers, and a typed test box to try commands without a microphone

## Run it (one command)

    docker compose up

Then open http://localhost:3000 in **Google Chrome**. The first run builds the image automatically. No secret keys and no .env file are needed.

After you change any file in `public/`, run `docker compose up --build`.
To stop: press Ctrl+C, then `docker compose down`.

## Run without Docker

    cd public
    python -m http.server 3000

(On Mac or Linux use `python3`.) Then open http://localhost:3000.

## What it depends on

- **Google Chrome** for voice (Web Speech API). Other browsers can still use the tap-entry fallback.
- **Internet** for voice recognition, because Chrome's speech service does the recognition.
- **Microphone permission** in the browser.
- Nothing else: no backend, no database, no API keys.

## Privacy

The ledger is saved in the browser's localStorage on the device. Dukaan Munshi has no server and stores no audio. Voice recognition is handled by Chrome's own speech service.

## Project layout

    docker-compose.yml   Dockerfile   nginx.conf
    public/index.html    public/style.css    public/app.js
