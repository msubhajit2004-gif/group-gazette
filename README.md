# 📰 The Group Gazette

Turn any friend group chat (**WhatsApp `.txt` exports, Telegram, or Discord**) into a hilarious, AI-powered weekly editorial newspaper using **Google Gemini**.

🔗 **Live Deployment:** https://group-gazette.vercel.app

---

## ✨ Features

- **Roast-Heavy Tabloid AI Editor:** Turns everyday group chat chaos—late replies, cancelled plans, food debates, and 2 AM thoughts—into front-page headlines, **Vibe Forecasts**, **Biggest Arguments & Verdicts**, **Funniest Moments**, **Out-of-Pocket Quotes**, **Missing Persons / Lurker Alerts**, **Fake Classified Ads**, and **Weekly Superlatives**.
- **Multilingual Support (English, Hindi & Bengali):** Understands **English, Hindi (हिन्दी / Hinglish), and Bengali (বাংলা / Banglish)** code-switching while keeping original quotes verbatim.
- **4 Auto-Rotating Editorial Layouts:** Every issue looks different (`Broadsheet Masonry`, `Editorial Spread`, `Zine Poster`, `Tabloid Digest`) with zero blank gaps.
- **4 Visual Themes:** Switch anytime between `Vintage Broadsheet`, `Wrapped Neon`, `Midnight Zine`, and `Swiss Editorial`.
- **Smart Contact Normalization:** Automatically cleans WhatsApp export labels (e.g., `You`, `~` prefixes, group tags) into clean first names.
- **Print / PDF & Chat Share:** One-click copy-for-group-chat summary or print-ready PDF export.
- **Live Bots + Weekly Cron:** Optional Telegram (`/newsletter`) and Discord (`!newsletter`) bots with a Sunday 8:00 PM weekly cron job.

---

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons |
| Backend | Node.js, Express, `node:sqlite` (`DatabaseSync`), `node-cron` |
| AI | `@google/genai` (`gemini-3-flash-preview` structured JSON output) |
| Bots & Parsers | `grammy` (Telegram), `discord.js` (Discord), custom WhatsApp `.txt` parser |
| Hosting | Vercel (Serverless + Static) / Render / Railway |

---

## 🚀 Local Setup

1. **Clone & install dependencies**
   ```bash
   git clone https://github.com/msubhajit2004-gif/group-gazette.git
   cd group-gazette
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and add your keys:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3-flash-preview

   # Optional live bots
   TELEGRAM_BOT_TOKEN=
   DISCORD_BOT_TOKEN=
   ```

3. **Build and run**
   ```bash
   npm run build
   npm start
   ```
   Open `http://localhost:3001` in your browser.

---

## ☁️ Deployment

### Vercel (Frontend + Serverless API)
- Includes `vercel.json` and `api/index.ts`.
- Set `GEMINI_API_KEY` in **Vercel Project Settings → Environment Variables**.
- SQLite uses `/tmp/gazette-data` on Vercel serverless.

### Persistent Node Host (Render / Railway / Fly.io)
For 24/7 Telegram/Discord bot listeners and persistent SQLite storage:
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Environment Variables:** `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `DISCORD_BOT_TOKEN`, `PUBLIC_URL`

---

## 🔒 Privacy & Security
- `.env`, `data/`, and `*.db` / `*.sqlite` files are strictly gitignored—no API keys or private chat logs are ever committed to the repository.
