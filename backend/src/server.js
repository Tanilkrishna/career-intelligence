require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/career-intelligence';

const databaseUrl = process.env.SUPABASE_DB_URL;
let postgres;
if(databaseUrl){
  mongoose.set('autoCreate',false);
  mongoose.set('autoIndex',false);
} else if (process.env.NODE_ENV === 'production' && MONGO_URI.includes('localhost')) {
  throw new Error('Production requires a configured database');
}
// Required for secure cookies on Render/Heroku/etc.
app.set('trust proxy', 1);

// General Middlewares
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'https://career-intelligence-omega.vercel.app',
  process.env.FRONTEND_URL
].filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.error('[CORS ERROR] Origin not allowed:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  optionsSuccessStatus: 200 // some legacy browsers (IE11, various SmartTVs) choke on 204
};

// Security Middlewares
app.use(helmet());

// Apply CORS early
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

const Skill = require('./modules/skills/skill.model');
const seedData = require('../scripts/seed');
const worker = require('./jobs/worker');

// Connect to the selected database with robust retry logic
const connectDB = async () => {
  const options = {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  };

  try {
    if (databaseUrl) {
      postgres ??= await require('./db/postgres').connect(databaseUrl);
    } else await mongoose.connect(MONGO_URI, options);
    console.log('Connected to',databaseUrl?'PostgreSQL':'MongoDB');
    
    // Auto-seed if database is empty
    const skillCount = await Skill.countDocuments();
    if (skillCount === 0) {
      console.log('🌱 Database appears empty. Running initial seed...');
      await seedData(false);
    }
    if (!await require('./modules/readiness/models/JobRole').exists({})) {
      await require('./modules/readiness/catalog').seedCatalog();
    }
    await worker.start();
  } catch (err) {
    console.error('Database startup failed:', err.code || err.name);
    console.log('Retrying in 5 seconds...');
    setTimeout(connectDB, 5000);
  }
};

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected. Attempting to reconnect...');
  connectDB();
});

mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error event:', err.message);
});

connectDB();

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Increased to 1000 to prevent developer 429s during testing
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});
app.use(limiter);

const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/user.routes');
const analysisRoutes = require('./modules/jobs/analysis.routes');
const skillRoutes = require('./modules/skills/skill.routes');
const careerRoutes = require('./modules/users/career.routes');
const globalErrorHandler = require('./core/errorHandler');
const AppError = require('./core/AppError');
const protect = require('./core/middleware/auth.middleware');
const cookieParser = require('cookie-parser');

// Logging middleware for debugging CORS/Preflight issues
app.use((req, res, next) => {
  console.log(`[DEBUG] ${req.method} ${req.path} - Origin: ${req.headers.origin || 'No Origin'}`);
  next();
});

app.use(express.json());
app.use(cookieParser());
app.use(morgan(":method :status :response-time ms")); // HTTP logging


// API Versioning and Health Check
app.get('/api/v1/ready', async (req, res) => {
  if(databaseUrl){
    try { if(!postgres) return res.status(503).json({ready:false}); await postgres.check(); }
    catch {return res.status(503).json({ready:false});}
  }
  const ready = mongoose.connection.readyState === 1 && worker.ready();
  res.status(ready ? 200 : 503).json({ ready });
});

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Career Intelligence API is running' });
});

// Public Routes
app.use('/api/v1/intelligence', require('./modules/intelligence/routes'));
if (databaseUrl) app.use('/api/v1', (req, res, next) => {
  if (!postgres || !worker.ready()) return res.status(503).json({message:'Database is starting'});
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

// Catch undefined routes
app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global Error Handler
app.use(globalErrorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
