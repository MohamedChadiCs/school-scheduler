import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { generateSchedule, detectConflicts, validateSession } from '../services/scheduler.js';

export const scheduleRouter = Router();
scheduleRouter.use(authenticate);

// ── Helpers ───────────────────────────────────────────────────────────────────
function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}
function minutesToTime(mins) {
  return `${Math.floor(mins / 60).toString().padStart(2, '0')}:${(mins % 60).toString().padStart(2, '0')}`;
}
function computeEndTime(startTime, durationMinutes) {
  return minutesToTime(timeToMinutes(startTime) + durationMinutes);
}
function timeToSlotIndex(t) {
  const SLOTS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00'];
  const idx = SLOTS.indexOf(t);
  return idx >= 0 ? idx : 0;
}

// ── GET /api/schedule ─────────────────────────────────────────────────────────
scheduleRouter.get('/', async (req, res, next) => {
  try {
    const { timetableId } = req.query;
    const where = timetableId ? { timetableId } : {};
    const entries = await db.scheduleEntry.findMany({
      where,
      include: { teacher: true, activity: true, group: true, classroom: true },
    });
    res.json(entries);
  } catch (e) { next(e); }
});

// ── POST /api/schedule/generate ───────────────────────────────────────────────
scheduleRouter.post('/generate', async (req, res, next) => {
  try {
    const { timetableId, maximizeVariance, variateTeacher } = req.body;
    if (!timetableId) return res.status(400).json({ error: 'timetableId required' });
    const result = await generateSchedule(timetableId, {
      maximizeVariance: !!maximizeVariance,
      variateTeacher: !!variateTeacher,
    });
    res.json(result);
  } catch (e) { next(e); }
});

// ── GET /api/schedule/conflicts ───────────────────────────────────────────────
scheduleRouter.get('/conflicts', async (req, res, next) => {
  try {
    const { timetableId } = req.query;
    if (!timetableId) return res.status(400).json({ error: 'timetableId required' });
    const conflicts = await detectConflicts(timetableId);
    res.json(conflicts);
  } catch (e) { next(e); }
});

// ── POST /api/schedule/entries ────────────────────────────────────────────────
scheduleRouter.post('/entries', async (req, res, next) => {
  try {
    const { teacherId, activityId, groupId, classroomId, dayOfWeek, startTime, timetableId } = req.body;
    if (!teacherId || !activityId || !groupId || !classroomId || dayOfWeek === undefined || !startTime) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const activity = await db.activity.findUnique({ where: { id: activityId } });
    if (!activity) return res.status(404).json({ error: 'Activity not found' });

    const endTime = computeEndTime(startTime, activity.durationMinutes);
    const slotIndex = timeToSlotIndex(startTime);

    const validation = await validateSession({
      teacherId, activityId, groupId, classroomId, dayOfWeek, startTime, endTime, timetableId, excludeId: null,
    });
    if (!validation.valid) return res.status(422).json({ error: validation.errors.join('\n') });

    const entry = await db.scheduleEntry.create({
      data: { teacherId, activityId, groupId, classroomId, dayOfWeek, slotIndex, startTime, endTime, timetableId, status: 'scheduled' },
      include: { teacher: true, activity: true, group: true, classroom: true },
    });
    res.status(201).json(entry);
  } catch (e) { next(e); }
});

// ── PUT /api/schedule/entries/:id ─────────────────────────────────────────────
scheduleRouter.put('/entries/:id', async (req, res, next) => {
  try {
    const { teacherId, activityId, groupId, classroomId, dayOfWeek, startTime } = req.body;
    const existing = await db.scheduleEntry.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Session not found' });

    const tid  = teacherId    ?? existing.teacherId;
    const aid  = activityId   ?? existing.activityId;
    const gid  = groupId      ?? existing.groupId;
    const cid  = classroomId  ?? existing.classroomId;
    const day  = dayOfWeek    ?? existing.dayOfWeek;
    const sTime = startTime   ?? existing.startTime;

    const activity = await db.activity.findUnique({ where: { id: aid } });
    if (!activity) return res.status(404).json({ error: 'Activity not found' });

    const endTime = computeEndTime(sTime, activity.durationMinutes);
    const slotIndex = timeToSlotIndex(sTime);

    const validation = await validateSession({
      teacherId: tid, activityId: aid, groupId: gid, classroomId: cid,
      dayOfWeek: day, startTime: sTime, endTime,
      timetableId: existing.timetableId, excludeId: req.params.id,
    });
    if (!validation.valid) return res.status(422).json({ error: validation.errors.join('\n') });

    const entry = await db.scheduleEntry.update({
      where: { id: req.params.id },
      data: { teacherId: tid, activityId: aid, groupId: gid, classroomId: cid, dayOfWeek: day, slotIndex, startTime: sTime, endTime },
      include: { teacher: true, activity: true, group: true, classroom: true },
    });
    res.json(entry);
  } catch (e) { next(e); }
});

// ── DELETE /api/schedule/entries/:id ─────────────────────────────────────────
scheduleRouter.delete('/entries/:id', async (req, res, next) => {
  try {
    await db.scheduleEntry.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

// ── DELETE /api/schedule/timetable/:timetableId ───────────────────────────────
scheduleRouter.delete('/timetable/:timetableId', async (req, res, next) => {
  try {
    await db.scheduleEntry.deleteMany({ where: { timetableId: req.params.timetableId } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

