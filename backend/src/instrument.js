const Sentry = require('@sentry/node');

const environment = process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development';
Sentry.init({
  dsn: process.env.SENTRY_DSN ?? 'https://e7cd30f7650d87caa4c37e1aad5679e9@o4512702498996224.ingest.de.sentry.io/4512702521278544',
  environment,
  release: process.env.SENTRY_RELEASE,
  tracesSampleRate: environment === 'development' ? 1 : 0.1,
  sendDefaultPii: false,
  maxRequestBodySize: 'none',
});
