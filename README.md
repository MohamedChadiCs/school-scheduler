# 🏫 School Scheduler v3 — MongoDB Edition

A full-stack school timetabling system with smart constraint validation, **MongoDB** database, and a polished React UI.

---

## 🚀 Quick Start

### 1. Start MongoDB
MongoDB must be running locally. Install it if needed:
- **Ubuntu/Debian:** `sudo apt install mongodb` then `sudo systemctl start mongodb`
- **macOS:** `brew install mongodb-community && brew services start mongodb-community`
- **Windows:** Download from https://www.mongodb.com/try/download/community

Default connection: `mongodb://127.0.0.1:27017/school_scheduler`  
To use a different URI, set `MONGODB_URI` in `server/.env`.

### 2. Backend
```bash
cd server
npm install
cp .env.example .env        # edit MONGODB_URI if needed
npm run dev                 # starts on http://localhost:3001
```
Database schema and demo data are **auto-created on first launch**.

**Default login:** `admin@school.edu` / `admin123`

### 3. Frontend
```bash
cd client
npm install
npm run dev                 # starts on http://localhost:5173
```

---

## 🗃️ Database: MongoDB

- **Driver:** Mongoose v9
- **Connection:** configured via `MONGODB_URI` in `.env`
- **Auto-seed:** on first run the server checks if the DB is empty and seeds demo data
- **Collections:** `users`, `teachers`, `activities`, `groups`, `classrooms`, `timetables`, `scheduleentries`, `rules`
- **No SQL, no Prisma, no migrations** — schema is defined in code via Mongoose schemas

---

## 🖨️ Print & Save PDF

### Print button
Click **Print** in the Timetable or Saved Timetables page.  
A formatted A4 landscape page opens in a new window and the browser print dialog triggers automatically.

### Save as PDF
Click **Save PDF** — a print window opens and triggers immediately.  
In the browser's print dialog:
1. Change **Destination** → **Save as PDF**
2. The filename is pre-set to `schedule_[name]_[date].pdf`
3. Click **Save**

> **Note:** Pop-ups must be allowed for `localhost:5173`. If blocked, allow them in your browser's address bar.

---

## ✅ Features

### Scheduling Constraints (enforced server-side)
| Rule | Detail |
|---|---|
| Group allowed days | Session rejected if not in group's allowed days |
| Time window | Session must fit within group's start/end |
| Weekly hours limit | Group's weekly total stays under configured cap |
| Activity duration | `endTime = startTime + durationMinutes` — auto-computed |
| Teacher availability | Teacher's available days checked |
| Teacher qualification | Only teachers assigned to the activity can teach it |
| Classroom capacity | Room must fit the group size |
| Overlap detection | Teacher, classroom, and group conflicts all caught |

### UI Features
- **Auto-generate schedule** from weekly requirements
- **Drag-and-drop** sessions to reschedule (with server validation)
- **Print** — clean A4 landscape via browser print
- **Save as PDF** — browser print-to-PDF with auto filename
- **Saved Timetables Manager** — create, view, rename, duplicate, delete
- **Conflict detection** — inline banner shows issues

---

## 📁 Project Structure
```
school-scheduler/
├── server/
│   ├── src/
│   │   ├── db.js            ← MongoDB/Mongoose layer (in-memory cache + async persistence)
│   │   ├── seed.js          ← auto-seeds on first launch
│   │   ├── index.js
│   │   ├── routes/
│   │   │   ├── schedule.js  ← full validation + duration auto-calc
│   │   │   ├── timetables.js
│   │   │   ├── groups.js    ← weeklyHoursLimit field
│   │   │   └── ...
│   │   └── services/
│   │       └── scheduler.js ← validateSession(), generateSchedule(), detectConflicts()
│   ├── .env.example
│   └── package.json
│
└── client/
    └── src/
        └── pages/
            ├── Timetable.jsx        ← Print + PDF + full validation UI
            └── SavedTimetables.jsx  ← Manager with view, print, edit, duplicate, delete
```
