const express = require('express');
const { scrapePage } = require('../services/scraper');

const router = express.Router();

router.get('/', (req, res) => {
  res.render('index', { title: 'Telegram Bot Dashboard' });
});

router.post('/scrape', async (req, res, next) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    const result = await scrapePage(url);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;


