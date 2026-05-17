import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const classroomsRouter = Router();
classroomsRouter.use(authenticate);

classroomsRouter.get('/', (req, res, next) => {
  try { res.json(db.classroom.findMany()); } catch (e) { next(e); }
});

classroomsRouter.get('/:id', (req, res, next) => {
  try {
    const r = db.classroom.findUnique({ where: { id: req.params.id } });
    if (!r) return res.status(404).json({ error: 'Not found' });
    res.json(r);
  } catch (e) { next(e); }
});

classroomsRouter.post('/', (req, res, next) => {
  try {
    const { name, capacity, building, floor } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    res.status(201).json(db.classroom.create({ data: { name, capacity: capacity || 30, building, floor } }));
  } catch (e) { next(e); }
});

classroomsRouter.put('/:id', (req, res, next) => {
  try {
    const { name, capacity, building, floor } = req.body;
    res.json(db.classroom.update({ where: { id: req.params.id }, data: { name, capacity, building, floor } }));
  } catch (e) { next(e); }
});

classroomsRouter.delete('/:id', (req, res, next) => {
  try {
    db.classroom.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
