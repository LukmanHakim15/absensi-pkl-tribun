import { CheckCircle2, ExternalLink, Link2, Loader2, Lock, Save } from 'lucide-react';
import { formatTimeShort } from '../lib/time';

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function JournalCheckOutCard({
  todayRecord,
  progress,
  linkBukti,
  onProgressChange,
  onLinkBuktiChange,
  onSaveProgress,
  saving,
  feedback,
  lastSavedAt,
}) {
  const isLocked = !todayRecord;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!todayRecord) return;
    onSaveProgress();
  };

  return (
    <section className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Logbook Harian
          </p>
          <h2 className="text-base sm:text-lg font-bold text-[#0B1F3A] mt-0.5">
            Logbook Progress Hari Ini
          </h2>
        </div>

        {isLocked ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
            <Lock className="h-3 w-3" />
            Absen Masuk Dulu
          </span>
        ) : lastSavedAt ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 tabular-nums">
            <CheckCircle2 className="h-3 w-3" />
            Tersimpan {lastSavedAt} WIB
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 tabular-nums">
            Masuk {formatTimeShort(todayRecord.jam_masuk)} WIB
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label
            htmlFor="progress-textarea"
            className="sr-only"
          >
            Progress Hari Ini
          </label>
          <textarea
            id="progress-textarea"
            rows={4}
            disabled={isLocked || saving}
            value={progress}
            onChange={(e) => onProgressChange(e.target.value)}
            placeholder={
              isLocked
                ? 'Selesaikan Absen Masuk di kartu sebelah untuk mulai menulis progress PKL hari ini...'
                : 'Catat progres pekerjaan hari ini (liputan, penulisan artikel, editing, pengembangan fitur)...'
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10 disabled:bg-slate-50/80 disabled:text-slate-400 disabled:cursor-not-allowed"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              id="link-bukti-input"
              type="url"
              disabled={isLocked || saving}
              value={linkBukti}
              onChange={(e) => onLinkBuktiChange(e.target.value)}
              placeholder="Link bukti kerja (URL artikel / Drive / GitHub) — Opsional"
              className="w-full h-10 rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10 disabled:bg-slate-50/80 disabled:text-slate-400 disabled:cursor-not-allowed"
            />
            {!isLocked && linkBukti.trim() && isValidHttpUrl(linkBukti.trim()) && (
              <a
                href={linkBukti.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0B1F3A]"
                title="Buka URL"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <button
            type="submit"
            disabled={isLocked || saving}
            className="h-10 shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 text-xs sm:text-sm font-bold text-white transition hover:bg-[#15345E] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Simpan Progress</span>
              </>
            )}
          </button>
        </div>

        {feedback && (
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
              feedback.type === 'success'
                ? 'border-emerald-200/80 bg-emerald-50 text-emerald-700'
                : 'border-rose-200/80 bg-rose-50 text-[#E11D48]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                feedback.type === 'success' ? 'bg-emerald-500' : 'bg-[#E11D48]'
              }`}
            />
            <span>{feedback.text}</span>
          </div>
        )}
      </form>
    </section>
  );
}
