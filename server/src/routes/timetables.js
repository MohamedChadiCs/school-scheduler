import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const timetablesRouter = Router();
timetablesRouter.use(authenticate);

// ── GET /api/timetables ───────────────────────────────────────────────────────
timetablesRouter.get('/', async (req, res, next) => {
  try {
    res.json(await db.timetable.findMany());
  } catch (e) { next(e); }
});

// ── GET /api/timetables/:id ───────────────────────────────────────────────────
timetablesRouter.get('/:id', async (req, res, next) => {
  try {
    const tt = await db.timetable.findUnique({
      where: { id: req.params.id },
      include: { entries: { include: { teacher: true, activity: true, group: true, classroom: true } } },
    });
    if (!tt) return res.status(404).json({ error: 'Not found' });
    res.json(tt);
  } catch (e) { next(e); }
});

// ── POST /api/timetables ──────────────────────────────────────────────────────
timetablesRouter.post('/', async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const tt = await db.timetable.create({ data: { name, description } });
    res.status(201).json(tt);
  } catch (e) { next(e); }
});

// ── PUT /api/timetables/:id ───────────────────────────────────────────────────
timetablesRouter.put('/:id', async (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;
    const tt = await db.timetable.update({
      where: { id: req.params.id },
      data: { name, description, isActive },
    });
    res.json(tt);
  } catch (e) { next(e); }
});

// ── POST /api/timetables/:id/duplicate ───────────────────────────────────────
timetablesRouter.post('/:id/duplicate', async (req, res, next) => {
  try {
    const source = await db.timetable.findUnique({
      where: { id: req.params.id },
      include: { entries: true },
    });
    if (!source) return res.status(404).json({ error: 'Not found' });
    const copy = await db.timetable.create({
      data: {
        name: `${source.name} (copy)`,
        description: source.description,
        entries: {
          create: source.entries.map(e => ({
            teacherId: e.teacherId, activityId: e.activityId,
            groupId: e.groupId, classroomId: e.classroomId,
            dayOfWeek: e.dayOfWeek, slotIndex: e.slotIndex,
            startTime: e.startTime, endTime: e.endTime, status: e.status,
          })),
        },
      },
    });
    res.status(201).json(copy);
  } catch (e) { next(e); }
});

// ── DELETE /api/timetables/:id ────────────────────────────────────────────────
timetablesRouter.delete('/:id', async (req, res, next) => {
  try {
    await db.timetable.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

// ── POST /api/timetables/:id/email-teachers ───────────────────────────────────
timetablesRouter.post('/:id/email-teachers', async (req, res, next) => {
  try {
    const { customMessage } = req.body;
    const { id } = req.params;

    const timetable = await db.timetable.findUnique({
      where: { id },
      include: { entries: true },
    });
    if (!timetable) return res.status(404).json({ error: 'Timetable not found' });

    const settings = await db.settings.get();
    const missing = ['smtpHost', 'smtpUser', 'smtpPass', 'senderEmail'].filter(k => !settings[k]);
    if (missing.length > 0) {
      return res.status(400).json({
        error: `SMTP not fully configured. Missing: ${missing.join(', ')}. Please update Settings.`,
      });
    }

    const [teachers, activities, groups, classrooms] = await Promise.all([
      db.teacher.findMany(),
      db.activity.findMany(),
      db.group.findMany(),
      db.classroom.findMany(),
    ]);
    const entries = timetable.entries || [];

    const { sendScheduleEmails } = await import('../services/emailService.js');
    const result = await sendScheduleEmails({
      settings, timetable, entries, teachers, activities, groups, classrooms,
      customMessage: customMessage || '',
    });

    res.json(result);
  } catch (e) { next(e); }
});

// ── POST /api/timetables/forward-emails ───────────────────────────────────────
timetablesRouter.post('/forward-emails', async (req, res, next) => {
  try {
    const { timetableIds, headTeacherIds, recipientTeacherIds, emailType, customMessage, emailTheme, pdfTheme } = req.body;
    if (!Array.isArray(timetableIds) || timetableIds.length === 0) {
      return res.status(400).json({ error: 'At least one timetableId is required' });
    }

    const settings = await db.settings.get();
    const missing = ['smtpHost', 'smtpUser', 'smtpPass', 'senderEmail'].filter(k => !settings[k]);
    if (missing.length > 0) {
      return res.status(400).json({
        error: `SMTP not fully configured. Missing: ${missing.join(', ')}. Please update Settings.`,
      });
    }

    // Fetch all static database records
    const [teachers, activities, groups, classrooms] = await Promise.all([
      db.teacher.findMany(),
      db.activity.findMany(),
      db.group.findMany(),
      db.classroom.findMany(),
    ]);

    // Fetch all timetables and their entries
    const timetables = [];
    for (const ttId of timetableIds) {
      const tt = await db.timetable.findUnique({
        where: { id: ttId },
        include: { entries: true },
      });
      if (tt) {
        timetables.push(tt);
      }
    }

    if (timetables.length === 0) {
      return res.status(404).json({ error: 'No valid timetables found' });
    }

    const { sendForwardingEmails } = await import('../services/emailService.js');
    const result = await sendForwardingEmails({
      settings,
      timetables,
      teachers,
      activities,
      groups,
      classrooms,
      customMessage: customMessage || '',
      headTeacherIds: headTeacherIds || [],
      recipientTeacherIds: recipientTeacherIds || null,
      emailType: emailType || 'schedule',
      emailTheme: emailTheme || 'glassy-dark',
      pdfTheme: pdfTheme || 'classic',
    });

    res.json(result);
  } catch (e) { next(e); }
});
