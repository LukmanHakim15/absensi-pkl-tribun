export const WIB_TIMEZONE = 'Asia/Jakarta';

export const DEFAULT_WORK_HOURS = {
  jam_masuk: '08:00',
  batas_toleransi: '08:30',
  jam_pulang: '15:30',
};

const wibPartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: WIB_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/**
 * Mengambil komponen waktu WIB (Asia/Jakarta) secara akurat terlepas dari timezone perangkat.
 */
export function getWibParts(date = new Date()) {
  const parts = wibPartsFormatter.formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour,
    minute: map.minute,
    second: map.second,
  };
}

export function getWibDateString(date = new Date()) {
  const { year, month, day } = getWibParts(date);
  return `${year}-${month}-${day}`;
}

export function getWibTimeString(date = new Date()) {
  const { hour, minute, second } = getWibParts(date);
  return `${hour}:${minute}:${second}`;
}

export function getWibShortTime(date = new Date()) {
  const { hour, minute } = getWibParts(date);
  return `${hour}:${minute}`;
}

export function formatWibFullDate(date = new Date()) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatTanggalIndonesia(dateStr) {
  if (!dateStr) return '-';
  const normalized = String(dateStr).slice(0, 10);
  const parsed = new Date(`${normalized}T00:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

/**
 * Memformat timestamptz ISO atau string waktu 'HH:mm(:ss)' menjadi 'HH:mm' WIB.
 */
export function formatTimeShort(timeValue) {
  if (!timeValue) return '-';
  if (timeValue instanceof Date) {
    return Number.isNaN(timeValue.getTime()) ? '-' : getWibShortTime(timeValue);
  }
  const str = String(timeValue).trim();
  if (/^\d{4}-\d{2}-\d{2}[T\s]/.test(str)) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return getWibShortTime(parsed);
    }
  }
  const match = str.match(/(\d{2}:\d{2})/);
  return match ? match[1] : str;
}

export function getWibGreeting(date = new Date()) {
  const hour = Number(getWibParts(date).hour);
  if (hour >= 4 && hour < 11) return 'Selamat Pagi';
  if (hour >= 11 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

function parseMinutes(hhmm) {
  const formatted = formatTimeShort(hhmm);
  const match = String(formatted || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * Menentukan ketepatan_waktu otomatis berdasarkan status dan batas_toleransi (default 08:30).
 * - Izin / Sakit => '-'
 * - Jam masuk <= batas_toleransi => 'Tepat Waktu'
 * - Lewat batas_toleransi => 'Terlambat'
 */
export function determineKetepatanWaktu(
  status,
  checkInTimeValue,
  batasToleransi = DEFAULT_WORK_HOURS.batas_toleransi
) {
  if (status === 'Izin' || status === 'Sakit') {
    return '-';
  }

  const checkInMinutes = parseMinutes(checkInTimeValue);
  const toleranceMinutes =
    parseMinutes(batasToleransi) ?? parseMinutes(DEFAULT_WORK_HOURS.batas_toleransi);

  if (checkInMinutes === null) {
    return '-';
  }

  return checkInMinutes <= toleranceMinutes ? 'Tepat Waktu' : 'Terlambat';
}

/**
 * Mengambil konfigurasi jam kerja dari office_settings dengan fallback default.
 */
export function extractWorkHours(officeSettings) {
  const jamMasuk = formatTimeShort(officeSettings?.jam_masuk);
  const batasToleransi = formatTimeShort(officeSettings?.batas_toleransi);
  const jamPulang = formatTimeShort(officeSettings?.jam_pulang);

  return {
    jamMasuk: jamMasuk !== '-' ? jamMasuk : DEFAULT_WORK_HOURS.jam_masuk,
    batasToleransi:
      batasToleransi !== '-' ? batasToleransi : DEFAULT_WORK_HOURS.batas_toleransi,
    jamPulang: jamPulang !== '-' ? jamPulang : DEFAULT_WORK_HOURS.jam_pulang,
  };
}
