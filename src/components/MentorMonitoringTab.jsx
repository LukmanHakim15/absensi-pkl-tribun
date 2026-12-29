import { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  MessageSquarePlus,
  MessageSquareText,
  Printer,
  RefreshCw,
  Search,
} from 'lucide-react';
import { formatDistance } from '../lib/geo';
import { exportLogsToCsv } from '../lib/exportReport';
import {
  formatTanggalIndonesia,
  formatTimeShort,
  getWibDateString,
} from '../lib/time';
import { KetepatanBadge, StatusBadge } from './AttendanceBadges';
import MentorNoteModal from './MentorNoteModal';
import PhotoPreviewModal from './PhotoPreviewModal';
import PrintableReport from './PrintableReport';

const STATUS_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Semua Status' },
  { value: 'Hadir di Kantor', label: 'Hadir Kantor' },
  { value: 'Liputan Luar / WFA', label: 'Liputan / WFA' },
  { value: 'Izin', label: 'Izin' },
  { value: 'Sakit', label: 'Sakit' },
];

export default function MentorMonitoringTab({
  currentUser,
  users,
  logs,
  loading,
  onRefresh,
  onSaveMentorNote,
}) {
  const todayWib = getWibDateString();

  const [studentFilter, setStudentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState(todayWib);
  const [endDate, setEndDate] = useState(todayWib);
  const [searchQuery, setSearchQuery] = useState('');

  const [previewPhotoUrl, setPreviewPhotoUrl] = useState('');
  const [editingNoteTarget, setEditingNoteTarget] = useState(null);

  const usersById = useMemo(() => {
    const map = {};
    for (const u of users) {
      map[u.id] = u;
    }
    return map;
  }, [users]);

  const allStudents = useMemo(
    () =>
      users
        .filter((u) => u.role === 'siswa')
        .slice()
        .sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''), 'id')),
    [users]
  );

  const activeStudents = useMemo(
    () => allStudents.filter((u) => u.aktif === true),
    [allStudents]
  );

  const todayLogsByUserId = useMemo(() => {
    const map = {};
    for (const log of logs) {
      if (String(log.tanggal || '').slice(0, 10) === todayWib) {
        map[log.user_id] = log;
      }
    }
    return map;
  }, [logs, todayWib]);

  // 4 Kartu Statistik Hari Ini
  const todayStats = useMemo(() => {
    let hadirKantor = 0;
    let tepatWaktu = 0;
    let terlambat = 0;
    let liputanLuar = 0;
    let izin = 0;
    let sakit = 0;
    const belumAbsenList = [];

    for (const student of activeStudents) {
      const log = todayLogsByUserId[student.id];
      if (!log) {
        belumAbsenList.push(student);
        continue;
      }
      const status = log.status_kehadiran ?? log.status;
      if (status === 'Hadir di Kantor') {
        hadirKantor += 1;
        if (log.ketepatan_waktu === 'Tepat Waktu') tepatWaktu += 1;
        if (log.ketepatan_waktu === 'Terlambat') terlambat += 1;
      } else if (status === 'Liputan Luar / WFA') {
        liputanLuar += 1;
      } else if (status === 'Izin') {
        izin += 1;
      } else if (status === 'Sakit') {
        sakit += 1;
      }
    }

    return {
      totalAktif: activeStudents.length,
      hadirKantor,
      tepatWaktu,
      terlambat,
      liputanIzinSakit: liputanLuar + izin + sakit,
      liputanLuar,
      izin,
      sakit,
      belumAbsen: belumAbsenList.length,
      belumAbsenList,
    };
  }, [activeStudents, todayLogsByUserId]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return logs.filter((row) => {
      const rowDate = String(row.tanggal || '').slice(0, 10);
      const rowStatus = row.status_kehadiran ?? row.status;

      if (studentFilter !== 'ALL' && String(row.user_id) !== String(studentFilter)) {
        return false;
      }
      if (statusFilter !== 'ALL' && rowStatus !== statusFilter) {
        return false;
      }
      if (startDate && rowDate < startDate) {
        return false;
      }
      if (endDate && rowDate > endDate) {
        return false;
      }
      if (!q) return true;

      const participant = usersById[row.user_id] || {};
      const haystack = [
        participant.nama,
        participant.instansi,
        participant.divisi,
        rowStatus,
        row.progress_hari_ini,
        row.catatan_pembina,
        row.nama_pembina_catatan,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [logs, studentFilter, statusFilter, startDate, endDate, searchQuery, usersById]);

  const selectedStudentName =
    studentFilter === 'ALL'
      ? 'Semua Peserta'
      : usersById[studentFilter]?.nama || 'Peserta PKL';

  const selectedStatusLabel =
    STATUS_FILTER_OPTIONS.find((opt) => opt.value === statusFilter)?.label || 'Semua Status';

  const isTodayActive = startDate === todayWib && endDate === todayWib;
  const monthStart = `${todayWib.slice(0, 7)}-01`;
  const isMonthActive = startDate === monthStart && endDate === todayWib;

  const handleExportCsv = () => {
    const slug =
      studentFilter !== 'ALL'
        ? selectedStudentName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        : 'semua-peserta';
    exportLogsToCsv(filteredLogs, usersById, slug);
  };

  return (
    <>
      <div className="space-y-5 print:hidden">
        {/* Bar Judul & Tombol Export Rekap Laporan di Bagian Atas Tab 1 */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0B1F3A]">
              Pantauan Kehadiran &amp; Jurnal
            </h1>
            <p className="text-xs text-slate-500">
              {formatTanggalIndonesia(todayWib)} &bull; Monitoring presensi dan logbook peserta
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-[#0B1F3A] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLogs.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 text-xs font-bold text-[#0B1F3A] transition hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV / Excel</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={filteredLogs.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 text-xs font-bold text-white transition hover:bg-[#15345E] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / Simpan PDF</span>
            </button>
          </div>
        </div>

        {/* 4 Kartu Statistik Hari Ini (2x2 di HP, 4 kolom di desktop) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Peserta Aktif
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] tabular-nums">
              {todayStats.totalAktif}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Anak PKL aktif</p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Hadir (Kantor)
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] tabular-nums">
              {todayStats.hadirKantor}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 font-semibold text-emerald-700">
                Tepat {todayStats.tepatWaktu}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200/80 px-2 py-0.5 font-semibold text-[#E11D48]">
                Telat {todayStats.terlambat}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Liputan / Izin / Sakit
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] tabular-nums">
              {todayStats.liputanIzinSakit}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
              WFA {todayStats.liputanLuar} &bull; Izin {todayStats.izin} &bull; Sakit{' '}
              {todayStats.sakit}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Belum Absen
              </p>
            </div>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#E11D48] tabular-nums">
              {todayStats.belumAbsen}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Belum check-in hari ini</p>
          </div>
        </section>

        {/* Pill Ringkas Peserta Belum Absen Hari Ini */}
        {isTodayActive && todayStats.belumAbsenList.length > 0 && (
          <div className="rounded-2xl bg-white border border-slate-200/80 px-4 py-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#E11D48] shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
              Belum absen hari ini:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {todayStats.belumAbsenList.map((s) => (
                <span
                  key={s.id}
                  className="rounded-full border border-slate-200/80 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                >
                  {s.nama}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Filter & Daftar Kehadiran / Jurnal */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          {/* Bar Filter Interaktif */}
          <div className="border-b border-slate-200/80 p-4 sm:p-5 space-y-3 bg-[#F8FAFC]/60">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-3">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Peserta PKL
                </label>
                <select
                  value={studentFilter}
                  onChange={(e) => setStudentFilter(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
                >
                  <option value="ALL">Semua Peserta</option>
                  {allStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama}
                      {!s.aktif ? ' (Nonaktif)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Status Kehadiran
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
                >
                  {STATUS_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Dari Tanggal
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-800 tabular-nums focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Sampai Tanggal
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-800 tabular-nums focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Cari Progress / Catatan
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Kata kunci..."
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs sm:text-sm text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStartDate(todayWib);
                    setEndDate(todayWib);
                  }}
                  className={`rounded-full px-3 py-1 font-semibold transition cursor-pointer ${
                    isTodayActive
                      ? 'bg-[#0B1F3A] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStartDate(monthStart);
                    setEndDate(todayWib);
                  }}
                  className={`rounded-full px-3 py-1 font-semibold transition cursor-pointer ${
                    isMonthActive
                      ? 'bg-[#0B1F3A] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  Bulan Ini
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className={`rounded-full px-3 py-1 font-semibold transition cursor-pointer ${
                    !startDate && !endDate
                      ? 'bg-[#0B1F3A] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  Semua Tanggal
                </button>
              </div>

              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {filteredLogs.length} log ditampilkan
              </span>
            </div>
          </div>

          {/* Konten Logbook */}
          {filteredLogs.length === 0 ? (
            <div className="p-10 text-center space-y-1">
              <p className="text-sm font-semibold text-slate-700">
                Belum ada catatan kehadiran pada filter ini
              </p>
              <p className="text-xs text-slate-400">
                Ubah rentang tanggal atau filter peserta untuk melihat riwayat lainnya.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile View: Clean Stacked Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredLogs.map((row) => {
                  const participant = usersById[row.user_id] || {};
                  const instansi =
                    participant.instansi ||
                    participant.asal_sekolah ||
                    participant.asal_instansi ||
                    '-';
                  const rowStatus = row.status_kehadiran ?? row.status;

                  return (
                    <article key={row.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0B1F3A] truncate">
                            {participant.nama || 'Peserta'}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {instansi} &bull; {formatTanggalIndonesia(row.tanggal)}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <StatusBadge status={rowStatus} short />
                          <KetepatanBadge value={row.ketepatan_waktu} />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 tabular-nums">
                        <span>
                          Masuk:{' '}
                          <strong className="text-[#0B1F3A]">
                            {formatTimeShort(row.jam_masuk)}
                          </strong>
                        </span>
                        <span>
                          Pulang:{' '}
                          <strong className="text-slate-800">
                            {row.jam_pulang ? formatTimeShort(row.jam_pulang) : '-'}
                          </strong>
                        </span>
                        {row.jarak_meter !== null &&
                          row.jarak_meter !== undefined && (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <MapPin className="h-3 w-3" />
                              {formatDistance(Number(row.jarak_meter))}
                            </span>
                          )}
                      </div>

                      {row.progress_hari_ini ? (
                        <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                          {row.progress_hari_ini}
                        </p>
                      ) : (
                        <p className="text-[11px] italic text-slate-400">
                          Belum mengisi progress hari ini
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {row.link_bukti && (
                          <a
                            href={row.link_bukti}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Link Bukti
                          </a>
                        )}
                        {row.foto_selfie_url && (
                          <button
                            type="button"
                            onClick={() => setPreviewPhotoUrl(row.foto_selfie_url)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <ImageIcon className="h-3 w-3" />
                            Foto Selfie
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setEditingNoteTarget({
                              log: row,
                              studentName: participant.nama || 'Peserta PKL',
                            })
                          }
                          className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#0B1F3A] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          <MessageSquarePlus className="h-3 w-3" />
                          {row.catatan_pembina ? 'Edit Catatan' : 'Beri Catatan'}
                        </button>
                      </div>

                      {row.catatan_pembina && (
                        <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-2.5 text-xs">
                          <p className="font-bold text-[#0B1F3A] flex items-center gap-1.5 text-[11px] mb-0.5">
                            <MessageSquareText className="h-3 w-3 text-[#E11D48]" />
                            {row.nama_pembina_catatan || 'Pembimbing'}
                          </p>
                          <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                            {row.catatan_pembina}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Desktop View: Tabel Bersih */}
              <div className="hidden md:block overflow-x-auto">
                <table className="hidden md:table min-w-full divide-y divide-slate-200/80 text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">Peserta &amp; Tanggal</th>
                      <th className="px-3 py-3 whitespace-nowrap">Masuk / Pulang</th>
                      <th className="px-3 py-3 whitespace-nowrap">Status</th>
                      <th className="px-3 py-3 whitespace-nowrap">GPS &amp; Selfie</th>
                      <th className="px-4 py-3 min-w-[230px]">Progress &amp; Bukti</th>
                      <th className="px-4 py-3 min-w-[220px]">Catatan Pembimbing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredLogs.map((row) => {
                      const participant = usersById[row.user_id] || {};
                      const instansi =
                        participant.instansi ||
                        participant.asal_sekolah ||
                        participant.asal_instansi ||
                        '-';
                      const rowStatus = row.status_kehadiran ?? row.status;

                      return (
                        <tr key={row.id} className="hover:bg-slate-50/70 align-top">
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-[#0B1F3A] text-xs sm:text-sm">
                              {participant.nama || 'Peserta'}
                            </p>
                            <p className="text-[11px] text-slate-500">{instansi}</p>
                            <p className="mt-1 text-[11px] font-medium text-slate-400">
                              {formatTanggalIndonesia(row.tanggal)}
                            </p>
                          </td>

                          <td className="px-3 py-3.5 whitespace-nowrap tabular-nums">
                            <div className="font-bold text-slate-900">
                              {formatTimeShort(row.jam_masuk)}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              s/d{' '}
                              {row.jam_pulang
                                ? formatTimeShort(row.jam_pulang)
                                : '-'}
                            </div>
                          </td>

                          <td className="px-3 py-3.5 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge status={rowStatus} short />
                              <KetepatanBadge value={row.ketepatan_waktu} />
                            </div>
                          </td>

                          <td className="px-3 py-3.5 whitespace-nowrap space-y-1.5">
                            <div className="flex items-center gap-1 text-slate-600 tabular-nums">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {row.jarak_meter !== null &&
                                row.jarak_meter !== undefined
                                  ? formatDistance(Number(row.jarak_meter))
                                  : '-'}
                              </span>
                            </div>
                            {row.foto_selfie_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewPhotoUrl(row.foto_selfie_url)
                                }
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <ImageIcon className="h-3 w-3" />
                                Selfie
                              </button>
                            )}
                          </td>

                          <td className="px-4 py-3.5 space-y-2 max-w-xs">
                            {row.progress_hari_ini ? (
                              <p className="whitespace-pre-line text-slate-700 leading-relaxed">
                                {row.progress_hari_ini}
                              </p>
                            ) : (
                              <p className="italic text-slate-400">
                                Belum mengisi progress
                              </p>
                            )}
                            {row.link_bukti && (
                              <a
                                href={row.link_bukti}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1F3A] hover:bg-slate-100"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Buka Bukti
                              </a>
                            )}
                          </td>

                          <td className="px-4 py-3.5 space-y-2">
                            {row.catatan_pembina && (
                              <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-2.5">
                                <p className="font-bold text-[#0B1F3A] flex items-center gap-1 text-[11px] mb-0.5">
                                  <MessageSquareText className="h-3 w-3 text-[#E11D48]" />
                                  {row.nama_pembina_catatan || 'Pembimbing'}
                                </p>
                                <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                                  {row.catatan_pembina}
                                </p>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setEditingNoteTarget({
                                  log: row,
                                  studentName: participant.nama || 'Peserta PKL',
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white transition cursor-pointer"
                            >
                              <MessageSquarePlus className="h-3 w-3" />
                              {row.catatan_pembina
                                ? 'Edit Catatan'
                                : 'Beri Catatan'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <PhotoPreviewModal
          imageUrl={previewPhotoUrl}
          alt="Foto selfie peserta PKL"
          onClose={() => setPreviewPhotoUrl('')}
        />

        <MentorNoteModal
          log={editingNoteTarget?.log || null}
          studentName={editingNoteTarget?.studentName || ''}
          mentorName={currentUser?.nama || 'Pembimbing'}
          onClose={() => setEditingNoteTarget(null)}
          onSave={onSaveMentorNote}
        />
      </div>

      {/* Area Cetak PDF (hanya tampil saat window.print()) */}
      <PrintableReport
        logs={filteredLogs}
        usersById={usersById}
        selectedStudentName={selectedStudentName}
        selectedStatusLabel={selectedStatusLabel}
        startDate={startDate}
        endDate={endDate}
        mentorName={currentUser?.nama || 'Pembimbing'}
      />
    </>
  );
}
