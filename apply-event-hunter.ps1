$ErrorActionPreference = "Stop"
$proj = "C:\event-automation"

if (-not (Test-Path $proj)) {
    Write-Host "Project path not found. Exiting."
    exit 1
}

$ts = (Get-Date).ToString("yyyyMMddHHmmss")
$backupDir = Join-Path $proj "backups\$ts"
New-Item -ItemType Directory -Path $backupDir -Force | Out-Null

function Backup-IfExists($path) {
    $full = Join-Path $proj $path
    if (Test-Path $full) {
        $dest = Join-Path $backupDir ($path -replace '[\\/]', '_')
        Copy-Item -Path $full -Destination $dest -Recurse -Force
        Write-Host "Backed up $path"
    }
}

$dirs = @("bot","scrapers","web\views","lib","scripts")
foreach ($d in $dirs) {
    $p = Join-Path $proj $d
    if (-not (Test-Path $p)) { New-Item -ItemType Directory -Path $p -Force | Out-Null }
}

Write-Host "Backing up existing files"

$filesToWrite = @(
    "lib\db.js",
    "lib\logger.js",
    "lib\retry.js",
    "lib\health.js",
    "lib\metrics.js",
    "bot\index.js",
    "scrapers\devpost.js",
    "web\server.js",
    "main.js"
)

foreach ($f in $filesToWrite) { Backup-IfExists $f }

Write-Host "Writing files"

@"
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

const db = {
  async getUser(telegram_id) {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('telegram_id', telegram_id)
      .single();
    return data;
  },

  async createUser(userData) {
    const { data, error } = await supabase
      .from('users')
      .insert({
        telegram_id: userData.telegram_id,
        username: userData.username,
        display_name: userData.display_name,
        referral_code: `REF${userData.telegram_id}${Math.random().toString(36).substr(2, 5)}`,
        referred_by: userData.referred_by
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async addPoints(telegram_id, points) {
    const user = await this.getUser(telegram_id)
    const { error } = await supabase
      .from('users')
      .update({ points: (user?.points || 0) + points })
      .eq('telegram_id', telegram_id)
    
    if (error) throw error;
    return (user?.points || 0) + points;
  },

  async getRecentEvents(limit = 50) {
    const { data } = await supabase
      .from('events')
      .select('*')
      .order('score', { ascending: false })
      .limit(limit)
    return data || [];
  },

  async saveEvents(events) {
    if (!Array.isArray(events)) events = [events];
    const { error } = await supabase
      .from('events')
      .insert(events)
    if (error) throw error;
  }
};

module.exports = { supabase, db };
"@ | Set-Content -Path (Join-Path $proj "lib\db.js") -Encoding UTF8

@"
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console()
  ]
});

module.exports = logger;
"@ | Set-Content -Path (Join-Path $proj "lib\logger.js") -Encoding UTF8

@"
async function withRetry(fn, options = {}) {
  const { maxRetries = 3, delay = 1000, backoff = 2, onRetry = () => {} } = options;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === maxRetries) throw err;
      const wait = delay * Math.pow(backoff, attempt - 1);
      onRetry(attempt, wait, err);
      await new Promise(r => setTimeout(r, wait));
    }
  }
}

module.exports = { withRetry };
"@ | Set-Content -Path (Join-Path $proj "lib\retry.js") -Encoding UTF8

@"
const axios = require('axios');

