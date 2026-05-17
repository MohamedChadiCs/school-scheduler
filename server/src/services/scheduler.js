import { db as prisma } from '../db.js';

export const ALL_DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
export const TIME_SLOTS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00'];

function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}
function minutesToTime(mins) {
  return `${Math.floor(mins/60).toString().padStart(2,'0')}:${(mins%60).toString().padStart(2,'0')}`;
}
function computeEndTime(startTime, durationMinutes) {
  return minutesToTime(timeToMinutes(startTime) + durationMinutes);
}
function timesOverlap(s1, e1, s2, e2) {
  return timeToMinutes(s1) < timeToMinutes(e2) && timeToMinutes(e1) > timeToMinutes(s2);
}
function parseAllowedDays(str) {
  try { return JSON.parse(str || '[2,3,4,5,6]'); } catch { return [2,3,4,5,6]; }
}
function parseVal(v) {
  if (!v) return null;
  try { return JSON.parse(v); } catch { return null; }
}

// ── Backend validation ────────────────────────────────────────────────────────
// Returns { valid, errors[] }
export function validateSession({ teacherId, activityId, groupId, classroomId, dayOfWeek, startTime, endTime, timetableId, excludeId }) {
  const errors = [];

  // Fetch all required data
  const teacher = prisma.teacher.findUnique({ where: { id: teacherId }, include: { availability: true } });
  const activity = prisma.activity.findUnique({ where: { id: activityId } });
  const group = prisma.group.findUnique({ where: { id: groupId } });
  const classroom = prisma.classroom.findUnique({ where: { id: classroomId } });

  if (!teacher) { errors.push('Teacher not found'); }
  if (!activity) { errors.push('Activity not found'); }
  if (!group) { errors.push('Group not found'); }
  if (!classroom) { errors.push('Classroom not found'); }
  if (errors.length) return { valid: false, errors };

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);

  // ── Group study limits ────────────────────────────────────────────────────
  const allowedDays = parseAllowedDays(group.allowedDays);
  if (!allowedDays.includes(dayOfWeek)) {
    errors.push(`Group "${group.name}" does not study on ${ALL_DAYS[dayOfWeek]}`);
  }

  const groupStart = timeToMinutes(group.allowedStart || '08:00');
  const groupEnd = timeToMinutes(group.allowedEnd || '17:00');
  if (startMin < groupStart) {
    errors.push(`Session starts at ${startTime}, before group "${group.name}" window (${group.allowedStart})`);
  }
  if (endMin > groupEnd) {
    errors.push(`Session ends at ${endTime}, after group "${group.name}" window (${group.allowedEnd})`);
  }

  // ── Activity duration check ───────────────────────────────────────────────
  const expectedDuration = activity.durationMinutes;
  const actualDuration = endMin - startMin;
  if (actualDuration !== expectedDuration) {
    errors.push(`Activity "${activity.name}" requires exactly ${expectedDuration} minutes, but session is ${actualDuration} minutes`);
  }

  // ── Teacher availability ──────────────────────────────────────────────────
  const avail = teacher.availability?.find(a => a.dayOfWeek === dayOfWeek);
  if (avail && !avail.available) {
    errors.push(`Teacher "${teacher.name}" is not available on ${ALL_DAYS[dayOfWeek]}`);
  }

  // ── Classroom capacity ────────────────────────────────────────────────────
  if (classroom.capacity < group.studentCount) {
    errors.push(`Classroom "${classroom.name}" capacity (${classroom.capacity}) is less than group size (${group.studentCount})`);
  }

  // ── Existing sessions overlap check ──────────────────────────────────────
  const existingEntries = prisma.scheduleEntry.findMany({
    where: timetableId ? { timetableId } : {},
    include: { teacher: true, activity: true, group: true, classroom: true },
  }).filter(e => e.dayOfWeek === dayOfWeek && (!excludeId || e.id !== excludeId));

  for (const e of existingEntries) {
    if (!timesOverlap(startTime, endTime, e.startTime, e.endTime)) continue;

    if (e.teacherId === teacherId) {
      errors.push(`Teacher "${teacher.name}" already has "${e.activity?.name}" at ${e.startTime}–${e.endTime} on ${ALL_DAYS[dayOfWeek]}`);
    }
    if (e.classroomId === classroomId) {
      errors.push(`Classroom "${classroom.name}" is occupied by "${e.activity?.name}" (${e.group?.name}) at ${e.startTime}–${e.endTime} on ${ALL_DAYS[dayOfWeek]}`);
    }
    if (e.groupId === groupId) {
      errors.push(`Group "${group.name}" already has "${e.activity?.name}" at ${e.startTime}–${e.endTime} on ${ALL_DAYS[dayOfWeek]}`);
    }
  }

  // ── Weekly hours limit for the group ─────────────────────────────────────
  if (timetableId) {
    const weekEntries = prisma.scheduleEntry.findMany({ where: { timetableId, groupId } })
      .filter(e => !excludeId || e.id !== excludeId);
    const existingWeeklyMinutes = weekEntries.reduce((sum, e) => sum + timeToMinutes(e.endTime) - timeToMinutes(e.startTime), 0);
    const newSessionMinutes = endMin - startMin;
    const totalMinutes = existingWeeklyMinutes + newSessionMinutes;
    const limitMinutes = (group.weeklyHoursLimit || 40) * 60;
    if (totalMinutes > limitMinutes) {
      const totalHours = (totalMinutes / 60).toFixed(1);
      const limitHours = group.weeklyHoursLimit || 40;
      errors.push(`Group "${group.name}" weekly limit is ${limitHours}h — adding this session would reach ${totalHours}h`);
    }
  }

  return { valid: errors.length === 0, errors };
}

