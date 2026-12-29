import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { supabase, TABLES } from '../lib/supabase';
import {
  extractWorkHours,
  formatTimeShort,
  getWibDateString,
  getWibTimeString,
} from '../lib/time';
import CheckInCard from './CheckInCard';
import JournalCheckOutCard from './JournalCheckOutCard';
import HistoryTable from './HistoryTable';

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function StudentDashboard({ user, onWorkHoursLoaded }) {
  const [officeSettings, setOfficeSettings] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // State logbook hari ini (dibagi antara CheckInCard Absen Pulang & JournalCheckOutCard)
  const [progress, setProgress] = useState('');
  const [linkBukti, setLinkBukti] = useState('');
  const [savingJournal, setSavingJournal] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [journalFeedback, setJournalFeedback] = useState(null);
  const [lastSavedAt, setLastSavedAt] = useState('');

  const workHours = useMemo(
    () => extractWorkHours(officeSettings),
    [officeSettings]
  );

  const fetchDashboardData = useCallback(async () => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const [officeRes, logsRes] = await Promise.all([
        supabase.from(TABLES.OFFICE_SETTINGS).select('*').limit(1).maybeSingle(),
        supabase
          .from(TABLES.DAILY_LOGS)
          .select('*')
          .eq('user_id', user.id)
          .order('tanggal', { ascending: false }),
      ]);

      if (officeRes.error) throw officeRes.error;
      if (logsRes.error) throw logsRes.error;

      setOfficeSettings(officeRes.data || null);
      if (onWorkHoursLoaded) {
        onWorkHoursLoaded(extractWorkHours(officeRes.data));
      }
      setRecords(logsRes.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat data dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, onWorkHoursLoaded]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const todayDateWib = getWibDateString();
  const todayRecord = useMemo(
    () =>
      records.find(
        (row) => String(row.tanggal || '').slice(0, 10) === todayDateWib
      ) || null,
    [records, todayDateWib]
  );

  useEffect(() => {
    if (todayRecord) {
      setProgress(todayRecord.progress_hari_ini || '');
      setLinkBukti(todayRecord.link_bukti || '');
    } else {
      setProgress('');
      setLinkBukti('');
      setJournalFeedback(null);
      setLastSavedAt('');
    }
  }, [todayRecord?.id]);

  const handleCheckedIn = (newRecord) => {
    setRecords((prev) => {
      const withoutDup = prev.filter((item) => item.id !== newRecord.id);
      return [newRecord, ...withoutDup];
    });
  };

  const handleRecordUpdated = (updatedRecord) => {
    setRecords((prev) =>
      prev.map((item) => (item.id === updatedRecord.id ? updatedRecord : item))
    );
  };

  const handleSaveProgress = async () => {
    if (!todayRecord) return;
    setJournalFeedback(null);

    const trimmedLink = linkBukti.trim();
    if (trimmedLink && !isValidHttpUrl(trimmedLink)) {
      setJournalFeedback({
        type: 'error',
        text: 'URL link bukti harus diawali https:// atau http://.',
      });
      return;
    }

    setSavingJournal(true);
    try {
      const { data, error } = await supabase
        .from(TABLES.DAILY_LOGS)
        .update({
          progress_hari_ini: progress.trim(),
          link_bukti: trimmedLink || null,
        })
        .eq('id', todayRecord.id)
        .select()
        .single();

      if (error) throw error;

      handleRecordUpdated(data);
      const savedTime = formatTimeShort(getWibTimeString());
      setLastSavedAt(savedTime);
      setJournalFeedback({
        type: 'success',
        text: `Progress tersimpan (${savedTime} WIB).`,
      });
    } catch (err) {
      setJournalFeedback({
        type: 'error',
        text: err.message || 'Gagal menyimpan progress.',
      });
    } finally {
      setSavingJournal(false);
    }
  };

  const handleCheckOut = async () => {
    if (!todayRecord) return;
    const trimmedLink = linkBukti.trim();
    if (trimmedLink && !isValidHttpUrl(trimmedLink)) {
      throw new Error('URL link bukti di logbook harus diawali https:// atau http://.');
    }

    setCheckingOut(true);
    try {
      const jamPulangIso = new Date().toISOString();
      const { data, error } = await supabase
        .from(TABLES.DAILY_LOGS)
        .update({
          progress_hari_ini: progress.trim(),
          link_bukti: trimmedLink || null,
          jam_pulang: jamPulangIso,
        })
        .eq('id', todayRecord.id)
        .select()
        .single();

      if (error) throw error;
      handleRecordUpdated(data);
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading && records.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-[#0B1F3A]" />
        <p className="text-xs sm:text-sm font-medium">Memuat workspace PKL...</p>
      </div>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
      {errorMsg && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200/80 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-[#E11D48]">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={fetchDashboardData}
            className="inline-flex items-center gap-1 rounded-full bg-white border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-[#E11D48] hover:bg-rose-100 cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3 w-3" />
            Ulangi
          </button>
        </div>
      )}

      {/* Layout Bento Grid 12 Kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri (5 cols): Kartu Presensi Hari Ini */}
        <div className="lg:col-span-5">
          <CheckInCard
            user={user}
            officeSettings={officeSettings}
            workHours={workHours}
            todayRecord={todayRecord}
            onCheckedIn={handleCheckedIn}
            onCheckOut={handleCheckOut}
            checkingOut={checkingOut}
          />
        </div>

        {/* Kolom Kanan (7 cols): Logbook Progress & Riwayat Kehadiran */}
        <div className="lg:col-span-7 space-y-6">
          <JournalCheckOutCard
            todayRecord={todayRecord}
            progress={progress}
            linkBukti={linkBukti}
            onProgressChange={setProgress}
            onLinkBuktiChange={setLinkBukti}
            onSaveProgress={handleSaveProgress}
            saving={savingJournal}
            feedback={journalFeedback}
            lastSavedAt={lastSavedAt}
          />

          <HistoryTable
            records={records}
            loading={loading}
            onRefresh={fetchDashboardData}
          />
        </div>
      </div>
    </main>
  );
}
