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
  if (Array.isArray(str)) return str.map(Number);
  try { return JSON.parse(str || '[2,3,4,5,6]').map(Number); } catch { return [2,3,4,5,6]; }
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
  if (actualDuration <= 0) {
    errors.push(`Session must have a valid duration (is ${actualDuration} mins)`);
  } else if (actualDuration > expectedDuration) {
    errors.push(`Session duration (${actualDuration} mins) exceeds expected activity duration (${expectedDuration} mins)`);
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
export async function generateSchedule(timetableId, options = {}) {
  const maximizeVariance = !!(options.maximizeVariance);
  const variateTeacher = !!(options.variateTeacher);
  const groups    = prisma.group.findMany({ include: { weeklyRequirements: { include: { activity: true } } } });
  const teachers  = prisma.teacher.findMany({ include: { activities: { include: { activity: true } }, availability: true } });
  const classrooms = prisma.classroom.findMany();
  const rules     = prisma.rule.findMany({ where: { enabled: true }, include: { blocks: true } });

  prisma.scheduleEntry.deleteMany({ where: { timetableId } });

  // ── Build prior-usage frequency map from all OTHER timetables ────────────
  // Key: `G${groupId}-${actId}-${dayIdx}` → how many times that activity was
  // placed for that group on that specific day across ALL other timetables.
  // This ensures that if Group A had "Math" on Monday in timetable 1,
  // Monday will be penalised for "Math" for Group A in the next timetable.
  const priorUsage = {};
  if (maximizeVariance) {
    const otherEntries = await prisma.scheduleEntry.findMany({
      where: { NOT: { timetableId } },
    });
    for (const e of otherEntries) {
      const key = `G${e.groupId}-A${e.activityId}-D${e.dayOfWeek}-T${timeToMinutes(e.startTime)}`;
      priorUsage[key] = (priorUsage[key] || 0) + 1;
    }
  }

  const schedule  = [];
  const conflicts = [];
  const hardRules = rules.filter(r => r.ruleType === 'hard');

  // Track occupied time ranges per resource per day
  const occupiedRanges = {};
  function isRangeOccupied(key, s, e) {
    return (occupiedRanges[key] || []).some(r => s < r.end && e > r.start);
  }
  function markOccupied(key, s, e) {
    if (!occupiedRanges[key]) occupiedRanges[key] = [];
    occupiedRanges[key].push({ start: s, end: e });
  }
  function isTeacherBlockedOnDay(teacherId, dayIdx) {
    return hardRules.some(r => {
      const bs = r.blocks;
      return bs.some(b => b.blockKind === 'if_teacher' && parseVal(b.value)?.teacherId === teacherId)
          && bs.some(b => b.blockKind === 'if_day'     && parseVal(b.value)?.dayOfWeek === dayIdx)
          && bs.some(b => b.blockKind === 'cannot_schedule');
    });
  }  for (const group of groups) {
    const allowedDays    = parseAllowedDays(group.allowedDays);
    const groupStartMin  = timeToMinutes(group.allowedStart || '08:00');
    const groupEndMin    = timeToMinutes(group.allowedEnd   || '17:00');
    const weeklyLimitMins = (group.weeklyHoursLimit || 40) * 60;
    let groupWeeklyMins  = 0;

    // ── Build a flat list of 60-min chunks to place ──────────────────────────
    const chunks = [];

    // 1. Main session chunks first (forced teacher)
    if (group.mainTeacherId && group.mainSessionHours > 0) {
      const mainTeacher = teachers.find(t => t.id === group.mainTeacherId);
      const mainColor   = mainTeacher?.color || '#10b981';
      for (let i = 0; i < group.mainSessionHours; i++) {
        chunks.push({
          actId: 'main-' + group.id,
          actName: 'Main Session',
          actColor: mainColor,
          durationMins: 60,
          forcedTeacherId: group.mainTeacherId,
        });
      }
    }

    // 2. Regular activity chunks
    for (const req of group.weeklyRequirements) {
      if (!req.activity) continue;
      const totalMins = req.sessionsPerWeek * (req.activity.durationMinutes || 60);
      if (totalMins <= 0) continue;
      let minsLeft = totalMins;
      while (minsLeft > 0) {
        const dur = Math.min(60, minsLeft);
        chunks.push({
          actId: req.activity.id,
          actName: req.activity.name,
          actColor: req.activity.color,
          durationMins: dur,
          forcedTeacherId: null,
        });
        minsLeft -= dur;
      }
    }

    // ── Place each chunk ─────────────────────────────────────────────────────
    const scheduledMinsById = {};

    for (const chunk of chunks) {
      const { actId, durationMins, forcedTeacherId } = chunk;
      if (!scheduledMinsById[actId]) scheduledMinsById[actId] = 0;

      const capableTeachers = forcedTeacherId
        ? teachers.filter(t => t.id === forcedTeacherId)
        : teachers.filter(t => t.activities.some(ta => ta.activityId === actId));

      if (!capableTeachers.length) continue;

      // Variate Teacher Logic: Try to use teachers other than the group's main teacher
      // for additional activities, if requested.
      let teacherPasses = [capableTeachers];
      if (variateTeacher && group.mainTeacherId && !forcedTeacherId) {
        const altTeachers = capableTeachers.filter(t => t.id !== group.mainTeacherId);
        const mainTeachers = capableTeachers.filter(t => t.id === group.mainTeacherId);
        if (altTeachers.length > 0 && mainTeachers.length > 0) {
          teacherPasses = [altTeachers, mainTeachers];
        }
      }

      // Build candidate (day, startMins) pairs and optionally sort by prior usage.
      // The usageKey is per-activity-per-day: if this activity was already placed
      // on Monday for this group in other timetables, all Monday slots score high
      // and will be deprioritised — forcing the activity onto a different day.
      const candidates = [];
      for (const dayIdx of allowedDays) {
        for (let startMins = groupStartMin; startMins + durationMins <= groupEndMin; startMins += 60) {
          const usageKey = `G${group.id}-A${actId}-D${dayIdx}-T${startMins}`;
          candidates.push({ 
            dayIdx, startMins, 
            usageCount: priorUsage[usageKey] || 0
          });
        }
      }
      
      // Sort candidates:
      // prioritize variance/usageCount (ascending) if enabled
      if (maximizeVariance) {
        // 1. Shuffle candidates randomly (Fisher-Yates)
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }
        // 2. Sort by usageCount. Since modern JS sorts are stable, 
        // elements with the same usageCount retain their shuffled random order.
        candidates.sort((a, b) => a.usageCount - b.usageCount);
      }

      let placed = false;

      for (const currentTeacherGroup of teacherPasses) {
        outerLoop:
        for (const { dayIdx, startMins } of candidates) {
          const endMins = startMins + durationMins;

          // Weekly limit guard
          if (groupWeeklyMins + durationMins > weeklyLimitMins) continue;

          // Group slot free?
          const gKey = `G${group.id}-${dayIdx}`;
          if (isRangeOccupied(gKey, startMins, endMins)) continue;

          const sTime = minutesToTime(startMins);
          const eTime = minutesToTime(endMins);

          for (const teacher of currentTeacherGroup) {
            // Teacher available on this day?
            const tAvailDays = (teacher.availableDays || [2,3,4,5,6]).map(Number);
            if (!tAvailDays.includes(dayIdx)) continue;
            if (isTeacherBlockedOnDay(teacher.id, dayIdx)) continue;

            const tdKey = `T${teacher.id}-${dayIdx}`;
            if (isRangeOccupied(tdKey, startMins, endMins)) continue;

            // Room available?
            const room = classrooms.find(c =>
              c.capacity >= group.studentCount &&
              !isRangeOccupied(`R${c.id}-${dayIdx}`, startMins, endMins)
            );
            if (!room) continue;

            // Book it
            markOccupied(gKey, startMins, endMins);
            markOccupied(tdKey, startMins, endMins);
            markOccupied(`R${room.id}-${dayIdx}`, startMins, endMins);
            groupWeeklyMins += durationMins;
            scheduledMinsById[actId] += durationMins;

            schedule.push({
              teacherId: teacher.id, activityId: actId,
              groupId: group.id, classroomId: room.id,
              dayOfWeek: dayIdx,
              slotIndex: TIME_SLOTS.indexOf(sTime) >= 0 ? TIME_SLOTS.indexOf(sTime) : 0,
              startTime: sTime, endTime: eTime,
              timetableId, status: 'scheduled',
            });
            placed = true;
            break outerLoop;
          }
        }
        if (placed) break;
      }
    }

    // ── Report unmet requirements ────────────────────────────────────────────

    // Main session
    if (group.mainTeacherId && group.mainSessionHours > 0) {
      const mainActId = 'main-' + group.id;
      const scheduled = scheduledMinsById[mainActId] || 0;
      const needed    = group.mainSessionHours * 60;
      if (scheduled < needed) {
        conflicts.push({
          type: 'unmet_requirement',
          message: `${group.name}: only ${(scheduled/60).toFixed(1)}h/${(needed/60).toFixed(1)}h of "Main Session" scheduled`,
        });
      }
    }

    // Regular activities
    for (const req of group.weeklyRequirements) {
      if (!req.activity) continue;
      const neededMins   = req.sessionsPerWeek * (req.activity.durationMinutes || 60);
      const scheduledMins = scheduledMinsById[req.activity.id] || 0;
      if (scheduledMins < neededMins) {
        const capTeachers = teachers.filter(t => t.activities.some(ta => ta.activityId === req.activity.id));
        if (!capTeachers.length) {
          conflicts.push({ type: 'no_teacher', message: `No teacher for "${req.activity.name}" (${group.name})` });
        } else {
          conflicts.push({
            type: 'unmet_requirement',
            message: `${group.name}: only ${(scheduledMins/60).toFixed(1)}h/${(neededMins/60).toFixed(1)}h of "${req.activity.name}" scheduled`,
            scheduled: (scheduledMins/60).toFixed(1), needed: (neededMins/60).toFixed(1),
            groupId: group.id, activityId: req.activity.id,
          });
        }
      }
    }
  }

  if (schedule.length > 0) prisma.scheduleEntry.createMany({ data: schedule });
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

  const teachers = prisma.teacher.findMany({ include: { activities: true } });
  const classrooms = prisma.classroom.findMany();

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

    // Unmet main session requirements
    if (group.mainTeacherId && group.mainSessionHours > 0) {
      const totalMinsNeeded = group.mainSessionHours * 60;
      const scheduledMins = entries
        .filter(e => e.groupId === group.id && e.activityId === 'main-' + group.id)
        .reduce((sum, e) => sum + (timeToMinutes(e.endTime) - timeToMinutes(e.startTime)), 0);

      if (scheduledMins < totalMinsNeeded) {
        const hrsNeeded = (totalMinsNeeded / 60).toFixed(1);
        const hrsScheduled = (scheduledMins / 60).toFixed(1);
        
        const mainTeacher = teachers.find(t => t.id === group.mainTeacherId);
        let reason = 'Main teacher is likely fully booked, unavailable on group days, or no suitable rooms left.';
        if (!mainTeacher) reason = 'The assigned Main Teacher no longer exists in the system.';
        
        conflicts.push({ 
          type: 'unmet_requirement', 
          message: `${group.name}: needs ${hrsNeeded}h of "Main Session", has ${hrsScheduled}h.`,
          reason 
        });
      }
    }

    // Unmet requirements
    for (const req of group.weeklyRequirements) {
      if (!req.activity) continue;
      const totalMinsNeeded = req.sessionsPerWeek * (req.activity.durationMinutes || 60);
      const scheduledMins = entries
        .filter(e => e.groupId === group.id && e.activityId === req.activityId)
        .reduce((sum, e) => sum + (timeToMinutes(e.endTime) - timeToMinutes(e.startTime)), 0);

      if (scheduledMins < totalMinsNeeded) {
        const hrsNeeded = (totalMinsNeeded / 60).toFixed(1);
        const hrsScheduled = (scheduledMins / 60).toFixed(1);

        const capTeachers = teachers.filter(t => t.activities?.some(ta => ta.activityId === req.activityId));
        let reason = '';
        if (capTeachers.length === 0) {
          reason = 'No teachers are assigned to teach this activity.';
        } else {
          const capRooms = classrooms.filter(c => c.capacity >= group.studentCount);
          if (capRooms.length === 0) {
            reason = `No classrooms exist that are large enough for this group (${group.studentCount} students).`;
          } else {
            reason = 'Capable teachers or large enough rooms are fully booked, or availability clashes.';
          }
        }

        conflicts.push({ 
          type: 'unmet_requirement', 
          message: `${group.name}: needs ${hrsNeeded}h of "${req.activity?.name}", has ${hrsScheduled}h.`,
          reason 
        });
      }
    }
  }

  return conflicts;
}
