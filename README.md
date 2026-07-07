# 💧 H₂O Run — Smart Hydration Reminder

A Chrome extension (and companion web app) I built to help me actually remember to drink water during long work sessions. It adapts to your local weather, body weight, and activity level to figure out how much water you really need — and then bugs you at the right intervals so you don't forget.

## Why I made this

I kept forgetting to drink water while coding. By the time I'd notice, I was already dehydrated and getting headaches. Most reminder apps just ping you every hour with no context. I wanted something that actually calculates a real target based on *my* body and *today's* weather, and spaces reminders across my waking hours.

## What it does

- **Personalized daily water goals** — calculated from your weight, activity level, and work environment (not just a generic "drink 8 glasses" thing)
- **Weather-adaptive targets** — if it's 38°C outside, your goal automatically bumps up. Pulls real weather data based on your GPS location
- **Smart reminder scheduling** — reminders are spaced across your waking hours only (no 3am pings), with frequency based on your actual daily target
- **Chrome notifications** — native system notifications that actually get your attention
- **Progress tracking** — circular progress ring showing how much you've logged vs your goal
- **Dark mode** — because of course

## The Chrome Extension

The extension lives in the `extension/` folder and works completely standalone — no server, no API keys, nothing to install.

### How to install it

1. Open Chrome → go to `chrome://extensions/`
2. Turn on **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `extension/` folder from this project
5. Pin the extension to your toolbar and you're good to go

### How it works

When you first open it, there's a quick onboarding where you enter your weight, activity level, work type, and sleep schedule. It'll ask for location access to pull weather data (you can skip this — it'll work with simulated data too).

After that, you get a dashboard with your daily goal, a progress ring, weather info, and quick-add buttons for logging water. The background service worker handles all the alarm scheduling and notifications.

## The Web App (optional)

There's also a full React web app with extra features like an AI hydration coach (powered by Gemini). This part needs a server running.

### Setup

You'll need [Node.js](https://nodejs.org/) installed.

```bash
# install dependencies
npm install

# create your .env file (copy from the example)
cp .env.example .env
# then edit .env and add your Gemini API key

# run the dev server
npm run dev
```

The app will be at `http://localhost:3000`.

The Gemini API key is only needed for the AI coach chat and live weather in the web app. The Chrome extension doesn't use it at all. You can grab a free key from [Google AI Studio](https://aistudio.google.com/apikey).

## Tech stack

- **Extension**: Vanilla JS, Chrome Manifest V3, Chrome Storage/Alarms/Notifications APIs
- **Web app**: React, TypeScript, Vite, Express, Tailwind CSS
- **AI features**: Google Gemini API (for the coach chat and weather lookup)

## Project structure

```
├── extension/          # Chrome extension (standalone)
│   ├── manifest.json   # MV3 config
│   ├── background.js   # Service worker — alarms, weather, notifications
│   ├── popup.html      # Extension popup UI
│   ├── popup.js        # Popup logic + chrome.storage
│   ├── styles.css      # Light/dark theme styles
│   └── icon.png        # Extension icon
├── src/                # React web app
│   ├── App.tsx         # Main app with tabs, state management
│   ├── components/     # Dashboard, Onboarding, AI Coach, etc.
│   └── types.ts        # TypeScript interfaces
├── server.ts           # Express backend with Gemini API routes
├── package.json
└── vite.config.ts
```

## License

Do whatever you want with it. If it helps you drink more water, that's a win.
