const { Telegraf } = require('telegraf');
const { getEnv } = require('../config/env');
const { logInteraction } = require('../services/supabaseClient');
const { scrapePage } = require('../services/scraper');

function createBot() {
  const botToken = getEnv('TELEGRAM_BOT_TOKEN');
  const bot = new Telegraf(botToken);

  bot.start(async (ctx) => {
    await ctx.reply('👋 Welcome! Send me a URL and I will fetch the page title for you.');
    await logInteraction({
      user_id: String(ctx.from.id),
      command: '/start',
      payload: { username: ctx.from.username ?? null },
      created_at: new Date().toISOString(),
    }).catch((error) => {
      console.error('Failed to log interaction in Supabase', error);
    });
  });

  bot.hears(/^https?:\/\//i, async (ctx) => {
    const url = ctx.message.text.trim();
    await ctx.reply(`Scraping ${url} ...`);

    try {
      const result = await scrapePage(url);
      await ctx.reply(`Title: ${result.title}`);
      await logInteraction({
        user_id: String(ctx.from.id),
        command: 'scrape',
        payload: { url, title: result.title },
        created_at: new Date().toISOString(),
      }).catch((error) => {
        console.error('Failed to log interaction in Supabase', error);
      });
    } catch (error) {
      console.error('Scrape failed', error);
      await ctx.reply('Sorry, something went wrong while scraping that page.');
    }
  });

  bot.on('text', async (ctx) => {
    await ctx.reply('Please send a full URL (starting with http) to scrape.');
  });

  return bot;
}

module.exports = { createBot };