// ── Auto-schedule generator ───────────────────────────────────────────────────
export async function generateSchedule(timetableId) {
  const groups = prisma.group.findMany({ include: { weeklyRequirements: { include: { activity: true } } } });
  const teachers = prisma.teacher.findMany({ include: { activities: { include: { activity: true } }, availability: true } });
  const classrooms = prisma.classroom.findMany();
  const rules = prisma.rule.findMany({ where: { enabled: true }, include: { blocks: true } });

  prisma.scheduleEntry.deleteMany({ where: { timetableId } });

  const schedule = [];
  const conflicts = [];
  const teacherDayCount = {};
  const hardRules = rules.filter(r => r.ruleType === 'hard');
  const softRules = rules.filter(r => r.ruleType === 'soft');

  // Track occupied time ranges per resource
  const occupiedRanges = {}; // key -> [{start, end}]
  function isRangeOccupied(key, startMin, endMin) {
    return (occupiedRanges[key] || []).some(r => startMin < r.end && endMin > r.start);
  }
  function markOccupied(key, startMin, endMin) {
    if (!occupiedRanges[key]) occupiedRanges[key] = [];
    occupiedRanges[key].push({ start: startMin, end: endMin });
  }

  function isTeacherBlockedOnDay(teacherId, dayIdx) {
    return hardRules.some(r => {
      const bs = r.blocks;
      return bs.some(b => b.blockKind === 'if_teacher' && parseVal(b.value)?.teacherId === teacherId)
          && bs.some(b => b.blockKind === 'if_day' && parseVal(b.value)?.dayOfWeek === dayIdx)
          && bs.some(b => b.blockKind === 'cannot_schedule');
    });
  }

  for (const group of groups) {
    const allowedDays = parseAllowedDays(group.allowedDays);
    const groupStartMin = timeToMinutes(group.allowedStart || '08:00');
    const groupEndMin = timeToMinutes(group.allowedEnd || '17:00');
    const weeklyLimitMins = (group.weeklyHoursLimit || 40) * 60;
    let groupWeeklyMins = 0;

    for (const req of group.weeklyRequirements) {
      let scheduled = 0;
      const needed = req.sessionsPerWeek;
      const act = req.activity;
      if (!act) continue;

      const durationMins = act.durationMinutes || 60;

      const capableTeachers = teachers.filter(t =>
        t.activities.some(ta => ta.activityId === act.id)
      );

      if (!capableTeachers.length) {
        conflicts.push({ type: 'no_teacher', message: `No teacher for "${act.name}" (${group.name})` });
        continue;
      }

      outer:
      for (const dayIdx of allowedDays) {
        if (scheduled >= needed) break;

        // Try all valid start times within group window for this day
        for (let startMins = groupStartMin; startMins + durationMins <= groupEndMin; startMins += 30) {
          if (scheduled >= needed) break outer;
          const endMins = startMins + durationMins;

          // Check group weekly limit
          if (groupWeeklyMins + durationMins > weeklyLimitMins) break outer;

          // Check group not occupied
          const gKey = `G${group.id}-${dayIdx}`;
          if (isRangeOccupied(gKey, startMins, endMins)) continue;

          const sTime = minutesToTime(startMins);
          const eTime = minutesToTime(endMins);

          for (const teacher of capableTeachers) {
            if (scheduled >= needed) break;

            const avail = teacher.availability?.find(a => a.dayOfWeek === dayIdx);
            if (avail && !avail.available) continue;
            if (isTeacherBlockedOnDay(teacher.id, dayIdx)) continue;

            const tdKey = `T${teacher.id}-${dayIdx}`;
            if (isRangeOccupied(tdKey, startMins, endMins)) continue;

            // Find available classroom
            const room = classrooms.find(c => {
              if (c.capacity < group.studentCount) return false;
              return !isRangeOccupied(`R${c.id}-${dayIdx}`, startMins, endMins);
            });
            if (!room) continue;

            // All checks passed — book it
            markOccupied(gKey, startMins, endMins);
            markOccupied(tdKey, startMins, endMins);
            markOccupied(`R${room.id}-${dayIdx}`, startMins, endMins);
            groupWeeklyMins += durationMins;
            teacherDayCount[tdKey] = (teacherDayCount[tdKey] || 0) + 1;

            schedule.push({
              teacherId: teacher.id, activityId: act.id,
              groupId: group.id, classroomId: room.id,
              dayOfWeek: dayIdx, slotIndex: TIME_SLOTS.indexOf(sTime) >= 0 ? TIME_SLOTS.indexOf(sTime) : 0,
              startTime: sTime, endTime: eTime,
              timetableId, status: 'scheduled',
            });
            scheduled++;
            break;
          }
        }
      }

      if (scheduled < needed) {
        conflicts.push({
          type: 'unmet_requirement',
          message: `${group.name}: only ${scheduled}/${needed} "${act.name}" sessions scheduled`,
          scheduled, needed, groupId: group.id, activityId: act.id,
        });
      }
    }
  }

  if (schedule.length > 0) {
    prisma.scheduleEntry.createMany({ data: schedule });
  }
  return { schedule, conflicts, stats: { total: schedule.length, conflicts: conflicts.length } };
}

