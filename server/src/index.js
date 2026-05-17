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
import { errorHandler } from './middleware/errorHandler.js';
import { seedIfEmpty } from './seed.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(morgan('dev'));
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/teachers', teachersRouter);
app.use('/api/activities', activitiesRouter);
app.use('/api/groups', groupsRouter);
app.use('/api/classrooms', classroomsRouter);
app.use('/api/schedule', scheduleRouter);
app.use('/api/timetables', timetablesRouter);
app.use('/api/rules', rulesRouter);
app.use('/api/dashboard', dashboardRouter);

app.use(errorHandler);

async function start() {
  await initDb();
  await seedIfEmpty();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📦 Using embedded SQLite database`);
  });
}

start().catch(console.error);
