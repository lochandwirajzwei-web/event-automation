const Sentry = require('@sentry/node');

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV || "production",
  tracesSampleRate: 1.0,
});

function capture(error, context = {}) {
  Sentry.captureException(error, { extra: context });
  console.error('Error:', error);
}

module.exports = { Sentry, capture };