// ── Conflict detector ─────────────────────────────────────────────────────────
export async function detectConflicts(timetableId) {
  const entries = prisma.scheduleEntry.findMany({
    where: { timetableId },
    include: { teacher: true, activity: true, group: true, classroom: true },
  });

  const conflicts = [];

  // Check overlapping sessions by resource
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i], b = entries[j];
      if (a.dayOfWeek !== b.dayOfWeek) continue;
      if (!timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue;

      const day = ALL_DAYS[a.dayOfWeek];
      if (a.teacherId === b.teacherId) {
        conflicts.push({ type: 'teacher_conflict', message: `Teacher "${a.teacher?.name}" double-booked on ${day} at ${a.startTime}–${a.endTime} and ${b.startTime}–${b.endTime}` });
      }
      if (a.groupId === b.groupId) {
        conflicts.push({ type: 'group_conflict', message: `Group "${a.group?.name}" double-booked on ${day} at ${a.startTime}–${a.endTime} and ${b.startTime}–${b.endTime}` });
      }
      if (a.classroomId === b.classroomId) {
        conflicts.push({ type: 'classroom_conflict', message: `Room "${a.classroom?.name}" double-booked on ${day} at ${a.startTime}–${a.endTime} and ${b.startTime}–${b.endTime}` });
      }
    }
  }

  // Capacity
  for (const e of entries) {
    if (e.classroom?.capacity < e.group?.studentCount) {
      conflicts.push({ type: 'capacity_exceeded', message: `Room "${e.classroom?.name}" (cap ${e.classroom?.capacity}) too small for "${e.group?.name}" (${e.group?.studentCount} students)` });
    }
  }

  // Group study limits
  const groups = prisma.group.findMany({ include: { weeklyRequirements: { include: { activity: true } } } });
  for (const group of groups) {
    // Weekly hours check
    const groupEntries = entries.filter(e => e.groupId === group.id);
    const totalMins = groupEntries.reduce((sum, e) => sum + timeToMinutes(e.endTime) - timeToMinutes(e.startTime), 0);
    const limitMins = (group.weeklyHoursLimit || 40) * 60;
    if (totalMins > limitMins) {
      conflicts.push({ type: 'weekly_hours_exceeded', message: `Group "${group.name}" exceeds weekly limit: ${(totalMins/60).toFixed(1)}h / ${group.weeklyHoursLimit}h allowed` });
    }

    // Unmet requirements
    for (const req of group.weeklyRequirements) {
      const count = entries.filter(e => e.groupId === group.id && e.activityId === req.activityId).length;
      if (count < req.sessionsPerWeek) {
        conflicts.push({ type: 'unmet_requirement', message: `${group.name}: needs ${req.sessionsPerWeek}× "${req.activity?.name}", has ${count}` });
      }
    }
  }

  return conflicts;
}
