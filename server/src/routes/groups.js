import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const groupsRouter = Router();
groupsRouter.use(authenticate);

groupsRouter.get('/', (req, res, next) => {
  try {
    const groups = db.group.findMany({ include: { weeklyRequirements: { include: { activity: true } } } });
    res.json(groups);
  } catch (e) { next(e); }
});

groupsRouter.get('/:id', (req, res, next) => {
  try {
    const group = db.group.findUnique({ where: { id: req.params.id }, include: { weeklyRequirements: { include: { activity: true } }, scheduleEntries: { include: { teacher: true, activity: true, classroom: true } } } });
    if (!group) return res.status(404).json({ error: 'Not found' });
    res.json(group);
  } catch (e) { next(e); }
});

groupsRouter.post('/', (req, res, next) => {
  try {
    const { name, level, studentCount, allowedDays, allowedStart, allowedEnd, weeklyHoursLimit, weeklyRequirements } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const group = db.group.create({
      data: {
        name, level: level || '', studentCount: studentCount || 30,
        allowedDays: allowedDays || [2,3,4,5,6],
        allowedStart: allowedStart || '08:00',
        allowedEnd: allowedEnd || '17:00',
        weeklyHoursLimit: weeklyHoursLimit || 40,
        weeklyRequirements: weeklyRequirements?.length ? { create: weeklyRequirements.map(r => ({ activityId: r.activityId, sessionsPerWeek: r.sessionsPerWeek })) } : undefined,
      },
      include: { weeklyRequirements: { include: { activity: true } } },
    });
    res.status(201).json(group);
  } catch (e) { next(e); }
});

groupsRouter.put('/:id', (req, res, next) => {
  try {
    const { name, level, studentCount, allowedDays, allowedStart, allowedEnd, weeklyHoursLimit, weeklyRequirements } = req.body;
    db.weeklyRequirement.deleteMany({ where: { groupId: req.params.id } });
    const group = db.group.update({
      where: { id: req.params.id },
      data: {
        name, level, studentCount,
        allowedDays: allowedDays || [2,3,4,5,6],
        allowedStart: allowedStart || '08:00',
        allowedEnd: allowedEnd || '17:00',
        weeklyHoursLimit: weeklyHoursLimit || 40,
        weeklyRequirements: weeklyRequirements?.length ? { create: weeklyRequirements.map(r => ({ activityId: r.activityId, sessionsPerWeek: r.sessionsPerWeek })) } : undefined,
      },
      include: { weeklyRequirements: { include: { activity: true } } },
    });
    res.json(group);
  } catch (e) { next(e); }
});

groupsRouter.delete('/:id', (req, res, next) => {
  try {
    db.scheduleEntry.deleteMany({ where: { groupId: req.params.id } });
    db.group.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
