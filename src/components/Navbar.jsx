import { useEffect, useState } from 'react';
import { Clock, GraduationCap, KeyRound, LogOut, Newspaper, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_WORK_HOURS,
  getWibGreeting,
  getWibTimeString,
} from '../lib/time';
import ChangePinModal from './ChangePinModal';

export default function Navbar({ user, workHours = DEFAULT_WORK_HOURS, onLogout }) {
  const [now, setNow] = useState(() => new Date());
  const [showChangePin, setShowChangePin] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const greeting = getWibGreeting(now);
  const wibClock = getWibTimeString(now);
  const isStudent = user?.role === 'siswa';
  const instansi =
    user?.instansi ||
    user?.asal_sekolah ||
    user?.asal_instansi ||
    user?.sekolah ||
    user?.kampus ||
    '';

  return (
    <div className="print:hidden sticky top-0 z-30">
      {/* Header 1 Baris Glassmorphism */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
          {/* Kiri: Logo / Judul Ringkas */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-white">
              <Newspaper className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2 truncate">
              <span className="text-sm sm:text-base font-extrabold tracking-tight text-[#0B1F3A]">
                TRIBUN PKL
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
                Banyumas
              </span>
            </div>
          </div>

          {/* Kanan: Jam WIB Ringkas + Ganti PIN + Tombol Keluar */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 sm:px-3 py-1 text-xs font-semibold text-[#0B1F3A] tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[#E11D48]" />
              <span>{wibClock}</span>
              <span className="hidden sm:inline text-[10px] font-bold text-slate-400">WIB</span>
            </div>

            <button
              type="button"
              onClick={() => setShowChangePin(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#0B1F3A] cursor-pointer"
              title="Ganti PIN"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ganti PIN</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#0B1F3A] cursor-pointer"
              title="Keluar"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Bar Profil Ringkas Satu Baris */}
      <div className="bg-slate-50/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            {isStudent ? (
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#0B1F3A]" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#E11D48]" />
            )}
            <p className="truncate text-slate-600">
              <span className="hidden sm:inline text-slate-400">{greeting}, </span>
              <strong className="font-bold text-slate-900">{user?.nama}</strong>
              {isStudent && (instansi || user?.divisi) && (
                <span className="text-slate-500">
                  {' '}
                  &bull; {[instansi, user?.divisi].filter(Boolean).join(' • ')}
                </span>
              )}
              {!isStudent && (
                <span className="text-slate-500">
                  {' '}
                  &bull; {[user?.divisi || 'Pembimbing PKL', instansi].filter(Boolean).join(' • ')}
                </span>
              )}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums shrink-0">
            <span className="font-semibold text-[#0B1F3A]">
              {workHours.jamMasuk} - {workHours.jamPulang}
            </span>
            <span className="text-slate-300">&bull;</span>
            <span>Toleransi {workHours.batasToleransi}</span>
          </span>
        </div>
      </div>
      <ChangePinModal
        isOpen={showChangePin}
        user={user}
        onClose={() => setShowChangePin(false)}
      />
    </div>
  );
}
