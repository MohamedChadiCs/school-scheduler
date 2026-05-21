/**
 * MongoDB database layer via Mongoose.
 * Exposes the same synchronous-style API surface used throughout the routes,
 * but all writes are fire-and-forget (synchronous wrapper around in-memory state
 * + async Mongo persistence).  For a production system you'd make routes async;
 * for this codebase the in-memory cache keeps routes synchronous while Mongo
 * provides durable storage.
 */
import mongoose from 'mongoose';

// ── Schemas ────────────────────────────────────────────────────────────────
const { Schema, model, Types } = mongoose;

const UserSchema = new Schema({
  _id: { type: String, default: () => newId() },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  name:  { type: String, required: true },
  role:  { type: String, default: 'admin' },
}, { timestamps: true });

const CourseSchema = new Schema({
  _id: { type: String, default: () => newId() },
  name: String, color: { type: String, default: '#ec4899' },
  description: String,
}, { timestamps: true });

const TeacherSchema = new Schema({
  _id: { type: String, default: () => newId() },
  name:  String, email: { type: String, unique: true, sparse: true, default: null },
  phone: String,
  color: { type: String, default: '#10b981' },
  maxHoursPerDay: { type: Number, default: 6 },
  maxHoursPerWeek:{ type: Number, default: 24 },
  activityIds:    [String],
  availableDays:  { type: [Number], default: [2,3,4,5,6] },
  courseId:       { type: String, default: null },
  isHeadTeacher:  { type: Boolean, default: false },
}, { timestamps: true });

const ActivitySchema = new Schema({
  _id: { type: String, default: () => newId() },
  name: String,  color: { type: String, default: '#6366f1' },
  durationMinutes: { type: Number, default: 60 },
  description: String,
  courseId: { type: String, default: null },
}, { timestamps: true });

const GroupSchema = new Schema({
  _id: { type: String, default: () => newId() },
  name: String, level: String,
  studentCount:    { type: Number, default: 30 },
  allowedDays:     { type: [Number], default: [2,3,4,5,6] },
  allowedStart:    { type: String, default: '08:00' },
  allowedEnd:      { type: String, default: '17:00' },
  weeklyHoursLimit:{ type: Number, default: 40 },
  weeklyRequirements: [{
    activityId: String, sessionsPerWeek: { type: Number, default: 1 }
  }],
  mainTeacherId: { type: String, default: null },
  mainSessionHours: { type: Number, default: 0 },
  courseId: { type: String, default: null },
  category: { type: String, default: 'kids' },
}, { timestamps: true });

const ClassroomSchema = new Schema({
  _id: { type: String, default: () => newId() },
  name: String, capacity: { type: Number, default: 30 },
  building: String, floor: Number,
}, { timestamps: true });

const TimetableSchema = new Schema({
  _id: { type: String, default: () => newId() },
  name: String, description: String,
  isActive: { type: Boolean, default: false },
}, { timestamps: true });

const ScheduleEntrySchema = new Schema({
  _id: { type: String, default: () => newId() },
  teacherId: String, activityId: String, groupId: String,
  classroomId: String, dayOfWeek: Number, slotIndex: { type: Number, default: 0 },
  startTime: String, endTime: String,
  timetableId: String, status: { type: String, default: 'scheduled' },
}, { timestamps: true });

const SettingsSchema = new Schema({
  _id: { type: String, default: 'singleton' },
  smtpHost:    { type: String, default: '' },
  smtpPort:    { type: Number, default: 587 },
  smtpUser:    { type: String, default: '' },
  smtpPass:    { type: String, default: '' },
  senderEmail: { type: String, default: '' },
  senderName:  { type: String, default: 'SchoolSync' },
}, { timestamps: true });

const RuleSchema = new Schema({
  _id: { type: String, default: () => newId() },
  name: String, description: String,
  ruleType: { type: String, default: 'soft' },
  enabled:  { type: Boolean, default: true },
  priority: { type: Number, default: 5 },
  blocks: [{
    _id: { type: String, default: () => newId() },
    blockType: String, blockKind: String, label: String,
    value: String, posX: Number, posY: Number, color: String,
  }],
  connections: [{
    _id: { type: String, default: () => newId() },
    sourceBlockId: String, targetBlockId: String,
  }],
}, { timestamps: true });

