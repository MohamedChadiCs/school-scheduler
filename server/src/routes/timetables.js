import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const timetablesRouter = Router();
timetablesRouter.use(authenticate);

timetablesRouter.get('/', (req, res, next) => {
  try {
    res.json(db.timetable.findMany());
  } catch (e) { next(e); }
});

timetablesRouter.get('/:id', (req, res, next) => {
  try {
    const tt = db.timetable.findUnique({
      where: { id: req.params.id },
      include: { entries: { include: { teacher: true, activity: true, group: true, classroom: true } } },
    });
    if (!tt) return res.status(404).json({ error: 'Not found' });
    res.json(tt);
  } catch (e) { next(e); }
});

timetablesRouter.post('/', (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const tt = db.timetable.create({ data: { name, description } });
    res.status(201).json(tt);
  } catch (e) { next(e); }
});

timetablesRouter.put('/:id', (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;
    const tt = db.timetable.update({ where: { id: req.params.id }, data: { name, description, isActive } });
    res.json(tt);
  } catch (e) { next(e); }
});

timetablesRouter.post('/:id/duplicate', (req, res, next) => {
  try {
    const source = db.timetable.findUnique({
      where: { id: req.params.id },
      include: { entries: true },
    });
    if (!source) return res.status(404).json({ error: 'Not found' });
    const copy = db.timetable.create({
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

timetablesRouter.delete('/:id', (req, res, next) => {
  try {
    db.timetable.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
