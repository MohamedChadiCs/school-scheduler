import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const groupsRouter = Router();
groupsRouter.use(authenticate);

// ── GET /api/groups ───────────────────────────────────────────────────────────
groupsRouter.get('/', async (req, res, next) => {
  try {
    const groups = await db.group.findMany({
      include: { weeklyRequirements: { include: { activity: true } } },
    });
    res.json(groups);
  } catch (e) { next(e); }
});

// ── GET /api/groups/:id ───────────────────────────────────────────────────────
groupsRouter.get('/:id', async (req, res, next) => {
  try {
    const group = await db.group.findUnique({
      where: { id: req.params.id },
      include: {
        weeklyRequirements: { include: { activity: true } },
        scheduleEntries: { include: { teacher: true, activity: true, classroom: true } },
      },
    });
    if (!group) return res.status(404).json({ error: 'Not found' });
    res.json(group);
  } catch (e) { next(e); }
});

// ── POST /api/groups ──────────────────────────────────────────────────────────
groupsRouter.post('/', async (req, res, next) => {
  try {
    const { name, level, studentCount, allowedDays, allowedStart, allowedEnd, weeklyHoursLimit, weeklyRequirements, mainTeacherId, mainSessionHours, courseId, category } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const group = await db.group.create({
      data: {
        name, level: level || '', studentCount: studentCount || 30,
        allowedDays: allowedDays || [2,3,4,5,6],
        allowedStart: allowedStart || '08:00',
        allowedEnd: allowedEnd || '17:00',
        weeklyHoursLimit: weeklyHoursLimit || 40,
        mainTeacherId: mainTeacherId || null,
        mainSessionHours: mainSessionHours || 0,
        courseId: courseId || null,
        category: category || 'kids',
        weeklyRequirements: weeklyRequirements?.length
          ? { create: weeklyRequirements.map(r => ({ activityId: r.activityId, sessionsPerWeek: r.sessionsPerWeek })) }
          : undefined,
      },
      include: { weeklyRequirements: { include: { activity: true } } },
    });
    res.status(201).json(group);
  } catch (e) { next(e); }
});

// ── PUT /api/groups/:id ───────────────────────────────────────────────────────
groupsRouter.put('/:id', async (req, res, next) => {
  try {
    const { name, level, studentCount, allowedDays, allowedStart, allowedEnd, weeklyHoursLimit, weeklyRequirements, mainTeacherId, mainSessionHours, courseId, category } = req.body;
    await db.weeklyRequirement.deleteMany({ where: { groupId: req.params.id } });
    const group = await db.group.update({
      where: { id: req.params.id },
      data: {
        name, level, studentCount,
        allowedDays: allowedDays || [2,3,4,5,6],
        allowedStart: allowedStart || '08:00',
        allowedEnd: allowedEnd || '17:00',
        weeklyHoursLimit: weeklyHoursLimit || 40,
        mainTeacherId: mainTeacherId || null,
        mainSessionHours: mainSessionHours || 0,
        courseId: courseId || null,
        category: category || 'kids',
        weeklyRequirements: weeklyRequirements?.length
          ? { create: weeklyRequirements.map(r => ({ activityId: r.activityId, sessionsPerWeek: r.sessionsPerWeek })) }
          : undefined,
      },
      include: { weeklyRequirements: { include: { activity: true } } },
    });
    res.json(group);
  } catch (e) { next(e); }
});

// ── DELETE /api/groups/:id ────────────────────────────────────────────────────
groupsRouter.delete('/:id', async (req, res, next) => {
  try {
    await db.scheduleEntry.deleteMany({ where: { groupId: req.params.id } });
    await db.group.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
