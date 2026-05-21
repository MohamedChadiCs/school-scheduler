import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const teachersRouter = Router();
teachersRouter.use(authenticate);

// ── GET /api/teachers ─────────────────────────────────────────────────────────
teachersRouter.get('/', async (req, res, next) => {
  try {
    const teachers = await db.teacher.findMany({
      include: { activities: { include: { activity: true } }, availability: true },
    });
    res.json(teachers);
  } catch (e) { next(e); }
});

// ── GET /api/teachers/:id ─────────────────────────────────────────────────────
teachersRouter.get('/:id', async (req, res, next) => {
  try {
    const teacher = await db.teacher.findUnique({
      where: { id: req.params.id },
      include: { activities: { include: { activity: true } }, availability: true },
    });
    if (!teacher) return res.status(404).json({ error: 'Not found' });
    res.json(teacher);
  } catch (e) { next(e); }
});

// ── POST /api/teachers ────────────────────────────────────────────────────────
teachersRouter.post('/', async (req, res, next) => {
  try {
    const { name, email, phone, color, maxHoursPerDay, maxHoursPerWeek, activityIds, availableDays, courseId, isHeadTeacher } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const days = availableDays || [2,3,4,5,6];
    const teacher = await db.teacher.create({
      data: {
        name, email, phone,
        color: color || '#10b981',
        maxHoursPerDay: maxHoursPerDay || 6,
        maxHoursPerWeek: maxHoursPerWeek || 24,
        availableDays: days.map(Number),
        courseId: courseId || null,
        isHeadTeacher: !!isHeadTeacher,
      },
    });
    if (activityIds?.length) {
      await db.teacherActivity.createMany({
        data: activityIds.map(id => ({ teacherId: teacher.id, activityId: id })),
      });
    }
    const full = await db.teacher.findUnique({
      where: { id: teacher.id },
      include: { activities: { include: { activity: true } }, availability: true },
    });
    res.status(201).json(full);
  } catch (e) { next(e); }
});

// ── PUT /api/teachers/:id ─────────────────────────────────────────────────────
teachersRouter.put('/:id', async (req, res, next) => {
  try {
    const { name, email, phone, color, maxHoursPerDay, maxHoursPerWeek, activityIds, availableDays, courseId, isHeadTeacher } = req.body;
    const days = availableDays || [2,3,4,5,6];
    await db.teacherActivity.deleteMany({ where: { teacherId: req.params.id } });
    await db.teacher.update({
      where: { id: req.params.id },
      data: {
        name, email, phone,
        color: color || '#10b981',
        maxHoursPerDay: maxHoursPerDay || 6,
        maxHoursPerWeek: maxHoursPerWeek || 24,
        availableDays: days.map(Number),
        courseId: courseId || null,
        isHeadTeacher: isHeadTeacher !== undefined ? !!isHeadTeacher : undefined,
      },
    });
    if (activityIds?.length) {
      await db.teacherActivity.createMany({
        data: activityIds.map(id => ({ teacherId: req.params.id, activityId: id })),
      });
    }
    const full = await db.teacher.findUnique({
      where: { id: req.params.id },
      include: { activities: { include: { activity: true } }, availability: true },
    });
    res.json(full);
  } catch (e) { next(e); }
});

// ── POST /api/teachers/bulk-head-teachers ────────────────────────────────────
teachersRouter.post('/bulk-head-teachers', async (req, res, next) => {
  try {
    const { headTeacherIds } = req.body;
    if (!Array.isArray(headTeacherIds)) {
      return res.status(400).json({ error: 'headTeacherIds must be an array' });
    }
    const teachers = await db.teacher.findMany();
    for (const t of teachers) {
      const isHead = headTeacherIds.includes(t.id);
      if (t.isHeadTeacher !== isHead) {
        await db.teacher.update({
          where: { id: t.id },
          data: { isHeadTeacher: isHead }
        });
      }
    }
    res.json({ success: true });
  } catch (e) { next(e); }
});

// ── DELETE /api/teachers/:id ──────────────────────────────────────────────────
teachersRouter.delete('/:id', async (req, res, next) => {
  try {
    await db.scheduleEntry.deleteMany({ where: { teacherId: req.params.id } });
    await db.teacher.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
