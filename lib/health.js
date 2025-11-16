const axios = require('axios');

async function healthCheck() {
  const checks = { bot: false, db: false, timestamp: new Date().toISOString() }

  try {
    if (process.env.TELEGRAM_BOT_TOKEN) {
      const res = await axios.get(
        https://api.telegram.org/bot/getMe,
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
