import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const activitiesRouter = Router();
activitiesRouter.use(authenticate);

// ── GET /api/activities ───────────────────────────────────────────────────────
activitiesRouter.get('/', async (req, res, next) => {
  try {
    const acts = await db.activity.findMany({
      include: { teachers: { include: { teacher: true } } },
    });
    res.json(acts);
  } catch (e) { next(e); }
});

// ── GET /api/activities/:id ───────────────────────────────────────────────────
activitiesRouter.get('/:id', async (req, res, next) => {
  try {
    const a = await db.activity.findUnique({
      where: { id: req.params.id },
      include: { teachers: { include: { teacher: true } } },
    });
    if (!a) return res.status(404).json({ error: 'Not found' });
    res.json(a);
  } catch (e) { next(e); }
});

// ── POST /api/activities ──────────────────────────────────────────────────────
activitiesRouter.post('/', async (req, res, next) => {
  try {
    const { name, color, durationMinutes, description, courseId } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const a = await db.activity.create({
      data: { name, color: color || '#6366f1', durationMinutes: durationMinutes || 60, description, courseId: courseId || null },
    });
    res.status(201).json(a);
  } catch (e) { next(e); }
});

// ── PUT /api/activities/:id ───────────────────────────────────────────────────
activitiesRouter.put('/:id', async (req, res, next) => {
  try {
    const { name, color, durationMinutes, description, courseId } = req.body;
    const a = await db.activity.update({
      where: { id: req.params.id },
      data: { name, color, durationMinutes, description, courseId: courseId || null },
    });
    res.json(a);
  } catch (e) { next(e); }
});

// ── DELETE /api/activities/:id ────────────────────────────────────────────────
activitiesRouter.delete('/:id', async (req, res, next) => {
  try {
    await db.weeklyRequirement.deleteMany({ where: { activityId: req.params.id } });
    await db.scheduleEntry.deleteMany({ where: { activityId: req.params.id } });
    await db.activity.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
