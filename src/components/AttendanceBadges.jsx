const STATUS_BADGE_STYLES = {
  'Hadir di Kantor': 'bg-[#0B1F3A]/8 text-[#0B1F3A] border-[#0B1F3A]/15',
  'Liputan Luar / WFA': 'bg-sky-50 text-sky-700 border-sky-200/80',
  Izin: 'bg-amber-50 text-amber-700 border-amber-200/80',
  Sakit: 'bg-slate-100 text-slate-700 border-slate-200/80',
};

const STATUS_SHORT_LABELS = {
  'Hadir di Kantor': 'Hadir Kantor',
  'Liputan Luar / WFA': 'Liputan / WFA',
  Izin: 'Izin',
  Sakit: 'Sakit',
};

export function StatusBadge({ status, size = 'sm', short = false }) {
  const sizeClass =
    size === 'md'
      ? 'rounded-full px-2.5 py-0.5 text-xs font-semibold'
      : 'rounded-full px-2 py-0.5 text-[11px] font-semibold';
  const label = short ? STATUS_SHORT_LABELS[status] || status : status;
  return (
    <span
      className={`inline-flex items-center border ${sizeClass} ${
        STATUS_BADGE_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {label}
    </span>
  );
}

export function KetepatanBadge({ value, size = 'sm' }) {
  const sizeClass =
    size === 'md'
      ? 'rounded-full px-2.5 py-0.5 text-xs font-semibold'
      : 'rounded-full px-2 py-0.5 text-[11px] font-semibold';

  if (value === 'Tepat Waktu') {
    return (
      <span
        className={`inline-flex items-center gap-1 border bg-emerald-50 text-emerald-700 border-emerald-200/80 ${sizeClass}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Tepat Waktu
      </span>
    );
  }
  if (value === 'Terlambat') {
    return (
      <span
        className={`inline-flex items-center gap-1 border bg-rose-50 text-[#E11D48] border-rose-200/80 ${sizeClass}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
        Terlambat
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center border bg-slate-50 text-slate-500 border-slate-200/80 ${sizeClass}`}
    >
      -
    </span>
  );
}
