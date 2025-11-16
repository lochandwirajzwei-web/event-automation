const { scrapeDevpost } = require('../scrapers/devpost');

scrapeDevpost()
  .then(events => {
    console.log(events);
    console.log(`Found: ${events.length} events`);
  })
  .catch(console.error);
