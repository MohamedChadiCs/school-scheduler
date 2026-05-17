import { db } from './db.js';
import bcrypt from 'bcryptjs';

export async function seedIfEmpty() {
  const users = db.user.findMany();
  if (users.length > 0) return;

  console.log('🌱 Seeding database with demo data...');

  const hash = await bcrypt.hash('elite123', 10);
  db.user.create({ data: { email: 'elite@elite.edu', password: hash, name: 'Admin', role: 'admin' } });

  const t1 = db.teacher.create({ data: { name: 'Amani chekhaba',   email: 'Amani_Chkhaba@elite.edu',  maxHoursPerDay: 6,  maxHoursPerWeek: 24, activityIds: [], availableDays: [2,3,4,5,6] } });
  const t2 = db.teacher.create({ data: { name: 'Prof. Omar Khalil', email: 'omar@elite.edu',   maxHoursPerDay: 5,  maxHoursPerWeek: 20, activityIds: [], availableDays: [2,3,4,5,6] } });
  const t3 = db.teacher.create({ data: { name: 'Ms. Layla Hassan',  email: 'layla@elite.edu',  maxHoursPerDay: 6,  maxHoursPerWeek: 24, activityIds: [], availableDays: [2,3,4,5,6] } });

  const a1 = db.activity.create({ data: { name: 'Mathematics', color: '#6366f1', durationMinutes: 120 } });
  const a2 = db.activity.create({ data: { name: 'Physics',     color: '#f59e0b', durationMinutes: 90  } });
  const a3 = db.activity.create({ data: { name: 'Literature',  color: '#10b981', durationMinutes: 60  } });

  db.teacherActivity.create({ data: { teacherId: t1.id, activityId: a1.id } });
  db.teacherActivity.create({ data: { teacherId: t2.id, activityId: a2.id } });
  db.teacherActivity.create({ data: { teacherId: t3.id, activityId: a3.id } });

  db.classroom.create({ data: { name: 'Room A101', capacity: 35, building: 'Block A', floor: 1 } });
  db.classroom.create({ data: { name: 'Room B201', capacity: 40, building: 'Block B', floor: 2 } });

  const g1 = db.group.create({ data: { name: '1AS', level: 'Year 1', studentCount: 30, allowedDays: [2,3,4,5,6], allowedStart: '08:00', allowedEnd: '17:00', weeklyHoursLimit: 35 } });
  const g2 = db.group.create({ data: { name: '2AS', level: 'Year 2', studentCount: 28, allowedDays: [2,3,4,5,6], allowedStart: '08:00', allowedEnd: '16:00', weeklyHoursLimit: 30 } });

  db.weeklyRequirement.upsert({ where: { groupId_activityId: { groupId: g1.id, activityId: a1.id } }, create: { groupId: g1.id, activityId: a1.id, sessionsPerWeek: 3 }, update: { sessionsPerWeek: 3 } });
  db.weeklyRequirement.upsert({ where: { groupId_activityId: { groupId: g1.id, activityId: a2.id } }, create: { groupId: g1.id, activityId: a2.id, sessionsPerWeek: 2 }, update: { sessionsPerWeek: 2 } });
  db.weeklyRequirement.upsert({ where: { groupId_activityId: { groupId: g2.id, activityId: a3.id } }, create: { groupId: g2.id, activityId: a3.id, sessionsPerWeek: 2 }, update: { sessionsPerWeek: 2 } });

  db.timetable.create({ data: { name: 'Spring 2025 — Week 1' } });

  console.log('✅ Seed complete — login: elite@elite.edu / elite123');
}
