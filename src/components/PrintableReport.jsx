import {
  formatTanggalIndonesia,
  formatTimeShort,
  formatWibFullDate,
  getWibTimeString,
} from '../lib/time';

export default function PrintableReport({
  logs,
  usersById,
  selectedStudentName,
  selectedStatusLabel,
  startDate,
  endDate,
  mentorName,
}) {
  const periodLabel =
    startDate || endDate
      ? `${startDate ? formatTanggalIndonesia(startDate) : 'Awal'} s/d ${
          endDate ? formatTanggalIndonesia(endDate) : 'Sekarang'
        }`
      : 'Semua Tanggal';

  return (
    <div className="hidden print:block text-black bg-white">
      {/* Kop Laporan Ringkas Tribun Banyumas */}
      <div className="border-b-2 border-[#0B1F3A] pb-3 mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E11D48]">
            Tribun Banyumas
          </p>
          <h1 className="text-lg font-extrabold text-[#0B1F3A]">
            REKAP KEHADIRAN &amp; JURNAL HARIAN PKL
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Peserta: <strong>{selectedStudentName || 'Semua Peserta'}</strong>{' '}
            &bull; Status: <strong>{selectedStatusLabel || 'Semua'}</strong>{' '}
            &bull; Periode: <strong>{periodLabel}</strong>
          </p>
        </div>
        <div className="text-right text-[11px] text-slate-600 tabular-nums shrink-0">
          <p>
            Pembimbing: <strong>{mentorName}</strong>
          </p>
          <p>
            Dicetak: {formatWibFullDate()} &bull; {getWibTimeString()} WIB
          </p>
        </div>
      </div>

      {/* Tabel Rekap Bersih */}
      <table className="w-full border-collapse text-[10px]">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1.5 py-1.5 text-center">No</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Tanggal</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Nama</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Sekolah / Kampus</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Divisi</th>
            <th className="border border-slate-400 px-1.5 py-1.5 text-center">Masuk</th>
            <th className="border border-slate-400 px-1.5 py-1.5 text-center">Pulang</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Status</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Ketepatan</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Progress Harian</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Link Bukti</th>
            <th className="border border-slate-400 px-2 py-1.5 text-left">Catatan Pembimbing</th>
          </tr>
        </thead>
        <tbody>
          {logs.length === 0 ? (
            <tr>
              <td
                colSpan={12}
                className="border border-slate-400 px-3 py-6 text-center text-slate-500"
              >
                Tidak ada data jurnal pada filter yang dipilih.
              </td>
            </tr>
          ) : (
            logs.map((row, idx) => {
              const participant = usersById[row.user_id] || {};
              const instansi =
                participant.instansi ||
                participant.asal_sekolah ||
                participant.asal_instansi ||
                '-';
              const status = row.status_kehadiran ?? row.status ?? '-';
              return (
                <tr key={row.id} className="break-inside-avoid">
                  <td className="border border-slate-400 px-1.5 py-1.5 text-center tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 whitespace-nowrap">
                    {formatTanggalIndonesia(row.tanggal)}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 font-semibold">
                    {participant.nama || '-'}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5">{instansi}</td>
                  <td className="border border-slate-400 px-2 py-1.5">
                    {participant.divisi || '-'}
                  </td>
                  <td className="border border-slate-400 px-1.5 py-1.5 text-center tabular-nums">
                    {formatTimeShort(row.jam_masuk)}
                  </td>
                  <td className="border border-slate-400 px-1.5 py-1.5 text-center tabular-nums">
                    {formatTimeShort(row.jam_pulang)}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5">{status}</td>
                  <td className="border border-slate-400 px-2 py-1.5">
                    {row.ketepatan_waktu || '-'}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 whitespace-pre-line">
                    {row.progress_hari_ini || '-'}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 break-all">
                    {row.link_bukti || '-'}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 whitespace-pre-line">
                    {row.catatan_pembina
                      ? row.nama_pembina_catatan
                        ? `${row.catatan_pembina} (${row.nama_pembina_catatan})`
                        : row.catatan_pembina
                      : '-'}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
