Write-Host "Event Hunter Setup Starting"

$dirs = @(
    "event-hunter",
    "event-hunter/scrapers",
    "event-hunter/bot",
    "event-hunter/web/views",
    "event-hunter/lib",
    "event-hunter/config",
    "event-hunter/scripts"
)

foreach ($dir in $dirs) {
    if (-not (Test-Path $dir)) { 
        New-Item -ItemType Directory -Path $dir | Out-Null 
    }
}

Set-Location "event-hunter"

$packageJson = '{
  "name": "event-hunter",
  "version": "1.0.0",
  "scripts": {
    "start": "node main.js",
    "dev": "nodemon main.js",
    "scrape": "node scrapers/run.js",
    "bot": "node bot/index.js",
    "web": "node web/server.js",
    "docker": "docker-compose up",
    "deploy": "railway up"
  },
  "dependencies": {
    "grammy": "^1.20.0",
    "express": "^4.18.2",
    "ejs": "^3.1.9",
    "@supabase/supabase-js": "^2.39.0",
    "puppeteer": "^21.6.1",
    "cheerio": "^1.0.0-rc.12",
    "axios": "^1.6.2",
    "node-cron": "^3.0.3",
    "dotenv": "^16.3.1",
    "stripe": "^14.9.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.2"
  }
}'
$packageJson | Set-Content -Path "package.json"

npm install

$envFile = '
TELEGRAM_BOT_TOKEN=
BOT_USERNAME=
ADMIN_CHAT_ID=
SUPABASE_URL=
SUPABASE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NODE_ENV=development
PORT=3000
APP_URL=http://localhost:3000
'
$envFile | Set-Content -Path ".env.example"
Copy-Item ".env.example" ".env" -Force

$dockerCompose = '
version: "3.8"

services:
  bot:
    build: .
    environment:
      NODE_ENV: "production"
    env_file:
      - .env
    restart: unless-stopped
    command: npm run bot

  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: "production"
    env_file:
      - .env
    restart: unless-stopped
    command: npm run web

  scraper:
    build: .
    environment:
      NODE_ENV: "production"
    env_file:
      - .env
    restart: unless-stopped
    command: npm run scrape
'
$dockerCompose | Set-Content -Path "docker-compose.yml"

$dockerfile = '
FROM node:18-alpine

RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates ttf-freefont

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

CMD ["npm", "start"]
'
$dockerfile | Set-Content -Path "Dockerfile"

$gitignore = '
node_modules/
.env
*.log
.DS_Store
dist/
'
$gitignore | Set-Content -Path ".gitignore"

New-Item -ItemType Directory -Path ".github/workflows" -Force | Out-Null

$workflow = '
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: "18"
      - run: npm ci
      - name: Deploy to Railway
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
        run: |
          npm install -g @railway/cli
          railway up
'
$workflow | Set-Content -Path ".github/workflows/deploy.yml"

git init | Out-Null
git add . | Out-Null
git commit -m "Initial setup" | Out-Null

Write-Host "Setup Complete"
