import { formatTimeShort, getWibDateString } from './time';

function escapeCsvCell(value) {
  const str = String(value ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Mengekspor daftar daily_logs ke file .csv (UTF-8 BOM + pemisah titik koma ';' agar rapi di Excel).
 */
export function exportLogsToCsv(logs, usersById = {}, filenameSuffix = '') {
  const headers = [
    'Tanggal',
    'Nama',
    'Asal Sekolah/Kampus',
    'Divisi',
    'Jam Masuk',
    'Jam Pulang',
    'Status',
    'Ketepatan Waktu',
    'Progress Harian',
    'Link Bukti',
    'Catatan Pembimbing',
  ];

  const dataRows = logs.map((row) => {
    const participant = row.user || usersById[row.user_id] || {};
    const instansi =
      participant.instansi ||
      participant.asal_sekolah ||
      participant.asal_instansi ||
      '-';
    const divisi = participant.divisi || '-';
    const status = row.status_kehadiran ?? row.status ?? '-';
    const catatan = row.catatan_pembina
      ? row.nama_pembina_catatan
        ? `${row.catatan_pembina} (${row.nama_pembina_catatan})`
        : row.catatan_pembina
      : '-';

    return [
      String(row.tanggal || '').slice(0, 10) || '-',
      participant.nama || '-',
      instansi,
      divisi,
      row.jam_masuk ? `${formatTimeShort(row.jam_masuk)} WIB` : '-',
      row.jam_pulang ? `${formatTimeShort(row.jam_pulang)} WIB` : '-',
      status,
      row.ketepatan_waktu || '-',
      row.progress_hari_ini || '-',
      row.link_bukti || '-',
      catatan,
    ];
  });

  const csvLines = [headers, ...dataRows].map((cols) =>
    cols.map(escapeCsvCell).join(';')
  );

  // UTF-8 BOM + ';' agar kolom otomatis terpisah rapi saat dibuka di Microsoft Excel
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const dateTag = getWibDateString();
  const suffix = filenameSuffix ? `_${filenameSuffix}` : '';
  const filename = `Rekap_Jurnal_PKL_Tribun_Banyumas${suffix}_${dateTag}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