async function healthCheck() {
  const checks = { bot: false, db: false, timestamp: new Date().toISOString() }

  try {
    if (process.env.TELEGRAM_BOT_TOKEN) {
      const res = await axios.get(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/getMe`,
        { timeout: 4000 }
      );
      checks.bot = !!res.data?.ok;
    }
  } catch {}

  try {
    const { createClient } = require('@supabase/supabase-js');
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
    const { error } = await supabase.from('users').select('id').limit(1);
    checks.db = !error;
  } catch {}

  return {
    status: checks.bot && checks.db ? 'healthy' : 'unhealthy',
    checks
  };
}

module.exports = { healthCheck };
"@ | Set-Content -Path (Join-Path $proj "lib\health.js") -Encoding UTF8

@"
const client = require('prom-client');
const register = new client.Registry();

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  registers: [register]
});

module.exports = { register, httpRequestDuration };
"@ | Set-Content -Path (Join-Path $proj "lib\metrics.js") -Encoding UTF8

@"
const { Bot } = require('grammy');
const { db } = require('../lib/db');
const logger = require('../lib/logger');

const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN);

bot.use(async (ctx, next) => {
  logger.info('Message received', { user: ctx.from?.id, text: ctx.message?.text });
  await next();
});

bot.command('start', async (ctx) => {
  const userId = ctx.from.id;
  const referralCode = ctx.match;

  let user = await db.getUser(userId);
  
  if (!user) {
    user = await db.createUser({
      telegram_id: userId,
      username: ctx.from.username,
      display_name: ctx.from.first_name,
      referred_by: referralCode || null
    });
    
    await db.addPoints(userId, 10);
  }

  await ctx.reply(
    "Welcome to Event Hunter"
  );
});

async function startBot() {
  await bot.start();
  logger.info("Bot started");
}

module.exports = { bot, startBot };
"@ | Set-Content -Path (Join-Path $proj "bot\index.js") -Encoding UTF8

@"
const puppeteer = require('puppeteer');
const { withRetry } = require('../lib/retry');
const logger = require('../lib/logger');

async function scrapeDevpost() {
  return withRetry(async () => {
    const browser = await puppeteer.launch({ 
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    try {
      await page.goto('https://devpost.com/hackathons', { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });

      const events = await page.evaluate(() => {
        const items = [];
        document.querySelectorAll('.challenge-listing').forEach(el => {
          const name = el.querySelector('.challenge-title')?.textContent.trim();
          const link = el.querySelector('a')?.href;
          const prize = el.querySelector('.prize-amount')?.textContent.trim();
          
          if (name && link) {
            items.push({
              source: 'Devpost',
              name,
              link,
              prize: prize || 'Prize TBA',
              location: 'Online',
              tags: ['Web Dev'],
              difficulty: 'Intermediate',
              score: 70
            });
          }
        });
        return items;
      });

      await browser.close();
      logger.info("Scraped events");
      return events;
    } catch (error) {
      await browser.close();
      throw error;
    }
  }, { maxRetries: 3, delay: 2000 });
}

module.exports = { scrapeDevpost };
"@ | Set-Content -Path (Join-Path $proj "scrapers\devpost.js") -Encoding UTF8

@"
const express = require('express');
const { db } = require('../lib/db');
const { register } = require('../lib/metrics');
const { healthCheck } = require('../lib/health');

const app = express();

app.set('view engine', 'ejs');
app.set('views', __dirname + '/views');
app.use(express.static('public'));

app.get('/health', async (req, res) => {
  const health = await healthCheck();
  res.status(health.status === 'healthy' ? 200 : 503).json(health);
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Web server running");
});
"@ | Set-Content -Path (Join-Path $proj "web\server.js") -Encoding UTF8

@"
require('dotenv').config();
const { startBot } = require('./bot');
const { scrapeDevpost } = require('./scrapers/devpost');
const { db } = require('./lib/db');
const logger = require('./lib/logger');
const cron = require('node-cron');

async function main() {
  logger.info('Event Hunter starting');

  await startBot();

  cron.schedule('0 */6 * * *', async () => {
    logger.info('Scheduled scrape running');
    try {
      const events = await scrapeDevpost();
      await db.saveEvents(events);
      logger.info("Saved events");
    } catch (error) {
      logger.error("Scraping failed", error);
    }
  });

  try {
    const events = await scrapeDevpost();
    await db.saveEvents(events);
  } catch (e) {
    logger.error("Initial scrape failed", e);
  }

  logger.info("Event Hunter ready");
}

main().catch((error) => {
  logger.error("Fatal error", error);
  process.exit(1);
});
"@ | Set-Content -Path (Join-Path $proj "main.js") -Encoding UTF8

Write-Host "All files written. Backups saved in $backupDir"
Write-Host "Run npm install next"
