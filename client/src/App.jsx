import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore.js';
import Layout from './components/layout/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Teachers from './pages/Teachers.jsx';
import Activities from './pages/Activities.jsx';
import Groups from './pages/Groups.jsx';
import Classrooms from './pages/Classrooms.jsx';
import Timetable from './pages/Timetable.jsx';
import SavedTimetables from './pages/SavedTimetables.jsx';
import RuleBuilder from './pages/RuleBuilder.jsx';
import ScheduleGenerator from './pages/ScheduleGenerator.jsx';
import Conflicts from './pages/Conflicts.jsx';
import Settings from './pages/Settings.jsx';
import Courses from './pages/Courses.jsx';
import Reports from './pages/Reports.jsx';
import EmailForwarding from './pages/EmailForwarding.jsx';

function ProtectedRoute({ children }) {
  const token = useAuthStore(s => s.token);
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  useEffect(() => {
    const scale = localStorage.getItem('uiScale') || '16px';
    document.documentElement.style.fontSize = scale;
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="activities" element={<Activities />} />
          <Route path="groups" element={<Groups />} />
          <Route path="classrooms" element={<Classrooms />} />
          <Route path="timetable" element={<Timetable />} />
          <Route path="saved-timetables" element={<SavedTimetables />} />
          <Route path="rules" element={<RuleBuilder />} />
          <Route path="schedule" element={<ScheduleGenerator />} />
          <Route path="conflicts" element={<Conflicts />} />
          <Route path="courses" element={<Courses />} />
          <Route path="reports" element={<Reports />} />
          <Route path="email-forwarding" element={<EmailForwarding />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
