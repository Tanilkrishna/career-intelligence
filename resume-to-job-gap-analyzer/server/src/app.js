const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');

const authRoutes = require('./routes/auth');
const skillsRoutes = require('./routes/skills');
const testsRoutes = require('./routes/tests');
const gapRoutes = require('./routes/gapAnalysis');
const careerRoutes = require('./routes/career');
const skillAnalysisRoutes = require('./routes/skillAnalysis');
const resumeEvalRoutes = require('./routes/resumeEvaluation');
const { apiLimiter, authLimiter } = require('./middlewares/rateLimit');
const errorHandler = require('./middlewares/errorHandler');

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map(s => s.trim())
      : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
    credentials: true,
  }));
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan('combined'));

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter);

  app.use('/api/auth', authRoutes);
  app.use('/api/skills', skillsRoutes);
  app.use('/api/tests', testsRoutes);
  app.use('/api/gap-analysis', gapRoutes);
  app.use('/api/career', careerRoutes);
  app.use('/api/skill-analysis', skillAnalysisRoutes);
  app.use('/api/resume-evaluation', resumeEvalRoutes);

  app.use((req, res) => res.status(404).json({ message: 'Not found' }));

  app.use(errorHandler);

  return app;
}

module.exports = createApp;
