import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const teachersRouter = Router();
teachersRouter.use(authenticate);

teachersRouter.get('/', (req, res, next) => {
  try {
    const teachers = db.teacher.findMany({ include: { activities: { include: { activity: true } }, availability: true } });
    res.json(teachers);
  } catch (e) { next(e); }
});

teachersRouter.get('/:id', (req, res, next) => {
  try {
    const teacher = db.teacher.findUnique({ where: { id: req.params.id }, include: { activities: { include: { activity: true } }, availability: true } });
    if (!teacher) return res.status(404).json({ error: 'Not found' });
    res.json(teacher);
  } catch (e) { next(e); }
});

teachersRouter.post('/', (req, res, next) => {
  try {
    const { name, email, phone, maxHoursPerDay, maxHoursPerWeek, activityIds, availableDays } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'Name and email required' });
    const teacher = db.teacher.create({ data: { name, email, phone, maxHoursPerDay: maxHoursPerDay || 6, maxHoursPerWeek: maxHoursPerWeek || 24 } });
    if (activityIds?.length) {
      db.teacherActivity.createMany({ data: activityIds.map(id => ({ teacherId: teacher.id, activityId: id })) });
    }
    const days = availableDays || [2,3,4,5,6];
    for (let d = 0; d < 7; d++) {
      db.teacherAvailability.upsert({ where: { teacherId_dayOfWeek: { teacherId: teacher.id, dayOfWeek: d } }, create: { teacherId: teacher.id, dayOfWeek: d, available: days.includes(d) }, update: { available: days.includes(d) } });
    }
    const full = db.teacher.findUnique({ where: { id: teacher.id }, include: { activities: { include: { activity: true } }, availability: true } });
    res.status(201).json(full);
  } catch (e) { next(e); }
});

teachersRouter.put('/:id', (req, res, next) => {
  try {
    const { name, email, phone, maxHoursPerDay, maxHoursPerWeek, activityIds, availableDays } = req.body;
    db.teacherActivity.deleteMany({ where: { teacherId: req.params.id } });
    db.teacherAvailability.deleteMany({ where: { teacherId: req.params.id } });
    db.teacher.update({ where: { id: req.params.id }, data: { name, email, phone, maxHoursPerDay: maxHoursPerDay || 6, maxHoursPerWeek: maxHoursPerWeek || 24 } });
    if (activityIds?.length) {
      db.teacherActivity.createMany({ data: activityIds.map(id => ({ teacherId: req.params.id, activityId: id })) });
    }
    const days = availableDays || [2,3,4,5,6];
    for (let d = 0; d < 7; d++) {
      db.teacherAvailability.upsert({ where: { teacherId_dayOfWeek: { teacherId: req.params.id, dayOfWeek: d } }, create: { teacherId: req.params.id, dayOfWeek: d, available: days.includes(d) }, update: { available: days.includes(d) } });
    }
    const full = db.teacher.findUnique({ where: { id: req.params.id }, include: { activities: { include: { activity: true } }, availability: true } });
    res.json(full);
  } catch (e) { next(e); }
});

teachersRouter.delete('/:id', (req, res, next) => {
  try {
    db.scheduleEntry.deleteMany({ where: { teacherId: req.params.id } });
    db.teacher.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
