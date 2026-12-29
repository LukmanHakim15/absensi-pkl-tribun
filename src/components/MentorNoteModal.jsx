import { useEffect, useState } from 'react';
import { Loader2, MessageSquareText, Save, X } from 'lucide-react';
import { formatTanggalIndonesia } from '../lib/time';

export default function MentorNoteModal({
  log,
  studentName,
  mentorName,
  onClose,
  onSave,
}) {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setNote(log?.catatan_pembina || '');
    setErrorMsg('');
  }, [log]);

  if (!log) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await onSave(log.id, note.trim());
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan catatan pembimbing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-slate-200/80 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
              <MessageSquareText className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0B1F3A]">
                {log.catatan_pembina ? 'Edit Catatan Pembimbing' : 'Beri Catatan Pembimbing'}
              </h3>
              <p className="text-xs text-slate-500">
                {studentName} &bull; {formatTanggalIndonesia(log.tanggal)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup modal catatan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {log.progress_hari_ini && (
            <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3 text-xs text-slate-700">
              <p className="font-bold text-slate-400 uppercase tracking-wider text-[10px] mb-1">
                Progress Peserta
              </p>
              <p className="whitespace-pre-line leading-relaxed">
                {log.progress_hari_ini}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="mentor-note-textarea"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Catatan / Evaluasi
            </label>
            <textarea
              id="mentor-note-textarea"
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tulis arahan, masukan, atau apresiasi jurnal peserta..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
            />
            <p className="mt-1.5 text-[11px] text-slate-400">
              Tercatat oleh <strong className="text-[#0B1F3A]">{mentorName}</strong>.
              Kosongkan untuk menghapus catatan.
            </p>
          </div>

          {errorMsg && (
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-rose-50 px-3 py-1.5 text-xs font-medium text-[#E11D48]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 text-xs font-bold text-white hover:bg-[#15345E] disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>Simpan Catatan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