// ── Models ─────────────────────────────────────────────────────────────────
let UserM, TeacherM, ActivityM, GroupM, ClassroomM, TimetableM, EntryM, RuleM, CourseM, SettingsM;

// ── In-memory cache (keeps routes synchronous) ────────────────────────────
let _cache = {
  users: [], teachers: [], activities: [], groups: [],
  classrooms: [], timetables: [], entries: [], rules: [], courses: [],
  settings: { id: 'singleton', smtpHost: '', smtpPort: 587, smtpUser: '', smtpPass: '', senderEmail: '', senderName: 'SchoolSync' },
};

// ── ID generator ───────────────────────────────────────────────────────────
let _cnt = 0;
export function newId() {
  return 'c' + Date.now().toString(36) + (_cnt++).toString(36) + Math.random().toString(36).slice(2,6);
}

// ── Init ───────────────────────────────────────────────────────────────────
export async function initDb() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/school_scheduler';
  await mongoose.connect(uri);
  console.log('🍃 Connected to MongoDB:', uri);

  UserM      = model('User',     UserSchema);
  TeacherM   = model('Teacher',  TeacherSchema);
  ActivityM  = model('Activity', ActivitySchema);
  GroupM     = model('Group',    GroupSchema);
  ClassroomM = model('Classroom',ClassroomSchema);
  TimetableM = model('Timetable',TimetableSchema);
  EntryM     = model('ScheduleEntry', ScheduleEntrySchema);
  RuleM      = model('Rule',     RuleSchema);
  CourseM    = model('Course',   CourseSchema);
  SettingsM  = model('Settings', SettingsSchema);

  // Load everything into cache
  _cache.users      = (await UserM.find().lean()).map(mongoToPlain);
  _cache.teachers   = (await TeacherM.find().lean()).map(mongoToPlain);
  _cache.activities = (await ActivityM.find().lean()).map(mongoToPlain);
  _cache.groups     = (await GroupM.find().lean()).map(mongoToPlain);
  _cache.classrooms = (await ClassroomM.find().lean()).map(mongoToPlain);
  _cache.timetables = (await TimetableM.find().lean()).map(mongoToPlain);
  _cache.entries    = (await EntryM.find().lean()).map(mongoToPlain);
  _cache.rules      = (await RuleM.find().lean()).map(mongoToPlain);
  _cache.courses    = (await CourseM.find().lean()).map(mongoToPlain);

  // Load settings (singleton)
  const savedSettings = await SettingsM.findById('singleton').lean();
  if (savedSettings) {
    _cache.settings = mongoToPlain(savedSettings);
  } else {
    // Seed default settings
    await SettingsM.create({ _id: 'singleton', smtpHost: '', smtpPort: 587, smtpUser: '', smtpPass: '', senderEmail: '', senderName: 'SchoolSync' });
  }

  if (_cache.courses.length === 0) {
    const c1 = { id: newId(), name: 'English', color: '#3b82f6', createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
    const c2 = { id: newId(), name: 'Français', color: '#ef4444', createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
    _cache.courses.push(c1, c2);
    persist(CourseM, c1); persist(CourseM, c2);
  }

  console.log(`📦 Cache loaded — ${_cache.timetables.length} timetables, ${_cache.entries.length} entries`);
}

function mongoToPlain(doc) {
  if (!doc) return null;
  const d = { ...doc };
  if (d._id !== undefined) { d.id = String(d._id); delete d._id; }
  if (d.__v !== undefined) delete d.__v;
  // sub-arrays
  for (const k of ['blocks','connections','weeklyRequirements','availability']) {
    if (Array.isArray(d[k])) d[k] = d[k].map(s => { const x={...s}; if(x._id){x.id=String(x._id);delete x._id;} return x; });
  }
  return d;
}

// ── Persist helpers ────────────────────────────────────────────────────────
function persist(Model, data) {
  // Fire-and-forget; errors are logged but don't break the sync flow
  Model.findByIdAndUpdate(data.id, toMongo(data), { upsert: true, new: true })
    .catch(e => console.error('[db persist error]', e.message));
}
function persistDelete(Model, id) {
  Model.findByIdAndDelete(id).catch(e => console.error('[db delete error]', e.message));
}
function toMongo(plain) {
  const d = { ...plain };
  if (d.id) { d._id = d.id; delete d.id; }
  return d;
}

// ── db API ─────────────────────────────────────────────────────────────────
export const db = {

  // ── SETTINGS ─────────────────────────────────────────────────────────────
  settings: {
    get: () => ({ ..._cache.settings }),
    update: (data) => {
      _cache.settings = { ..._cache.settings, ...data, id: 'singleton' };
      SettingsM.findByIdAndUpdate('singleton', toMongo(_cache.settings), { upsert: true })
        .catch(e => console.error('[settings persist error]', e.message));
      return { ..._cache.settings };
    },
  },


  // ── COURSES ───────────────────────────────────────────────────────────────
  course: {
    findMany: () => [..._cache.courses],
    findUnique: ({ where }) => _cache.courses.find(c => c.id === where.id) || null,
    create: ({ data }) => {
      const c = { name:'', color:'#ec4899', description:null, ...data, id:data.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
      _cache.courses.push(c);
      persist(CourseM, c);
      return c;
    },
    update: ({ where, data }) => {
      const idx = _cache.courses.findIndex(c => c.id === where.id);
      if (idx < 0) return null;
      _cache.courses[idx] = { ..._cache.courses[idx], ...data, updatedAt: new Date().toISOString() };
      persist(CourseM, _cache.courses[idx]);
      return _cache.courses[idx];
    },
    delete: ({ where }) => {
      _cache.courses = _cache.courses.filter(c => c.id !== where.id);
      persistDelete(CourseM, where.id);
      for (const t of _cache.teachers) if (t.courseId === where.id) { t.courseId = null; persist(TeacherM, t); }
      for (const a of _cache.activities) if (a.courseId === where.id) { a.courseId = null; persist(ActivityM, a); }
      for (const g of _cache.groups) if (g.courseId === where.id) { g.courseId = null; persist(GroupM, g); }
      return { success: true };
    },
  },

  // ── USERS ────────────────────────────────────────────────────────────────
  user: {
    findUnique: ({ where }) => {
      if (where.id)    return _cache.users.find(u => u.id === where.id) || null;
      if (where.email) return _cache.users.find(u => u.email === where.email) || null;
      return null;
    },
    findMany: () => [..._cache.users],
    create: ({ data }) => {
      const u = { ...data, id: data.id || newId(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      _cache.users.push(u);
      persist(UserM, u);
      return u;
    },
  },

  // ── TEACHERS ─────────────────────────────────────────────────────────────
  teacher: {
    findMany: ({ include } = {}) => _cache.teachers.map(t => hydrateTeacher(t, include)),
    findUnique: ({ where, include } = {}) => {
      const t = _cache.teachers.find(t => t.id === where.id);
      return t ? hydrateTeacher(t, include) : null;
    },
    create: ({ data, include }) => {
      const t = { name:'', email: null, phone:null, color:'#10b981', maxHoursPerDay:6, maxHoursPerWeek:24, activityIds:[], availableDays:[2,3,4,5,6], courseId:null, isHeadTeacher:false, ...data, id: data.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
      // Normalize empty email to null to avoid unique index conflicts
      if (!t.email) t.email = null;
      _cache.teachers.push(t);
      persist(TeacherM, t);
      return hydrateTeacher(t, include);
    },
    update: ({ where, data, include }) => {
      const idx = _cache.teachers.findIndex(t => t.id === where.id);
      if (idx < 0) return null;
      _cache.teachers[idx] = { ..._cache.teachers[idx], ...data, updatedAt: new Date().toISOString() };
      // Normalize empty email to null
      if (!_cache.teachers[idx].email) _cache.teachers[idx].email = null;
      persist(TeacherM, _cache.teachers[idx]);
      return hydrateTeacher(_cache.teachers[idx], include);
    },
    delete: ({ where }) => {
      const t = _cache.teachers.find(t => t.id === where.id);
      _cache.teachers = _cache.teachers.filter(t => t.id !== where.id);
      if (t) persistDelete(TeacherM, where.id);
      return { success: true };
    },
    count: () => _cache.teachers.length,
  },

  // ── TEACHER AVAILABILITY (stored inside teacher.availableDays) ─────────
  teacherAvailability: {
    upsert: ({ where, create }) => {
      const { teacherId, dayOfWeek } = where.teacherId_dayOfWeek || {};
      const idx = _cache.teachers.findIndex(t => t.id === teacherId);
      if (idx < 0) return;
      const avail = _cache.teachers[idx].availableDays || [];
      if (create.available) {
        if (!avail.includes(dayOfWeek)) _cache.teachers[idx].availableDays = [...avail, dayOfWeek];
      } else {
        _cache.teachers[idx].availableDays = avail.filter(d => d !== dayOfWeek);
      }
      persist(TeacherM, _cache.teachers[idx]);
    },
    deleteMany: ({ where }) => {
      if (where.teacherId) {
        const idx = _cache.teachers.findIndex(t => t.id === where.teacherId);
        if (idx >= 0) { _cache.teachers[idx].availableDays = []; persist(TeacherM, _cache.teachers[idx]); }
      }
    },
    createMany: ({ data }) => {
      for (const av of data) {
        const idx = _cache.teachers.findIndex(t => t.id === av.teacherId);
        if (idx < 0) continue;
        const avail = _cache.teachers[idx].availableDays || [];
        if (av.available && !avail.includes(av.dayOfWeek)) {
          _cache.teachers[idx].availableDays = [...avail, av.dayOfWeek];
        } else if (!av.available) {
          _cache.teachers[idx].availableDays = avail.filter(d => d !== av.dayOfWeek);
        }
        persist(TeacherM, _cache.teachers[idx]);
      }
    },
  },

  // ── TEACHER ACTIVITIES (stored inside teacher.activityIds) ────────────
  teacherActivity: {
    deleteMany: ({ where }) => {
      if (where.teacherId) {
        const idx = _cache.teachers.findIndex(t => t.id === where.teacherId);
        if (idx >= 0) { _cache.teachers[idx].activityIds = []; persist(TeacherM, _cache.teachers[idx]); }
      }
    },
    createMany: ({ data }) => {
      for (const ta of data) {
        const idx = _cache.teachers.findIndex(t => t.id === ta.teacherId);
        if (idx < 0) continue;
        const ids = _cache.teachers[idx].activityIds || [];
        if (!ids.includes(ta.activityId)) { _cache.teachers[idx].activityIds = [...ids, ta.activityId]; persist(TeacherM, _cache.teachers[idx]); }
      }
    },
    create: ({ data }) => {
      const idx = _cache.teachers.findIndex(t => t.id === data.teacherId);
      if (idx < 0) return;
      const ids = _cache.teachers[idx].activityIds || [];
      if (!ids.includes(data.activityId)) { _cache.teachers[idx].activityIds = [...ids, data.activityId]; persist(TeacherM, _cache.teachers[idx]); }
    },
    delete: ({ where }) => {
      const { teacherId, activityId } = where.teacherId_activityId || {};
      const idx = _cache.teachers.findIndex(t => t.id === teacherId);
      if (idx < 0) return;
      _cache.teachers[idx].activityIds = (_cache.teachers[idx].activityIds||[]).filter(id => id !== activityId);
      persist(TeacherM, _cache.teachers[idx]);
    },
  },

  // ── ACTIVITIES ────────────────────────────────────────────────────────────
  activity: {
    findMany: ({ include } = {}) => _cache.activities.map(a => hydrateActivity(a, include)),
    findUnique: ({ where, include } = {}) => {
      const a = _cache.activities.find(a => a.id === where.id);
      return a ? hydrateActivity(a, include) : null;
    },
    create: ({ data, include }) => {
      const a = { name:'', color:'#6366f1', durationMinutes:60, description:null, courseId:null, ...data, id:data.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
      _cache.activities.push(a);
      persist(ActivityM, a);
      return hydrateActivity(a, include);
    },
    update: ({ where, data, include }) => {
      const idx = _cache.activities.findIndex(a => a.id === where.id);
      if (idx < 0) return null;
      _cache.activities[idx] = { ..._cache.activities[idx], ...data, updatedAt: new Date().toISOString() };
      persist(ActivityM, _cache.activities[idx]);
      return hydrateActivity(_cache.activities[idx], include);
    },
    delete: ({ where }) => {
      _cache.activities = _cache.activities.filter(a => a.id !== where.id);
      persistDelete(ActivityM, where.id);
      return { success: true };
    },
    count: () => _cache.activities.length,
  },

  // ── GROUPS ────────────────────────────────────────────────────────────────
  group: {
    findMany: ({ include } = {}) => _cache.groups.map(g => hydrateGroup(g, include)),
    findUnique: ({ where, include } = {}) => {
      const g = _cache.groups.find(g => g.id === where.id);
      return g ? hydrateGroup(g, include) : null;
    },
    create: ({ data, include }) => {
      const reqs = data.weeklyRequirements?.create || [];
      const g = {
        name:'', level:'', studentCount:30, allowedDays:[2,3,4,5,6],
        allowedStart:'08:00', allowedEnd:'17:00', weeklyHoursLimit:40,
        mainTeacherId: null, mainSessionHours: 0, courseId: null,
        category: 'kids',
        ...data,
        weeklyRequirements: reqs.map(r => ({ id:newId(), activityId:r.activityId, sessionsPerWeek:r.sessionsPerWeek })),
        id: data.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()
      };
      delete g.weeklyRequirements?.create;
      _cache.groups.push(g);
      persist(GroupM, g);
      return hydrateGroup(g, include);
    },
    update: ({ where, data, include }) => {
      const idx = _cache.groups.findIndex(g => g.id === where.id);
      if (idx < 0) return null;
      const reqs = data.weeklyRequirements?.create;
      const updated = { ..._cache.groups[idx], ...data, updatedAt: new Date().toISOString() };
      if (reqs) updated.weeklyRequirements = reqs.map(r => ({ id:newId(), activityId:r.activityId, sessionsPerWeek:r.sessionsPerWeek }));
      delete updated.weeklyRequirements?.deleteMany;
      delete updated.weeklyRequirements?.create;
      _cache.groups[idx] = updated;
      persist(GroupM, updated);
      return hydrateGroup(updated, include);
    },
    delete: ({ where }) => {
      _cache.groups = _cache.groups.filter(g => g.id !== where.id);
      persistDelete(GroupM, where.id);
      return { success: true };
    },
    count: () => _cache.groups.length,
  },

  // ── WEEKLY REQUIREMENTS (stored inside group) ────────────────────────────
  weeklyRequirement: {
    upsert: ({ where, create, update }) => {
      const { groupId, activityId } = where.groupId_activityId || {};
      const idx = _cache.groups.findIndex(g => g.id === groupId);
      if (idx < 0) return;
      const reqs = _cache.groups[idx].weeklyRequirements || [];
      const ri = reqs.findIndex(r => r.activityId === activityId);
      if (ri >= 0) reqs[ri].sessionsPerWeek = update.sessionsPerWeek;
      else reqs.push({ id:newId(), activityId, sessionsPerWeek: create.sessionsPerWeek });
      _cache.groups[idx].weeklyRequirements = reqs;
      persist(GroupM, _cache.groups[idx]);
    },
    deleteMany: ({ where }) => {
      if (where.groupId) {
        const idx = _cache.groups.findIndex(g => g.id === where.groupId);
        if (idx >= 0) { _cache.groups[idx].weeklyRequirements = []; persist(GroupM, _cache.groups[idx]); }
      }
      if (where.activityId) {
        for (const g of _cache.groups) {
          g.weeklyRequirements = (g.weeklyRequirements||[]).filter(r => r.activityId !== where.activityId);
          persist(GroupM, g);
        }
      }
    },
  },

  // ── CLASSROOMS ────────────────────────────────────────────────────────────
  classroom: {
    findMany: () => [..._cache.classrooms],
    findUnique: ({ where }) => _cache.classrooms.find(r => r.id === where.id) || null,
    create: ({ data }) => {
      const r = { name:'', capacity:30, building:null, floor:null, ...data, id:data.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
      _cache.classrooms.push(r);
      persist(ClassroomM, r);
      return r;
    },
    update: ({ where, data }) => {
      const idx = _cache.classrooms.findIndex(r => r.id === where.id);
      if (idx < 0) return null;
      _cache.classrooms[idx] = { ..._cache.classrooms[idx], ...data, updatedAt: new Date().toISOString() };
      persist(ClassroomM, _cache.classrooms[idx]);
      return _cache.classrooms[idx];
    },
    delete: ({ where }) => {
      _cache.classrooms = _cache.classrooms.filter(r => r.id !== where.id);
      persistDelete(ClassroomM, where.id);
      return { success: true };
    },
    count: () => _cache.classrooms.length,
  },

  // ── TIMETABLES ────────────────────────────────────────────────────────────
  timetable: {
    findMany: () => _cache.timetables.map(tt => ({
      ...tt,
      _count: { entries: _cache.entries.filter(e => e.timetableId === tt.id).length }
    })),
    findUnique: ({ where, include } = {}) => {
      const tt = _cache.timetables.find(t => t.id === where.id);
      if (!tt) return null;
      const result = { ...tt, _count: { entries: _cache.entries.filter(e => e.timetableId === tt.id).length } };
      if (include?.entries) {
        result.entries = _cache.entries.filter(e => e.timetableId === tt.id).map(e => hydrateEntry(e, include.entries));
      }
      return result;
    },
    create: ({ data, include }) => {
      const tt = { name:'', description:null, isActive:false, ...data, id:data.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
      const entryData = tt.entries?.create || [];
      delete tt.entries;
      _cache.timetables.push(tt);
      persist(TimetableM, tt);
      for (const e of entryData) {
        const entry = { ...e, id:newId(), timetableId:tt.id, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
        _cache.entries.push(entry);
        persist(EntryM, entry);
      }
      return db.timetable.findUnique({ where: { id: tt.id }, include });
    },
    update: ({ where, data }) => {
      const idx = _cache.timetables.findIndex(t => t.id === where.id);
      if (idx < 0) return null;
      _cache.timetables[idx] = { ..._cache.timetables[idx], ...data, updatedAt: new Date().toISOString() };
      persist(TimetableM, _cache.timetables[idx]);
      return { ..._cache.timetables[idx], _count: { entries: _cache.entries.filter(e => e.timetableId === where.id).length } };
    },
    delete: ({ where }) => {
      _cache.timetables = _cache.timetables.filter(t => t.id !== where.id);
      persistDelete(TimetableM, where.id);
      const toDelete = _cache.entries.filter(e => e.timetableId === where.id);
      toDelete.forEach(e => persistDelete(EntryM, e.id));
      _cache.entries = _cache.entries.filter(e => e.timetableId !== where.id);
      return { success: true };
    },
    count: () => _cache.timetables.length,
  },

  // ── SCHEDULE ENTRIES ──────────────────────────────────────────────────────
  scheduleEntry: {
    findMany: ({ where = {}, include } = {}) => {
      let res = [..._cache.entries];
      if (where.timetableId) res = res.filter(e => e.timetableId === where.timetableId);
      if (where.groupId)     res = res.filter(e => e.groupId === where.groupId);
      if (where.teacherId)   res = res.filter(e => e.teacherId === where.teacherId);
      return include ? res.map(e => hydrateEntry(e, include)) : res;
    },
    findUnique: ({ where, include } = {}) => {
      const e = _cache.entries.find(e => e.id === where.id);
      return e ? (include ? hydrateEntry(e, include) : e) : null;
    },
    create: ({ data, include }) => {
      const e = { slotIndex:0, status:'scheduled', ...data, id:data.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
      _cache.entries.push(e);
      persist(EntryM, e);
      return include ? hydrateEntry(e, include) : e;
    },
    createMany: ({ data }) => {
      for (const d of data) {
        const e = { slotIndex:0, status:'scheduled', ...d, id:d.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
        _cache.entries.push(e);
        persist(EntryM, e);
      }
    },
    update: ({ where, data, include }) => {
      const idx = _cache.entries.findIndex(e => e.id === where.id);
      if (idx < 0) return null;
      _cache.entries[idx] = { ..._cache.entries[idx], ...data, updatedAt: new Date().toISOString() };
      persist(EntryM, _cache.entries[idx]);
      return include ? hydrateEntry(_cache.entries[idx], include) : _cache.entries[idx];
    },
    delete: ({ where }) => {
      const e = _cache.entries.find(e => e.id === where.id);
      _cache.entries = _cache.entries.filter(e => e.id !== where.id);
      if (e) persistDelete(EntryM, where.id);
      return { success: true };
    },
    deleteMany: ({ where = {} }) => {
      let toDelete = [];
      if (where.timetableId) toDelete = _cache.entries.filter(e => e.timetableId === where.timetableId);
      else if (where.groupId) toDelete = _cache.entries.filter(e => e.groupId === where.groupId);
      else if (where.teacherId) toDelete = _cache.entries.filter(e => e.teacherId === where.teacherId);
      else toDelete = [..._cache.entries];
      toDelete.forEach(e => persistDelete(EntryM, e.id));
      const ids = new Set(toDelete.map(e => e.id));
      _cache.entries = _cache.entries.filter(e => !ids.has(e.id));
    },
    count: ({ where = {} } = {}) => {
      if (where.timetableId) return _cache.entries.filter(e => e.timetableId === where.timetableId).length;
      return _cache.entries.length;
    },
  },

  // ── RULES ─────────────────────────────────────────────────────────────────
  rule: {
    findMany: ({ where = {}, include } = {}) => {
      let res = [..._cache.rules];
      if (where.enabled !== undefined) res = res.filter(r => r.enabled === where.enabled);
      return res;
    },
    findUnique: ({ where, include } = {}) => _cache.rules.find(r => r.id === where.id) || null,
    create: ({ data }) => {
      const r = { name:'', ruleType:'soft', enabled:true, priority:5, blocks:[], connections:[], ...data, id:data.id||newId(), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() };
      _cache.rules.push(r);
      persist(RuleM, r);
      return r;
    },
    update: ({ where, data }) => {
      const idx = _cache.rules.findIndex(r => r.id === where.id);
      if (idx < 0) return null;
      _cache.rules[idx] = { ..._cache.rules[idx], ...data, updatedAt: new Date().toISOString() };
      persist(RuleM, _cache.rules[idx]);
      return _cache.rules[idx];
    },
    delete: ({ where }) => {
      _cache.rules = _cache.rules.filter(r => r.id !== where.id);
      persistDelete(RuleM, where.id);
      return { success: true };
    },
  },

  // Stubs for rule blocks/connections (stored inside rule document)
  ruleBlock: {
    create: ({ data }) => {
      const b = { ...data, id:newId() };
      const idx = _cache.rules.findIndex(r => r.id === data.ruleId);
      if (idx >= 0) { (_cache.rules[idx].blocks = _cache.rules[idx].blocks||[]).push(b); persist(RuleM, _cache.rules[idx]); }
      return b;
    },
    update: ({ where, data }) => {
      for (const r of _cache.rules) {
        const bi = (r.blocks||[]).findIndex(b => b.id === where.id);
        if (bi >= 0) { r.blocks[bi] = { ...r.blocks[bi], ...data }; persist(RuleM, r); return r.blocks[bi]; }
      }
      return null;
    },
    delete: ({ where }) => {
      for (const r of _cache.rules) {
        const before = (r.blocks||[]).length;
        r.blocks = (r.blocks||[]).filter(b => b.id !== where.id);
        if (r.blocks.length !== before) persist(RuleM, r);
      }
    },
    deleteMany: ({ where }) => {
      if (where.ruleId) {
        const idx = _cache.rules.findIndex(r => r.id === where.ruleId);
        if (idx >= 0) { _cache.rules[idx].blocks = []; persist(RuleM, _cache.rules[idx]); }
      }
    },
  },
  ruleConnection: {
    create: ({ data }) => {
      const c = { ...data, id:newId() };
      const idx = _cache.rules.findIndex(r => r.id === data.ruleId);
      if (idx >= 0) { (_cache.rules[idx].connections = _cache.rules[idx].connections||[]).push(c); persist(RuleM, _cache.rules[idx]); }
      return c;
    },
    delete: ({ where }) => {
      for (const r of _cache.rules) {
        const before = (r.connections||[]).length;
        r.connections = (r.connections||[]).filter(c => c.id !== where.id);
        if (r.connections.length !== before) persist(RuleM, r);
      }
    },
    deleteMany: ({ where }) => {
      if (where.ruleId) {
        const idx = _cache.rules.findIndex(r => r.id === where.ruleId);
        if (idx >= 0) { _cache.rules[idx].connections = []; persist(RuleM, _cache.rules[idx]); }
      }
    },
  },

  $transaction: async (fn) => fn(db),
};

// ── Hydration helpers ──────────────────────────────────────────────────────
function hydrateTeacher(t, include) {
  if (!include) return t;
  const out = { ...t };
  if (t.courseId) out.course = _cache.courses.find(c => c.id === t.courseId) || null;
  if (include.activities) {
    out.activities = (t.activityIds||[]).map(aid => {
      const a = _cache.activities.find(x => x.id === aid);
      return a ? { id:newId(), activityId:aid, activity:a } : null;
    }).filter(Boolean);
  }
  if (include.availability) {
    out.availability = (t.availableDays||[]).map(d => ({ id:newId(), teacherId:t.id, dayOfWeek:d, available:true }));
  }
  if (include.scheduleEntries) {
    out.scheduleEntries = _cache.entries.filter(e => e.teacherId === t.id);
  }
  return out;
}

function hydrateActivity(a, include) {
  if (!include) return a;
  const out = { ...a };
  if (a.courseId) out.course = _cache.courses.find(c => c.id === a.courseId) || null;
  if (include.teachers) {
    out.teachers = _cache.teachers
      .filter(t => (t.activityIds||[]).includes(a.id))
      .map(t => ({ id:newId(), teacherId:t.id, teacher:t }));
  }
  return out;
}

function hydrateGroup(g, include) {
  if (!include) return g;
  const out = { ...g };
  if (g.courseId) out.course = _cache.courses.find(c => c.id === g.courseId) || null;
  if (include.weeklyRequirements) {
    out.weeklyRequirements = (g.weeklyRequirements||[]).map(r => ({
      ...r,
      activity: _cache.activities.find(a => a.id === r.activityId) || null,
    }));
  }
  if (include.scheduleEntries) {
    out.scheduleEntries = _cache.entries
      .filter(e => e.groupId === g.id)
      .map(e => hydrateEntry(e, { teacher:true, activity:true, classroom:true }));
  }
  if (g.mainTeacherId) {
    out.mainTeacher = _cache.teachers.find(t => t.id === g.mainTeacherId) || null;
  }
  return out;
}

function hydrateEntry(e, include) {
  if (!include) return e;
  const out = { ...e };
  if (include.teacher)   out.teacher   = _cache.teachers.find(t => t.id === e.teacherId) || null;
  if (include.activity)  out.activity  = _cache.activities.find(a => a.id === e.activityId) || null;
  if (include.group)     out.group     = _cache.groups.find(g => g.id === e.groupId) || null;
  if (include.classroom) out.classroom = _cache.classrooms.find(r => r.id === e.classroomId) || null;
  return out;
}
