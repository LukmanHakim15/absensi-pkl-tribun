import { useMemo, useState } from 'react';
import {
  ExternalLink,
  Image as ImageIcon,
  MessageSquareText,
  RefreshCw,
  Search,
} from 'lucide-react';
import { formatTanggalIndonesia, formatTimeShort } from '../lib/time';
import { KetepatanBadge, StatusBadge } from './AttendanceBadges';
import PhotoPreviewModal from './PhotoPreviewModal';

export default function HistoryTable({ records = [], loading, onRefresh }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState('');

  const summary = useMemo(() => {
    return records.reduce(
      (acc, row) => {
        const status = row.status_kehadiran ?? row.status;
        if (status === 'Hadir di Kantor' || status === 'Liputan Luar / WFA') {
          acc.totalHadir += 1;
        }
        if (row.ketepatan_waktu === 'Tepat Waktu') acc.tepatWaktu += 1;
        if (row.ketepatan_waktu === 'Terlambat') acc.terlambat += 1;
        return acc;
      },
      { totalHadir: 0, tepatWaktu: 0, terlambat: 0 }
    );
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((row) => {
      const status = row.status_kehadiran ?? row.status;
      if (statusFilter !== 'ALL' && status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        row.tanggal,
        status,
        row.progress_hari_ini,
        row.catatan_pembina,
        row.nama_pembina_catatan,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [records, searchQuery, statusFilter]);

  return (
    <div className="space-y-4">
      {/* 3 Kartu Statistik Ringkas */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold text-slate-500">Total Hadir</p>
          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
            {summary.totalHadir}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <p className="text-[11px] font-semibold text-slate-500">Tepat Waktu</p>
          </div>
          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-emerald-700 tabular-nums">
            {summary.tepatWaktu}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
            <p className="text-[11px] font-semibold text-slate-500">Terlambat</p>
          </div>
          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-[#E11D48] tabular-nums">
            {summary.terlambat}
          </p>
        </div>
      </div>

      {/* Kontainer Riwayat Jurnal */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Header & Filter */}
        <div className="border-b border-slate-200/80 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0B1F3A]">
              Riwayat Kehadiran &amp; Jurnal
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-44">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari jurnal..."
                className="w-full h-8 rounded-lg border border-slate-200 bg-[#F8FAFC] pl-8 pr-2.5 text-xs text-slate-800 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs text-slate-700 focus:border-[#0B1F3A] focus:outline-none"
            >
              <option value="ALL">Semua</option>
              <option value="Hadir di Kantor">Hadir Kantor</option>
              <option value="Liputan Luar / WFA">Liputan / WFA</option>
              <option value="Izin">Izin</option>
              <option value="Sakit">Sakit</option>
            </select>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A] disabled:opacity-50 cursor-pointer"
              title="Segarkan riwayat"
              aria-label="Segarkan riwayat"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Empty / Loading State */}
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Memuat riwayat kehadiran...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-xs sm:text-sm font-semibold text-slate-700">
              {records.length === 0
                ? 'Belum ada catatan riwayat'
                : 'Tidak ada data yang sesuai'}
            </p>
            <p className="text-xs text-slate-400">
              {records.length === 0
                ? 'Catatan akan muncul setelah Anda melakukan absen masuk.'
                : 'Coba ubah filter atau kata kunci pencarian.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile View: Clean Stacked Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredRecords.map((row) => {
                const status = row.status_kehadiran ?? row.status;
                return (
                  <article key={row.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#0B1F3A]">
                          {formatTanggalIndonesia(row.tanggal)}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          Masuk{' '}
                          <strong className="text-slate-800">
                            {formatTimeShort(row.jam_masuk)}
                          </strong>
                          {' • '}Pulang{' '}
                          <strong className="text-slate-800">
                            {row.jam_pulang ? formatTimeShort(row.jam_pulang) : '-'}
                          </strong>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <StatusBadge status={status} short />
                        <KetepatanBadge value={row.ketepatan_waktu} />
                      </div>
                    </div>

                    {row.progress_hari_ini ? (
                      <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                        {row.progress_hari_ini}
                      </p>
                    ) : (
                      <p className="text-[11px] italic text-slate-400">
                        Progress belum diisi
                      </p>
                    )}

                    {(row.link_bukti || row.foto_selfie_url) && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {row.link_bukti && (
                          <a
                            href={row.link_bukti}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1F3A]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Bukti
                          </a>
                        )}
                        {row.foto_selfie_url && (
                          <button
                            type="button"
                            onClick={() => setPreviewPhotoUrl(row.foto_selfie_url)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            <ImageIcon className="h-3 w-3" />
                            Selfie
                          </button>
                        )}
                      </div>
                    )}

                    {row.catatan_pembina && (
                      <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-2.5 text-xs">
                        <p className="font-bold text-[#0B1F3A] flex items-center gap-1.5 text-[11px] mb-0.5">
                          <MessageSquareText className="h-3 w-3 text-[#E11D48]" />
                          {row.nama_pembina_catatan
                            ? `Catatan ${row.nama_pembina_catatan}`
                            : 'Catatan Pembimbing'}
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

            {/* Desktop View: Tabel Rapi */}
            <div className="hidden md:block overflow-x-auto">
              <table className="hidden md:table min-w-full divide-y divide-slate-200/80 text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">Tanggal</th>
                    <th className="px-3 py-3 whitespace-nowrap">Masuk / Pulang</th>
                    <th className="px-3 py-3 whitespace-nowrap">Status</th>
                    <th className="px-4 py-3">Progress &amp; Bukti</th>
                    <th className="px-4 py-3">Catatan Pembimbing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredRecords.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 align-top">
                      <td className="px-4 py-3.5 whitespace-nowrap font-semibold text-[#0B1F3A]">
                        {formatTanggalIndonesia(row.tanggal)}
                      </td>

                      <td className="px-3 py-3.5 whitespace-nowrap tabular-nums">
                        <div className="font-bold text-slate-900">
                          {formatTimeShort(row.jam_masuk)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          s/d{' '}
                          {row.jam_pulang ? formatTimeShort(row.jam_pulang) : '-'}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge
                            status={row.status_kehadiran ?? row.status}
                            short
                          />
                          <KetepatanBadge value={row.ketepatan_waktu} />
                        </div>
                      </td>

                      <td className="px-4 py-3.5 space-y-1.5 max-w-xs">
                        {row.progress_hari_ini ? (
                          <p className="whitespace-pre-line text-slate-700 leading-relaxed">
                            {row.progress_hari_ini}
                          </p>
                        ) : (
                          <p className="italic text-slate-400">Belum diisi</p>
                        )}
                        {(row.link_bukti || row.foto_selfie_url) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {row.link_bukti && (
                              <a
                                href={row.link_bukti}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-[#0B1F3A] hover:bg-slate-100"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Bukti
                              </a>
                            )}
                            {row.foto_selfie_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewPhotoUrl(row.foto_selfie_url)
                                }
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <ImageIcon className="h-3 w-3" />
                                Selfie
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 max-w-[220px]">
                        {row.catatan_pembina ? (
                          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-2.5">
                            <p className="font-bold text-[#0B1F3A] flex items-center gap-1 text-[11px] mb-0.5">
                              <MessageSquareText className="h-3 w-3 text-[#E11D48]" />
                              {row.nama_pembina_catatan || 'Pembimbing'}
                            </p>
                            <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                              {row.catatan_pembina}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <PhotoPreviewModal
          imageUrl={previewPhotoUrl}
          alt="Foto selfie absensi"
          onClose={() => setPreviewPhotoUrl('')}
        />
      </section>
    </div>
  );
}
