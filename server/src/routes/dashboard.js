import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { detectConflicts, ALL_DAYS } from '../services/scheduler.js';

export const dashboardRouter = Router();
dashboardRouter.use(authenticate);

dashboardRouter.get('/stats', async (req, res, next) => {
  try {
    const teachers = db.teacher.count();
    const activities = db.activity.count();
    const groups = db.group.count();
    const classrooms = db.classroom.count();
    const rules = db.rule.findMany();
    const timetables = db.timetable.count();
    const scheduleEntries = db.scheduleEntry.count();
    const activeRules = rules.filter(r => r.enabled).length;

    let conflictsCount = 0;
    const tts = db.timetable.findMany();
    const latestTT = tts[0];
    if (latestTT) {
      const conflicts = await detectConflicts(latestTT.id);
      conflictsCount = conflicts.length;
    }

    const recentEntries = db.scheduleEntry.findMany({ include: { teacher: true, activity: true, group: true, classroom: true } }).slice(0, 6);

    // Count by day
    const allEntries = db.scheduleEntry.findMany();
    const dayMap = {};
    for (const e of allEntries) {
      dayMap[e.dayOfWeek] = (dayMap[e.dayOfWeek] || 0) + 1;
    }
    const entriesByDay = Object.entries(dayMap).map(([d, count]) => ({ day: ALL_DAYS[d]?.slice(0,3) || `D${d}`, count }));

    // Top activities
    const actMap = {};
    for (const e of allEntries) actMap[e.activityId] = (actMap[e.activityId] || 0) + 1;
    const topActivities = Object.entries(actMap)
      .sort((a,b) => b[1]-a[1]).slice(0,6)
      .map(([actId, count]) => {
        const a = db.activity.findUnique({ where: { id: actId } });
        return { name: a?.name, color: a?.color, count };
      });

    res.json({
      stats: { teachers, activities, groups, classrooms, rules: rules.length, activeRules, timetables, scheduleEntries, conflicts: conflictsCount },
      recentEntries, entriesByDay, topActivities,
    });
  } catch (e) { next(e); }
});
