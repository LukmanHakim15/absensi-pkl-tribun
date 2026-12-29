import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Newspaper,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { isSupabaseConfigured, supabase, TABLES } from '../lib/supabase';

const ROLE_TABS = [
  { id: 'siswa', label: 'Anak PKL', icon: GraduationCap },
  { id: 'pembina', label: 'Pembimbing', icon: ShieldCheck },
];

function matchesTabRole(userRole, activeTab) {
  const normalized = String(userRole || '').trim().toLowerCase();
  if (activeTab === 'siswa') {
    return normalized === 'siswa';
  }
  return normalized === 'pembina' || normalized === 'pembimbing';
}

export default function LoginPage({ onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('siswa');
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [selectedUserId, setSelectedUserId] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchActiveUsers = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoadingUsers(false);
      setFetchError(
        'Konfigurasi Supabase belum diisi pada file .env.'
      );
      return;
    }

    setLoadingUsers(true);
    setFetchError('');
    try {
      const { data, error } = await supabase
        .from(TABLES.USERS)
        .select('*')
        .eq('aktif', true);

      if (error) throw error;

      const sorted = (data || []).slice().sort((a, b) =>
        String(a.nama || '').localeCompare(String(b.nama || ''), 'id')
      );
      setUsers(sorted);
    } catch (err) {
      setFetchError(err.message || 'Gagal memuat daftar pengguna.');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchActiveUsers();
  }, []);

  const filteredUsers = useMemo(
    () => users.filter((u) => matchesTabRole(u.role, activeTab)),
    [users, activeTab]
  );

  const selectedUser = useMemo(
    () => filteredUsers.find((u) => String(u.id) === String(selectedUserId)) || null,
    [filteredUsers, selectedUserId]
  );

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSelectedUserId('');
    setPin('');
    setSubmitError('');
  };

  const handlePinChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
    setPin(digitsOnly);
    if (submitError) setSubmitError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!selectedUser) {
      setSubmitError('Pilih nama pengguna terlebih dahulu.');
      return;
    }

    if (pin.length !== 4) {
      setSubmitError('Masukkan 4 digit PIN.');
      return;
    }

    setSubmitting(true);

    const expectedPin = String(selectedUser.pin ?? '').trim();
    const paddedExpectedPin = expectedPin.padStart(4, '0');
    const isValidPin = pin === expectedPin || pin === paddedExpectedPin;

    if (!isValidPin) {
      setSubmitting(false);
      setSubmitError('PIN tidak sesuai. Silakan periksa kembali.');
      return;
    }

    const { pin: _removedPin, ...safeUser } = selectedUser;
    const normalizedRole = matchesTabRole(safeUser.role, 'siswa')
      ? 'siswa'
      : 'pembina';

    onLoginSuccess({
      ...safeUser,
      role: normalizedRole,
    });
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:grid lg:grid-cols-2">
      {/* Panel Kiri Desktop: Editorial Brand Tribun Banyumas */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0B1F3A] text-white p-12 xl:p-16 relative overflow-hidden">
        {/* Subtle editorial grid lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 border border-white/15">
              <Newspaper className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight">TRIBUN BANYUMAS</p>
              <p className="text-[11px] text-slate-300">Redaksi &amp; Digital Newsroom</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-slate-100">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E11D48] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E11D48]" />
            </span>
            PORTAL PKL AKTIF
          </span>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
            <span className="h-0.5 w-6 bg-[#E11D48]" />
            <span>Sistem Monitoring &amp; Jurnal</span>
          </div>

          <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
            Presensi akurat, logbook terstruktur setiap hari.
          </h1>

          <p className="text-sm xl:text-base text-slate-300 leading-relaxed">
            Platform internal peserta Praktik Kerja Lapangan (PKL) dan pembimbing
            Tribun Banyumas untuk pencatatan kehadiran berbasis GPS, progres
            harian, serta umpan balik pembina.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs">
            <div>
              <p className="text-slate-400">Jam Kerja</p>
              <p className="mt-1 font-bold text-white tabular-nums">08:00 – 15:30</p>
            </div>
            <div>
              <p className="text-slate-400">Batas Toleransi</p>
              <p className="mt-1 font-bold text-white tabular-nums">08:30 WIB</p>
            </div>
            <div>
              <p className="text-slate-400">Zona Waktu</p>
              <p className="mt-1 font-bold text-white">WIB (UTC+7)</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-6">
          <span>Purwokerto Timur, Kab. Banyumas</span>
          <span>&copy; {new Date().getFullYear()} Tribun Banyumas</span>
        </div>
      </aside>

      {/* Panel Kanan (Desktop) / Centered Card (Mobile) */}
      <main className="flex min-h-screen lg:min-h-0 flex-col justify-center items-center px-4 py-8 sm:px-6 lg:px-12">
        <div className="w-full max-w-md space-y-6">
          {/* Compact Mobile Branding */}
          <div className="lg:hidden flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
                <Newspaper className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-extrabold tracking-tight text-[#0B1F3A]">
                    TRIBUN PKL
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
                </div>
                <p className="text-[11px] text-slate-500">Tribun Banyumas</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-200/70 px-2.5 py-1 text-[11px] font-semibold text-slate-600 tabular-nums">
              08:00 – 15:30 WIB
            </span>
          </div>

          {/* Kartu Form Login */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_12px_32px_-8px_rgba(15,23,42,0.06)] p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                Masuk ke Sistem
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Pilih peran, nama pengguna aktif, lalu masukkan PIN 4 digit.
              </p>
            </div>

            {/* Tab Switcher */}
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 gap-1">
              {ROLE_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Status Pill bila fetch error */}
            {fetchError && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200/80 bg-rose-50 px-3 py-2 text-xs text-[#E11D48]">
                <span className="font-medium truncate">{fetchError}</span>
                {isSupabaseConfigured && (
                  <button
                    type="button"
                    onClick={fetchActiveUsers}
                    className="shrink-0 inline-flex items-center gap-1 font-bold hover:underline cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Ulangi
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Dropdown Nama */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="user-select"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Nama {activeTab === 'siswa' ? 'Peserta PKL' : 'Pembimbing'}
                  </label>
                  <button
                    type="button"
                    onClick={fetchActiveUsers}
                    disabled={loadingUsers}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-[#0B1F3A] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${loadingUsers ? 'animate-spin' : ''}`}
                    />
                    <span>Segarkan</span>
                  </button>
                </div>

                <div className="relative">
                  <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <select
                    id="user-select"
                    value={selectedUserId}
                    onChange={(e) => {
                      setSelectedUserId(e.target.value);
                      if (submitError) setSubmitError('');
                    }}
                    disabled={loadingUsers || !isSupabaseConfigured}
                    className="w-full h-11 appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm font-medium text-slate-900 transition focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10 disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="">
                      {loadingUsers
                        ? 'Memuat daftar pengguna...'
                        : filteredUsers.length === 0
                        ? 'Tidak ada akun aktif'
                        : `Pilih nama ${
                            activeTab === 'siswa' ? 'anak PKL' : 'pembimbing'
                          }...`}
                    </option>
                    {filteredUsers.map((u) => {
                      const instansi =
                        u.instansi ||
                        u.asal_sekolah ||
                        u.asal_instansi ||
                        '';
                      return (
                        <option key={u.id} value={u.id}>
                          {u.nama}
                          {activeTab === 'siswa' && instansi ? ` — ${instansi}` : ''}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                </div>
              </div>

              {/* Input PIN 4 Digit (nyaman di keyboard HP) */}
              <div>
                <label
                  htmlFor="pin-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  PIN 4 Digit
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="pin-input"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    maxLength={4}
                    placeholder="••••"
                    value={pin}
                    onChange={handlePinChange}
                    disabled={!selectedUser || submitting}
                    className="w-full h-12 rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-center text-lg font-bold tracking-[0.65em] tabular-nums text-[#0B1F3A] placeholder:tracking-[0.45em] placeholder:text-slate-300 transition focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10 disabled:bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  >
                    {showPin ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Compact Error Pill */}
              {submitError && (
                <div className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50 px-3 py-2 text-xs font-semibold text-[#E11D48]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  loadingUsers || !selectedUser || pin.length !== 4 || submitting
                }
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 text-sm font-bold text-white transition hover:bg-[#15345E] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/20 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="lg:hidden text-center text-[11px] text-slate-400">
            &copy; {new Date().getFullYear()} Tribun Banyumas
          </p>
        </div>
      </main>
    </div>
  );
}
