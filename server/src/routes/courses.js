import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const coursesRouter = Router();
coursesRouter.use(authenticate);

coursesRouter.get('/', (req, res, next) => {
  try {
    const courses = db.course.findMany();
    res.json(courses);
  } catch (e) { next(e); }
});

coursesRouter.get('/:id', (req, res, next) => {
  try {
    const course = db.course.findUnique({ where: { id: req.params.id } });
    if (!course) return res.status(404).json({ error: 'Not found' });
    res.json(course);
  } catch (e) { next(e); }
});

coursesRouter.post('/', (req, res, next) => {
  try {
    const { name, color, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const course = db.course.create({ data: { name, color: color || '#ec4899', description } });
    res.status(201).json(course);
  } catch (e) { next(e); }
});

coursesRouter.put('/:id', (req, res, next) => {
  try {
    const { name, color, description } = req.body;
    const course = db.course.update({ where: { id: req.params.id }, data: { name, color: color || '#ec4899', description } });
    if (!course) return res.status(404).json({ error: 'Not found' });
    res.json(course);
  } catch (e) { next(e); }
});

coursesRouter.delete('/:id', (req, res, next) => {
  try {
    db.course.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
