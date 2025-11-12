process.env.NODE_ENV = 'test';
process.env.TELEGRAM_BOT_TOKEN = 'test-token';
process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_ANON_KEY = 'test-key';

jest.mock('../src/services/scraper', () => ({
  scrapePage: jest.fn(async (url) => ({ url, title: 'Mock Title' })),
}));

const request = require('supertest');
const { createApp } = require('../src/index');

describe('Express routes', () => {
  const app = createApp();

  it('renders the index page', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.text).toContain('Telegram Bot Dashboard');
  });

  it('returns validation error when URL is missing', async () => {
    const response = await request(app).post('/scrape').send({});
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('URL is required');
  });

  it('scrapes a page when URL is provided', async () => {
    const response = await request(app).post('/scrape').send({ url: 'https://example.com' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ url: 'https://example.com', title: 'Mock Title' });
  });
});



