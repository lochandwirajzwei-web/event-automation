const express = require('express');
const path = require('path');
const routes = require('./routes');
const { port } = require('./config/env');
const { createBot } = require('./bot/bot');

function createApp() {
  const app = express();

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use('/', routes);

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

async function start() {
  const app = createApp();
  const bot = createBot();

  const server = app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });

  if (process.env.NODE_ENV !== 'test') {
    await bot.launch();
    console.log('Telegram bot launched');
  }

  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down gracefully`);
    bot.stop(signal);
    server.close(() => process.exit(0));
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  return { app, server, bot };
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Failed to start the application', error);
    process.exit(1);
  });
}

module.exports = {
  createApp,
  start,
};



