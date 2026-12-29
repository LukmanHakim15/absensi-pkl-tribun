import { useCallback, useState } from 'react';
import { SESSION_STORAGE_KEY } from './lib/supabase';
import { DEFAULT_WORK_HOURS } from './lib/time';
import LoginPage from './components/LoginPage';
import Navbar from './components/Navbar';
import StudentDashboard from './components/StudentDashboard';
import MentorDashboard from './components/MentorDashboard';

function readStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.id || !parsed.nama || !parsed.role) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(() => readStoredSession());
  const [workHours, setWorkHours] = useState(DEFAULT_WORK_HOURS);

  const handleLoginSuccess = useCallback((loggedInUser) => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(loggedInUser));
    setUser(loggedInUser);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    setUser(null);
    setWorkHours(DEFAULT_WORK_HOURS);
  }, []);

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <Navbar user={user} workHours={workHours} onLogout={handleLogout} />

      <div className="flex-1">
        {user.role === 'siswa' ? (
          <StudentDashboard user={user} onWorkHoursLoaded={setWorkHours} />
        ) : (
          <MentorDashboard user={user} onWorkHoursLoaded={setWorkHours} />
        )}
      </div>

      <footer className="print:hidden border-t border-slate-200/80 bg-white py-3.5 text-center text-xs text-slate-400">
        &copy; {new Date().getFullYear()} Tribun Banyumas &mdash; Monitoring &amp; Jurnal PKL
      </footer>
    </div>
  );
}
