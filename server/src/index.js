import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { initDb } from './db.js';
import { authRouter } from './routes/auth.js';
import { teachersRouter } from './routes/teachers.js';
import { activitiesRouter } from './routes/activities.js';
import { groupsRouter } from './routes/groups.js';
import { classroomsRouter } from './routes/classrooms.js';
import { scheduleRouter } from './routes/schedule.js';
import { timetablesRouter } from './routes/timetables.js';
import { rulesRouter } from './routes/rules.js';
import { dashboardRouter } from './routes/dashboard.js';
import { coursesRouter } from './routes/courses.js';
import { settingsRouter } from './routes/settings.js';
import { errorHandler } from './middleware/errorHandler.js';
import { seedIfEmpty } from './seed.js';

dotenv.config();

// ── Startup security guard ────────────────────────────────────────────────────
const INSECURE_SECRETS = ['your-super-secret-jwt-key-change-in-production', 'secret', 'changeme', ''];
if (!process.env.JWT_SECRET || INSECURE_SECRETS.includes(process.env.JWT_SECRET)) {
  console.error('❌ FATAL: JWT_SECRET is missing or set to an insecure default. Set a strong secret in .env');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' })); // limit payload size

let isDbInitialized = false;

app.use(async (req, res, next) => {
  if (!isDbInitialized) {
    try {
      await initDb();
      await seedIfEmpty();
      isDbInitialized = true;
    } catch (error) {
      console.error('Failed to initialize database:', error);
      return res.status(500).json({ error: 'Database initialization failed' });
    }
  }
  next();
});

app.use('/api/auth', authRouter);
app.use('/api/teachers', teachersRouter);
app.use('/api/activities', activitiesRouter);
app.use('/api/groups', groupsRouter);
app.use('/api/classrooms', classroomsRouter);
app.use('/api/schedule', scheduleRouter);
app.use('/api/timetables', timetablesRouter);
app.use('/api/rules', rulesRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/courses', coursesRouter);
app.use('/api/settings', settingsRouter);

app.use(errorHandler);

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📦 Using MongoDB database`);
  });
}

export default app;
