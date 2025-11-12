# Event Automation Telegram Bot

Node.js Telegram bot service using Telegraf, Supabase, Express + EJS, Puppeteer, and Docker. Deploy-ready for Railway.

## Features

- Telegram bot with Telegraf handlers
- Supabase integration for interaction logging
- Express server serving EJS views for simple dashboards
- Puppeteer-powered scraping helper
- Jest tests with Supertest HTTP assertions
- Dockerfile and Railway deploy configuration

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Copy `.env.example` to `.env` and set your secrets:

   ```bash
   cp .env.example .env
   ```

   Required values:

   - `TELEGRAM_BOT_TOKEN`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`

3. **Run locally**

   ```bash
   npm run dev
   ```

   Express server listens on `http://localhost:3000` and the bot launches with polling.

4. **Run tests**

   ```bash
   npm test
   ```

## Docker

Build and run with Docker:

```bash
docker build -t event-automation .
docker run --env-file .env -p 3000:3000 event-automation
```

## Deployment (Railway)

Railway automatically detects `railway.json`. Ensure environment variables are set in the Railway dashboard and deploy.


