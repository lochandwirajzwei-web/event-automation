async function withRetry(fn, options = {}) {
  const { maxRetries = 3, delay = 1000, backoff = 2, onRetry = () => {} } = options;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === maxRetries) throw err;
      const wait = delay * Math.pow(backoff, attempt - 1);
      onRetry(attempt, wait, err);
      await new Promise(r => setTimeout(r, wait));
    }
  }
}

module.exports = { withRetry };
