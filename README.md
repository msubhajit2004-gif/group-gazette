# The Group Gazette 📰

Turn your friend group chats (**WhatsApp `.txt` exports, Telegram, and Discord**) into a weekly AI-powered editorial newspaper using **Gemini AI**.

## Features
- **Multilingual AI Editor:** Understands **English, Hindi (हिन्दी / Hinglish), and Bengali (বাংলা / Banglish)** code-switching while keeping original quotes verbatim.
- **4 Dynamic Editorial Layouts (Auto-Rotating Each Issue):** Broadsheet Masonry, Editorial Spread, Zine Poster, and Tabloid Digest.
- **4 Themes:** Vintage Broadsheet, Wrapped Neon, Midnight Zine, and Swiss Editorial.
- **Comedy & Tabloid Sections:** Front-page headline, Vibe Forecast, Funniest Moments, Biggest Arguments & Verdicts, Out-of-Pocket Quotes, Missing Persons / Lurker Alert, Fake Classified Ads, Superlatives, and Chatterbox Leaderboard.
- **Live Bots + Weekly Cron:** Optional Telegram (`/newsletter`) and Discord (`!newsletter`) bots plus a Sunday 8 PM weekly cron job.

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your `GEMINI_API_KEY`:
   ```env
   GEMINI_API_KEY=your_key_here
   ```
3. Build and start:
   ```bash
   npm run build
   npm start
   ```
4. Open `http://localhost:3001`.

## Deploying
Because this app runs an Express server, SQLite (`node:sqlite`), `node-cron`, and optional persistent Telegram/Discord bot listeners, deploy it to a Node.js host such as **Render**, **Railway**, or **Fly.io**:
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Environment Variables:** `GEMINI_API_KEY` (and optional `TELEGRAM_BOT_TOKEN`, `DISCORD_BOT_TOKEN`, `PUBLIC_URL`)
