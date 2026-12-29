import { useCallback, useEffect, useState } from 'react';
import {
  ClipboardCheck,
  Loader2,
  RefreshCw,
  Settings,
  Users,
} from 'lucide-react';
import { supabase, TABLES } from '../lib/supabase';
import { extractWorkHours } from '../lib/time';
import MentorMonitoringTab from './MentorMonitoringTab';
import MentorUsersTab from './MentorUsersTab';
import MentorSettingsTab from './MentorSettingsTab';

const TABS = [
  {
    id: 'monitoring',
    label: 'Pantauan & Jurnal',
    icon: ClipboardCheck,
  },
  {
    id: 'users',
    label: 'Peserta & Pembimbing',
    icon: Users,
  },
  {
    id: 'settings',
    label: 'Pengaturan Kantor',
    icon: Settings,
  },
];

export default function MentorDashboard({ user, onWorkHoursLoaded }) {
  const [activeTab, setActiveTab] = useState('monitoring');
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [officeSettings, setOfficeSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchAllData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const [usersRes, logsRes, officeRes] = await Promise.all([
        supabase.from(TABLES.USERS).select('*').order('nama', { ascending: true }),
        supabase
          .from(TABLES.DAILY_LOGS)
          .select('*')
          .order('tanggal', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from(TABLES.OFFICE_SETTINGS).select('*').limit(1).maybeSingle(),
      ]);

      if (usersRes.error) throw usersRes.error;
      if (logsRes.error) throw logsRes.error;
      if (officeRes.error) throw officeRes.error;

      setUsers(usersRes.data || []);
      setLogs(logsRes.data || []);
      setOfficeSettings(officeRes.data || null);

      if (onWorkHoursLoaded) {
        onWorkHoursLoaded(extractWorkHours(officeRes.data));
      }
    } catch (err) {
      setErrorMsg(
        err.message || 'Gagal memuat data Dashboard Pembimbing.'
      );
    } finally {
      setLoading(false);
    }
  }, [onWorkHoursLoaded]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleUsersChanged = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .order('nama', { ascending: true });
    if (error) throw error;
    setUsers(data || []);
  }, []);

  const handleSaveMentorNote = useCallback(
    async (logId, noteText) => {
      if (!supabase) return;
      const hasNote = Boolean(noteText);
      const { data, error } = await supabase
        .from(TABLES.DAILY_LOGS)
        .update({
          catatan_pembina: hasNote ? noteText : null,
          nama_pembina_catatan: hasNote ? user?.nama || 'Pembimbing' : null,
        })
        .eq('id', logId)
        .select()
        .single();

      if (error) throw error;
      setLogs((prev) => prev.map((row) => (row.id === data.id ? data : row)));
    },
    [user?.nama]
  );

  const handleSettingsUpdated = useCallback(
    (savedSettings) => {
      setOfficeSettings(savedSettings);
      if (onWorkHoursLoaded) {
        onWorkHoursLoaded(extractWorkHours(savedSettings));
      }
    },
    [onWorkHoursLoaded]
  );

  if (loading && users.length === 0 && logs.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-[#0B1F3A]" />
        <p className="text-xs sm:text-sm font-medium">Memuat Dashboard Pembimbing...</p>
      </div>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 print:max-w-none print:p-0">
      {errorMsg && (
        <div className="print:hidden flex items-center justify-between gap-3 rounded-xl border border-rose-200/80 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-[#E11D48]">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={fetchAllData}
            className="inline-flex items-center gap-1 rounded-full bg-white border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-[#E11D48] hover:bg-rose-100 cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3 w-3" />
            Ulangi
          </button>
        </div>
      )}

      {/* Navigasi 3 Tab Horizontal Mobile-Friendly */}
      <nav
        aria-label="Menu Pembimbing PKL"
        className="print:hidden flex items-center gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-max inline-flex items-center justify-center gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-[#0B1F3A] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Konten Tab Aktif */}
      {activeTab === 'monitoring' && (
        <MentorMonitoringTab
          currentUser={user}
          users={users}
          logs={logs}
          loading={loading}
          onRefresh={fetchAllData}
          onSaveMentorNote={handleSaveMentorNote}
        />
      )}

      {activeTab === 'users' && (
        <MentorUsersTab
          currentUser={user}
          users={users}
          onUsersChanged={handleUsersChanged}
        />
      )}

      {activeTab === 'settings' && (
        <MentorSettingsTab
          officeSettings={officeSettings}
          onSettingsUpdated={handleSettingsUpdated}
        />
      )}
    </main>
  );
}
