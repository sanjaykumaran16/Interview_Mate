import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import prisma from './lib/prisma.js';

// Routes
import authRoutes from './routes/auth.js';
import interviewRoutes from './routes/interviews.js';
import resumeRoutes from './routes/resume.js';
import analyticsRoutes from './routes/analytics.js';

const app = express();
const PORT = process.env.PORT || 5034;

// ─── SECURITY MIDDLEWARE ──────────────────────────────────────────────────────

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { error: 'Too many requests', message: 'Please try again later.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts', message: 'Please try again in 15 minutes.' }
});

app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/signup', authLimiter);

// ─── CORS ─────────────────────────────────────────────────────────────────────

const allowedOrigins = process.env.NODE_ENV === 'production'
  ? [process.env.FRONTEND_URL].filter(Boolean)
  : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5174'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ─── BODY PARSING ─────────────────────────────────────────────────────────────

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'InterviewMate API is running',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    database: 'PostgreSQL (Prisma)',
    ai: process.env.GROQ_API_KEY
      ? `Groq (${process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'})`
      : process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE'
        ? 'Google Gemini 2.0 Flash'
        : 'Not configured (add GROQ_API_KEY)'
  });
});

// ─── ROUTES ───────────────────────────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/analytics', analyticsRoutes);

// ─── 404 ──────────────────────────────────────────────────────────────────────

app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `${req.method} ${req.originalUrl} does not exist`
  });
});

// ─── GLOBAL ERROR HANDLER ─────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error('Global error:', err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: 'Validation Error', message: err.message });
  }
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Invalid Token', message: 'Please login again' });
  }
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Conflict', message: 'Record already exists' });
  }
  if (err.message?.includes('Only PDF')) {
    return res.status(400).json({ error: 'File Error', message: err.message });
  }

  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// ─── START SERVER ─────────────────────────────────────────────────────────────

const startServer = async () => {
  try {
    // Test DB connection
    await prisma.$connect();
    console.log('✅ Database connected (MySQL/MariaDB via Prisma)');

    app.listen(PORT, () => {
      console.log(`🚀 InterviewMate API v2.0 running on port ${PORT}`);
      console.log(`📱 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 Health: http://localhost:${PORT}/health`);
      const aiStatus = process.env.GROQ_API_KEY
        ? `Groq ${process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'} ✓`
        : process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE'
          ? 'Gemini 2.0 Flash ✓'
          : '⚠️  Add GROQ_API_KEY to .env';
      console.log(`🤖 AI: ${aiStatus}`);
    });
  } catch (error) {
    console.error('❌ Server startup failed:', error.message);
    console.error('\n💡 Tip: Make sure DATABASE_URL in .env is correct and the database exists.');
    process.exit(1);
  }
};

startServer();

// ─── GRACEFUL SHUTDOWN ────────────────────────────────────────────────────────

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});