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
