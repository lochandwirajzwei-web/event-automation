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
