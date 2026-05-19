import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

export const classroomsRouter = Router();
classroomsRouter.use(authenticate);

// ── GET /api/classrooms ───────────────────────────────────────────────────────
classroomsRouter.get('/', async (req, res, next) => {
  try {
    res.json(await db.classroom.findMany());
  } catch (e) { next(e); }
});

// ── GET /api/classrooms/:id ───────────────────────────────────────────────────
classroomsRouter.get('/:id', async (req, res, next) => {
  try {
    const r = await db.classroom.findUnique({ where: { id: req.params.id } });
    if (!r) return res.status(404).json({ error: 'Not found' });
    res.json(r);
  } catch (e) { next(e); }
});

// ── POST /api/classrooms ──────────────────────────────────────────────────────
classroomsRouter.post('/', async (req, res, next) => {
  try {
    const { name, capacity, building, floor } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const room = await db.classroom.create({
      data: { name, capacity: capacity || 30, building, floor },
    });
    res.status(201).json(room);
  } catch (e) { next(e); }
});

// ── PUT /api/classrooms/:id ───────────────────────────────────────────────────
classroomsRouter.put('/:id', async (req, res, next) => {
  try {
    const { name, capacity, building, floor } = req.body;
    const room = await db.classroom.update({
      where: { id: req.params.id },
      data: { name, capacity, building, floor },
    });
    res.json(room);
  } catch (e) { next(e); }
});

// ── DELETE /api/classrooms/:id ────────────────────────────────────────────────
classroomsRouter.delete('/:id', async (req, res, next) => {
  try {
    await db.classroom.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});
