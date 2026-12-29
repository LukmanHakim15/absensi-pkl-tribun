import { useEffect, useState } from 'react';
import {
  Building2,
  Clock,
  Crosshair,
  Loader2,
  MapPin,
  Save,
} from 'lucide-react';
import { supabase, TABLES } from '../lib/supabase';
import { getCurrentPosition } from '../lib/geo';
import { formatTimeShort } from '../lib/time';

export default function MentorSettingsTab({
  officeSettings,
  onSettingsUpdated,
}) {
  const [namaKantor, setNamaKantor] = useState('');
  const [alamat, setAlamat] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [radiusMeter, setRadiusMeter] = useState('150');
  const [jamMasuk, setJamMasuk] = useState('08:00');
  const [batasToleransi, setBatasToleransi] = useState('08:30');
  const [jamPulang, setJamPulang] = useState('15:30');

  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsNotice, setGpsNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!officeSettings) return;
    setNamaKantor(officeSettings.nama_kantor || 'Kantor Redaksi Tribun Banyumas');
    setAlamat(officeSettings.alamat || '');
    setLat(
      officeSettings.lat !== undefined && officeSettings.lat !== null
        ? String(officeSettings.lat)
        : ''
    );
    setLng(
      officeSettings.lng !== undefined && officeSettings.lng !== null
        ? String(officeSettings.lng)
        : ''
    );
    setRadiusMeter(String(officeSettings.radius_meter ?? 150));

    const masuk = formatTimeShort(officeSettings.jam_masuk);
    const toleransi = formatTimeShort(officeSettings.batas_toleransi);
    const pulang = formatTimeShort(officeSettings.jam_pulang);

    setJamMasuk(masuk !== '-' ? masuk : '08:00');
    setBatasToleransi(toleransi !== '-' ? toleransi : '08:30');
    setJamPulang(pulang !== '-' ? pulang : '15:30');
  }, [officeSettings]);

  const handleUseCurrentGps = async () => {
    setLocatingGps(true);
    setGpsNotice('');
    setFeedback(null);

    try {
      const pos = await getCurrentPosition();
      setLat(pos.latitude.toFixed(6));
      setLng(pos.longitude.toFixed(6));
      const acc = Number.isFinite(pos.accuracy)
        ? ` (±${Math.round(pos.accuracy)} m)`
        : '';
      setGpsNotice(
        `Koordinat GPS terisi${acc}. Klik Simpan Pengaturan untuk menerapkan.`
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal mengambil koordinat GPS browser.',
      });
    } finally {
      setLocatingGps(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    const parsedRadius = Number(radiusMeter);

    if (!namaKantor.trim()) {
      setFeedback({ type: 'error', text: 'Nama kantor wajib diisi.' });
      return;
    }

    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setFeedback({
        type: 'error',
        text: 'Latitude dan Longitude harus berupa angka valid.',
      });
      return;
    }

    if (!Number.isFinite(parsedRadius) || parsedRadius < 10) {
      setFeedback({ type: 'error', text: 'Radius minimal 10 meter.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nama_kantor: namaKantor.trim(),
        alamat: alamat.trim() || null,
        lat: parsedLat,
        lng: parsedLng,
        radius_meter: Math.round(parsedRadius),
        jam_masuk: jamMasuk,
        batas_toleransi: batasToleransi,
        jam_pulang: jamPulang,
      };

      const targetId = officeSettings?.id ?? 1;
      const { data, error } = await supabase
        .from(TABLES.OFFICE_SETTINGS)
        .upsert({ id: targetId, ...payload })
        .select()
        .single();

      if (error) throw error;

      onSettingsUpdated(data);
      setGpsNotice('');
      setFeedback({
        type: 'success',
        text: 'Pengaturan kantor & jam kerja tersimpan.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal menyimpan pengaturan kantor.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Konfigurasi Sistem
            </p>
            <h2 className="text-base sm:text-lg font-bold text-[#0B1F3A]">
              Lokasi Kantor &amp; Jam Kerja
            </h2>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Lokasi & Geofencing */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#E11D48]" />
              Lokasi &amp; Radius Geofencing
            </h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Nama Kantor
              </label>
              <input
                type="text"
                required
                value={namaKantor}
                onChange={(e) => setNamaKantor(e.target.value)}
                placeholder="Kantor Redaksi Tribun Banyumas"
                className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Alamat Kantor
              </label>
              <textarea
                rows={2}
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Jl. Kranji No. 39, Purwokerto Timur, Kab. Banyumas..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
              />
            </div>

            {/* Tombol Sekunder: Gunakan Lokasi GPS Saya Sekarang */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
              <p className="text-xs text-slate-600">
                Sedang berada di kantor? Isi otomatis koordinat dari GPS browser Anda.
              </p>
              <button
                type="button"
                onClick={handleUseCurrentGps}
                disabled={locatingGps}
                className="shrink-0 h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-[#0B1F3A] transition hover:border-slate-300 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
              >
                {locatingGps ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Mengambil GPS...</span>
                  </>
                ) : (
                  <>
                    <Crosshair className="h-3.5 w-3.5 text-[#E11D48]" />
                    <span>Gunakan Lokasi GPS Saya Sekarang</span>
                  </>
                )}
              </button>
            </div>

            {gpsNotice && (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>{gpsNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Latitude (lat)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="-7.4228"
                  className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-medium tabular-nums text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Longitude (lng)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="109.2385"
                  className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-medium tabular-nums text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Radius Maksimal (m)
                </label>
                <input
                  type="number"
                  min={10}
                  step={5}
                  required
                  value={radiusMeter}
                  onChange={(e) => setRadiusMeter(e.target.value)}
                  placeholder="150"
                  className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-medium tabular-nums text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-200/80" />

          {/* Jam Kerja */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#0B1F3A]" />
              Jam Kerja &amp; Toleransi (WIB)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Jam Masuk
                </label>
                <input
                  type="time"
                  required
                  value={jamMasuk}
                  onChange={(e) => setJamMasuk(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Batas Toleransi
                </label>
                <input
                  type="time"
                  required
                  value={batasToleransi}
                  onChange={(e) => setBatasToleransi(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Jam Pulang
                </label>
                <input
                  type="time"
                  required
                  value={jamPulang}
                  onChange={(e) => setJamPulang(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
                />
              </div>
            </div>
          </div>

          {feedback && (
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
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

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-6 text-sm font-bold text-white transition hover:bg-[#15345E] disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Simpan Pengaturan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
