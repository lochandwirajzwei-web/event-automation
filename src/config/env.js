const path = require('path');
const dotenv = require('dotenv');

const envFile =
  process.env.NODE_ENV === 'test'
    ? path.resolve(process.cwd(), '.env.test')
    : path.resolve(process.cwd(), '.env');

dotenv.config({ path: envFile });

const REQUIRED_VARS = ['TELEGRAM_BOT_TOKEN', 'SUPABASE_URL', 'SUPABASE_ANON_KEY'];

function getEnv(name, defaultValue) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    if (REQUIRED_VARS.includes(name) && defaultValue === undefined) {
      throw new Error(`Missing required environment variable: ${name}`);
    }
    return defaultValue;
  }
  return value;
}

module.exports = {
  getEnv,
  REQUIRED_VARS,
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(getEnv('PORT', 3000)),
};


