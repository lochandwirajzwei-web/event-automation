const { createClient } = require('@supabase/supabase-js');
const { getEnv } = require('../config/env');

let supabaseClient;

function getSupabaseClient() {
  if (!supabaseClient) {
    const url = getEnv('SUPABASE_URL');
    const anonKey = getEnv('SUPABASE_ANON_KEY');

    supabaseClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
      },
    });
  }

  return supabaseClient;
}

async function logInteraction(payload) {
  const client = getSupabaseClient();
  const { error } = await client.from('interactions').insert(payload);
  if (error) {
    throw error;
  }
}

module.exports = {
  getSupabaseClient,
  logInteraction,
};


