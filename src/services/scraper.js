const puppeteer = require('puppeteer');

async function withBrowser(fn, launchOptions = {}) {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    ...launchOptions,
  });

  try {
    return await fn(browser);
  } finally {
    await browser.close();
  }
}

async function scrapePage(url) {
  return withBrowser(async (browser) => {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle2' });
    const title = await page.title();
    return { url, title };
  });
}

module.exports = {
  withBrowser,
  scrapePage,
};


