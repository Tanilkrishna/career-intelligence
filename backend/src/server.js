if (process.env.NODE_ENV !== 'production') require('dotenv').config({ quiet: true });
const path = require('node:path');
const production = process.env.NODE_ENV === 'production';
if (production) require('./production').validate(process.env);
require('./instrument');
const Sentry = require('@sentry/node');
const express = require('express');
const posthog = require('./core/posthog');
const { setupExpressRequestContext, setupExpressErrorHandler } = require('posthog-node');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/career-intelligence';

const databaseUrl = require('./db/url')();
let postgres;
if (databaseUrl) {
  mongoose.set('autoCreate', false);
  mongoose.set('autoIndex', false);
} else if (process.env.NODE_ENV === 'production' && MONGO_URI.includes('localhost')) {
  throw new Error('Production requires a configured database');
}
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS || 0));
const allowedOrigins = production
  ? [process.env.FRONTEND_URL]
  : [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174',
      process.env.FRONTEND_URL,
    ].filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new AppError('Origin is not allowed', 403));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 'Authorization', 'X-Requested-With', 'Accept',
    'X-PostHog-Distinct-Id', 'X-PostHog-Session-Id', 'X-PostHog-Window-Id'
  ],
  optionsSuccessStatus: 200, // some legacy browsers (IE11, various SmartTVs) choke on 204
};

const telemetryOrigins = [process.env.VITE_SENTRY_DSN, process.env.VITE_POSTHOG_HOST]
  .filter((value) => URL.canParse(value) && new URL(value).protocol === 'https:')
  .map((value) => new URL(value).origin);

// Security Middlewares
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        workerSrc: ["'self'", 'blob:'],
        connectSrc: ["'self'", ...telemetryOrigins],
        ...(production ? {} : { upgradeInsecureRequests: null }),
      },
    },
  }),
);

// Apply CORS early
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

const Skill = require('./modules/skills/skill.model');
const seedData = require('../scripts/seed');
const worker = require('./jobs/worker');

// Connect to the selected database with robust retry logic
let shuttingDown = false;
let retry;
const connectDB = async () => {
  if (shuttingDown) return;
  const options = {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  };

  try {
    if (databaseUrl) {
      postgres ??= await require('./db/postgres').connect(databaseUrl);
    } else await mongoose.connect(MONGO_URI, options);
    console.log('Connected to', databaseUrl ? 'PostgreSQL' : 'MongoDB');

    // Auto-seed if database is empty
    const skillCount = await Skill.countDocuments();
    if (skillCount === 0) {
      console.log('🌱 Database appears empty. Running initial seed...');
      await seedData(false);
    }
    if (!(await require('./modules/readiness/models/JobRole').exists({}))) {
      await require('./modules/readiness/catalog').seedCatalog();
    }
    await worker.start();
  } catch (err) {
    Sentry.captureException(err);
    console.error('Database startup failed:', err.code || err.name);
    console.log('Retrying in 5 seconds...');
    if (!shuttingDown) retry = setTimeout(connectDB, 5000);
  }
};

mongoose.connection.on('disconnected', () => {
  if (!shuttingDown && !databaseUrl) console.warn('Waiting for MongoDB driver reconnection');
});

mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error event:', err.message);
});

connectDB();

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: production ? 300 : 1000,
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/user.routes');
const analysisRoutes = require('./modules/jobs/analysis.routes');
const skillRoutes = require('./modules/skills/skill.routes');
const careerRoutes = require('./modules/users/career.routes');
const globalErrorHandler = require('./core/errorHandler');
const AppError = require('./core/AppError');
const protect = require('./core/middleware/auth.middleware');
const cookieParser = require('cookie-parser');

app.use(express.json());
if (posthog) setupExpressRequestContext(posthog, app);
app.use(cookieParser());
app.use(morgan(':method :status :response-time ms')); // HTTP logging

// API Versioning and Health Check
app.get('/api/v1/ready', async (req, res) => {
  if (shuttingDown) return res.status(503).json({ ready: false });
  if (databaseUrl) {
    try {
      if (!postgres) return res.status(503).json({ ready: false });
      await postgres.check();
    } catch {
      return res.status(503).json({ ready: false });
    }
  }
  const ready = mongoose.connection.readyState === 1 && worker.ready();
  res.status(ready ? 200 : 503).json({ ready });
});

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Career Intelligence API is running' });
});

app.use('/api', limiter);
if (production) {
  app.use(
    ['/api/v1/auth/login', '/api/v1/auth/register', '/api/v1/auth/social/:provider/start'],
    rateLimit({ windowMs: 15 * 60 * 1000, limit: 25, standardHeaders: true, legacyHeaders: false }),
  );
}

// Public Routes
app.use('/api/v1/intelligence', require('./modules/intelligence/routes'));
if (databaseUrl)
  app.use('/api/v1', (req, res, next) => {
    if (!postgres || !worker.ready()) return res.status(503).json({ message: 'Database is starting' });
    next();
  });

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hiring', require('./modules/hiring'));
app.use('/api/v1/skills', skillRoutes); // Skills dict can be public

// Protected Routes
app.use('/api/v1/users', protect, userRoutes);
app.use('/api/v1/analysis', protect, analysisRoutes);
app.use('/api/v1/career', protect, careerRoutes);

app.use('/api/v1/readiness', require('./modules/readiness'));

// Serve the compiled UI only in the single-origin release.
if (process.env.SERVE_UI === '1') {
  const root = path.resolve(__dirname, '../../frontend/dist');
  app.use('/assets', express.static(path.join(root, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(root, { index: false }));
  app.get('/{*path}', (req, res, next) => {
    if (/^\/(api|assets)(\/|$)/.test(req.path) || path.extname(req.path) || !req.accepts('html'))
      return next();
    res.set('Cache-Control', 'no-cache').sendFile(path.join(root, 'index.html'));
  });
}

// Catch undefined routes
app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.path} on this server!`, 404));
});

// Global Error Handler
Sentry.setupExpressErrorHandler(app);
if (posthog) setupExpressErrorHandler(posthog, app);
app.use(globalErrorHandler);

// Start Server
const server = app.listen(PORT, process.env.HOST || '0.0.0.0', () => {
  posthog?.logger.info('API server started');
  console.log(`Server is running on port ${PORT}`);
});

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  clearTimeout(retry);
  const deadline = setTimeout(() => process.exit(1), 30000);
  deadline.unref();
  try {
    await Promise.all([new Promise((resolve) => server.close(resolve)), worker.stop()]);
    await posthog?.shutdown(2000).catch((error) => console.warn('PostHog shutdown failed:', error.message));
    if (postgres) await postgres.close();
    else await mongoose.disconnect();
    process.exit(0);
  } catch {
    process.exit(1);
  }
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
