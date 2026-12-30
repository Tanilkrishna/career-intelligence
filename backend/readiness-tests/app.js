const express = require('express');
module.exports = function createApp() {
  const app = express();
  app.use(express.json());
  app.use(require('cookie-parser')());
  app.use('/api/v1/auth', require('../src/modules/auth/auth.routes'));
  app.use('/api/v1/users', require('../src/core/middleware/auth.middleware'), require('../src/modules/users/user.routes'));
  app.use('/api/v1/readiness', require('../src/modules/readiness'));
  app.use(require('../src/core/errorHandler'));
  return app;
};
