import { useEffect, useState } from 'react';
import { KeyRound, Loader2, X } from 'lucide-react';
import { SESSION_STORAGE_KEY, supabase, TABLES } from '../lib/supabase';

export default function ChangePinModal({ isOpen, user, onClose }) {
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setOldPin('');
      setNewPin('');
      setConfirmPin('');
      setFeedback(null);
      setSaving(false);
    }
  }, [isOpen]);

  if (!isOpen || !user) return null;

  const sanitizePin = (val) => val.replace(/\D/g, '').slice(0, 4);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!/^\d{4}$/.test(oldPin)) {
      setFeedback({ type: 'error', text: 'PIN Lama harus 4 digit angka.' });
      return;
    }

    if (!/^\d{4}$/.test(newPin)) {
      setFeedback({ type: 'error', text: 'PIN Baru harus tepat 4 digit angka.' });
      return;
    }

    if (newPin !== confirmPin) {
      setFeedback({
        type: 'error',
        text: 'Konfirmasi PIN Baru tidak cocok.',
      });
      return;
    }

    setSaving(true);
    try {
      const { data: currentRow, error: fetchError } = await supabase
        .from(TABLES.USERS)
        .select('pin')
        .eq('id', user.id)
        .single();

      if (fetchError) throw fetchError;

      const expectedPin = String(currentRow?.pin ?? '').trim();
      const paddedExpectedPin = expectedPin.padStart(4, '0');

      if (oldPin !== expectedPin && oldPin !== paddedExpectedPin) {
        setFeedback({ type: 'error', text: 'PIN Lama tidak sesuai.' });
        setSaving(false);
        return;
      }

      const { data: updatedUser, error: updateError } = await supabase
        .from(TABLES.USERS)
        .update({ pin: newPin })
        .eq('id', user.id)
        .select()
        .single();

      if (updateError) throw updateError;

      if (updatedUser) {
        const { pin: _removedPin, ...safeUser } = updatedUser;
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeUser));
      }

      setFeedback({ type: 'success', text: 'PIN berhasil diperbarui.' });
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal memperbarui PIN.',
      });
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
        className="w-full max-w-sm rounded-2xl bg-white shadow-xl border border-slate-200/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-slate-200/80 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] text-white">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0B1F3A]">Ganti PIN</h3>
              <p className="text-[11px] text-slate-500">{user.nama}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup modal ganti PIN"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label
              htmlFor="old-pin-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              PIN Lama
            </label>
            <input
              id="old-pin-input"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              required
              autoFocus
              value={oldPin}
              onChange={(e) => setOldPin(sanitizePin(e.target.value))}
              placeholder="••••"
              className="w-full h-11 rounded-xl border border-slate-200 px-4 text-center text-lg font-bold tracking-[0.6em] tabular-nums text-[#0B1F3A] focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
            />
          </div>

          <div>
            <label
              htmlFor="new-pin-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              PIN Baru
            </label>
            <input
              id="new-pin-input"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              required
              value={newPin}
              onChange={(e) => setNewPin(sanitizePin(e.target.value))}
              placeholder="••••"
              className="w-full h-11 rounded-xl border border-slate-200 px-4 text-center text-lg font-bold tracking-[0.6em] tabular-nums text-[#0B1F3A] focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-pin-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              Konfirmasi PIN Baru
            </label>
            <input
              id="confirm-pin-input"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              required
              value={confirmPin}
              onChange={(e) => setConfirmPin(sanitizePin(e.target.value))}
              placeholder="••••"
              className="w-full h-11 rounded-xl border border-slate-200 px-4 text-center text-lg font-bold tracking-[0.6em] tabular-nums text-[#0B1F3A] focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
            />
          </div>

          {feedback && (
            <div
              className={`inline-flex w-full items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
                feedback.type === 'success'
                  ? 'border-emerald-200/80 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200/80 bg-rose-50 text-[#E11D48]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                  feedback.type === 'success' ? 'bg-emerald-500' : 'bg-[#E11D48]'
                }`}
              />
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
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
                <span>Simpan PIN</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
