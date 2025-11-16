const puppeteer = require('puppeteer-core');
const { withRetry } = require('../lib/retry');
const logger = require('../lib/logger');

async function scrapeDevpost() {
  return withRetry(async () => {
    const browser = await puppeteer.launch({ 
      headless: 'new',
      executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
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
