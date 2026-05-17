import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const activitiesRouter = Router();
activitiesRouter.use(authenticate);

activitiesRouter.get('/', (req, res, next) => {
  try {
    const acts = db.activity.findMany({ include: { teachers: { include: { teacher: true } } } });
    res.json(acts);
  } catch (e) { next(e); }
});

activitiesRouter.get('/:id', (req, res, next) => {
  try {
    const a = db.activity.findUnique({ where: { id: req.params.id }, include: { teachers: { include: { teacher: true } } } });
    if (!a) return res.status(404).json({ error: 'Not found' });
    res.json(a);
  } catch (e) { next(e); }
});

activitiesRouter.post('/', (req, res, next) => {
  try {
    const { name, color, durationMinutes, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const a = db.activity.create({ data: { name, color: color || '#6366f1', durationMinutes: durationMinutes || 60, description } });
    res.status(201).json(a);
  } catch (e) { next(e); }
});

activitiesRouter.put('/:id', (req, res, next) => {
  try {
    const { name, color, durationMinutes, description } = req.body;
    const a = db.activity.update({ where: { id: req.params.id }, data: { name, color, durationMinutes, description } });
    res.json(a);
  } catch (e) { next(e); }
});

activitiesRouter.delete('/:id', (req, res, next) => {
  try {
    db.weeklyRequirement.deleteMany({ where: { activityId: req.params.id } });
    db.scheduleEntry.deleteMany({ where: { activityId: req.params.id } }); // remove schedule entries
    db.activity.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
