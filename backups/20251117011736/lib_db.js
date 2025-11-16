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
        referral_code: REF,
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
