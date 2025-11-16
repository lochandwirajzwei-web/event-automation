const axios = require('axios');
const { supabase } = require('./db');

async function healthCheck() {
  const result = {
    bot: false,
    db: false,
    timestamp: new Date().toISOString(),
  };

  // Telegram Bot check
  try {
    const res = await axios.get(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/getMe`,
      { timeout: 4000 }
    );
    result.bot = res.data.ok;
  } catch {}

  // Database check
  try {
    const { error } = await supabase
      .from('users')
      .select('count')
      .limit(1);

    result.db = !error;
  } catch {}

  return {
    status: result.bot && result.db ? "healthy" : "unhealthy",
    checks: result
  };
}

module.exports = { healthCheck };
