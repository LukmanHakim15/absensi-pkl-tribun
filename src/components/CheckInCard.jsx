import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  HeartPulse,
  Loader2,
  LogOut,
  MapPin,
  Navigation,
  RefreshCw,
  X,
} from 'lucide-react';
import { supabase, TABLES } from '../lib/supabase';
import {
  calculateHaversineDistance,
  extractOfficeLocation,
  formatDistance,
  getCurrentPosition,
} from '../lib/geo';
import {
  compressImage,
  formatFileSize,
  uploadSelfie,
} from '../lib/imageCompression';
import {
  determineKetepatanWaktu,
  formatTanggalIndonesia,
  formatTimeShort,
  getWibDateString,
} from '../lib/time';
import { KetepatanBadge, StatusBadge } from './AttendanceBadges';
import PhotoPreviewModal from './PhotoPreviewModal';

const STATUS_OPTIONS = [
  { value: 'Hadir di Kantor', label: 'Hadir Kantor', icon: Building2 },
  { value: 'Liputan Luar / WFA', label: 'Liputan / WFA', icon: Navigation },
  { value: 'Izin', label: 'Izin', icon: FileText },
  { value: 'Sakit', label: 'Sakit', icon: HeartPulse },
];

export default function CheckInCard({
  user,
  officeSettings,
  workHours,
  todayRecord,
  onCheckedIn,
  onCheckOut,
  checkingOut,
}) {
  const [status, setStatus] = useState('Hadir di Kantor');

  // GPS real-time state
  const [gpsState, setGpsState] = useState({
    loading: false,
    coords: null,
    distance: null,
    error: '',
  });

  // Selfie state (langsung kompres saat pilih foto)
  const [compressedFile, setCompressedFile] = useState(null);
  const [sizeInfo, setSizeInfo] = useState(null);
  const [selfiePreview, setSelfiePreview] = useState('');
  const [compressing, setCompressing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [statusNotice, setStatusNotice] = useState(null);
  const [confirmCheckOut, setConfirmCheckOut] = useState(false);
  const [showFullPhoto, setShowFullPhoto] = useState(false);

  const fileInputRef = useRef(null);
  const officeLocation = extractOfficeLocation(officeSettings);

  useEffect(() => {
    return () => {
      if (selfiePreview) {
        URL.revokeObjectURL(selfiePreview);
      }
    };
  }, [selfiePreview]);

  const refreshGps = useCallback(async () => {
    setGpsState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const coords = await getCurrentPosition();
      const distance = officeLocation
        ? calculateHaversineDistance(
            coords.latitude,
            coords.longitude,
            officeLocation.latitude,
            officeLocation.longitude
          )
        : null;
      setGpsState({ loading: false, coords, distance, error: '' });
      return { coords, distance, error: '' };
    } catch (err) {
      const msg = err.message || 'GPS tidak tersedia';
      setGpsState({ loading: false, coords: null, distance: null, error: msg });
      return { coords: null, distance: null, error: msg };
    }
  }, [
    officeLocation?.latitude,
    officeLocation?.longitude,
  ]);

  useEffect(() => {
    if (!todayRecord) {
      refreshGps();
    }
  }, [todayRecord?.id, refreshGps]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatusNotice({
        type: 'error',
        text: 'File harus berupa gambar.',
      });
      return;
    }

    setCompressing(true);
    setStatusNotice(null);
    try {
      const compressed = await compressImage(file, {
        maxWidth: 600,
        quality: 0.6,
      });

      if (selfiePreview) {
        URL.revokeObjectURL(selfiePreview);
      }

      setCompressedFile(compressed);
      setSizeInfo({
        original: file.size,
        compressed: compressed.size,
      });
      setSelfiePreview(URL.createObjectURL(compressed));
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err.message || 'Gagal memproses foto selfie.',
      });
    } finally {
      setCompressing(false);
    }
  };

  const handleRemoveFile = () => {
    if (selfiePreview) {
      URL.revokeObjectURL(selfiePreview);
    }
    setCompressedFile(null);
    setSizeInfo(null);
    setSelfiePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    setStatusNotice(null);
    setSubmitting(true);

    try {
      // Ambil posisi GPS terbaru saat klik Absen Masuk
      const freshGps = await refreshGps();
      const coords = freshGps.coords;
      const distanceMeters = freshGps.distance;

      if (status === 'Hadir di Kantor') {
        if (!coords) {
          setStatusNotice({
            type: 'error',
            text: freshGps.error || 'Aktifkan GPS browser untuk Hadir Kantor.',
          });
          return;
        }
        if (!officeLocation) {
          setStatusNotice({
            type: 'error',
            text: 'Koordinat office_settings belum diatur.',
          });
          return;
        }
        if (distanceMeters > officeLocation.radiusMeter) {
          setStatusNotice({
            type: 'radius',
            distance: distanceMeters,
            radiusMeter: officeLocation.radiusMeter,
          });
          return;
        }
      }

      const tanggalWib = getWibDateString();
      let fotoSelfieUrl = null;

      if (compressedFile) {
        const uploadResult = await uploadSelfie(
          supabase,
          compressedFile,
          user.id,
          tanggalWib,
          true
        );
        fotoSelfieUrl = uploadResult.publicUrl;
      }

      const now = new Date();
      const ketepatanWaktu = determineKetepatanWaktu(
        status,
        now,
        workHours.batasToleransi
      );

      const { data, error } = await supabase
        .from(TABLES.DAILY_LOGS)
        .insert({
          user_id: user.id,
          tanggal: tanggalWib,
          jam_masuk: now.toISOString(),
          status_kehadiran: status,
          ketepatan_waktu: ketepatanWaktu,
          lat: coords?.latitude ?? null,
          lng: coords?.longitude ?? null,
          jarak_meter:
            distanceMeters !== null ? Math.round(distanceMeters) : null,
          foto_selfie_url: fotoSelfieUrl,
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new Error('Anda sudah absen masuk hari ini.');
        }
        throw error;
      }

      handleRemoveFile();
      onCheckedIn(data);
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err.message || 'Gagal mencatat absen masuk.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCheckOut = async () => {
    setStatusNotice(null);
    try {
      await onCheckOut();
      setConfirmCheckOut(false);
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err.message || 'Gagal mencatat absen pulang.',
      });
    }
  };

  // === STATE SUDAH ABSEN MASUK ===
  if (todayRecord) {
    const hasCheckedOut = Boolean(todayRecord.jam_pulang);

    return (
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Presensi Hari Ini
            </p>
            <h2 className="text-base sm:text-lg font-bold text-[#0B1F3A] mt-0.5">
              {formatTanggalIndonesia(todayRecord.tanggal)}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Tercatat
          </span>
        </div>

        {/* Status & Ketepatan Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            status={todayRecord.status_kehadiran ?? todayRecord.status}
            size="md"
            short
          />
          <KetepatanBadge value={todayRecord.ketepatan_waktu} size="md" />
          {todayRecord.jarak_meter !== null &&
            todayRecord.jarak_meter !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                <MapPin className="h-3 w-3 text-slate-400" />
                {formatDistance(Number(todayRecord.jarak_meter))}
              </span>
            )}
        </div>

        {/* Ringkasan Jam Masuk & Pulang */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Jam Masuk</p>
            <p className="mt-1 text-xl font-extrabold text-[#0B1F3A] tabular-nums">
              {formatTimeShort(todayRecord.jam_masuk)}
              <span className="ml-1 text-xs font-semibold text-slate-400">
                WIB
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Jam Pulang</p>
            {hasCheckedOut ? (
              <p className="mt-1 text-xl font-extrabold text-emerald-700 tabular-nums">
                {formatTimeShort(todayRecord.jam_pulang)}
                <span className="ml-1 text-xs font-semibold text-emerald-600/70">
                  WIB
                </span>
              </p>
            ) : (
              <p className="mt-1 text-sm font-semibold text-slate-400 flex items-center gap-1.5 h-7">
                <Clock className="h-3.5 w-3.5" />
                Belum pulang
              </p>
            )}
          </div>
        </div>

        {/* Preview Selfie Jika Ada */}
        {todayRecord.foto_selfie_url && (
          <button
            type="button"
            onClick={() => setShowFullPhoto(true)}
            className="w-full flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5 text-left hover:bg-slate-100/70 transition cursor-pointer"
          >
            <img
              src={todayRecord.foto_selfie_url}
              alt="Selfie masuk"
              className="h-12 w-12 rounded-lg object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800">
                Foto Selfie Tersimpan
              </p>
              <p className="text-[11px] text-slate-500">
                Ketuk untuk memperbesar foto
              </p>
            </div>
          </button>
        )}

        {statusNotice?.type === 'error' && (
          <div className="inline-flex w-full items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-[#E11D48]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
            <span>{statusNotice.text}</span>
          </div>
        )}

        {/* Tombol Absen Pulang */}
        {!hasCheckedOut && (
          <div className="pt-1">
            {!confirmCheckOut ? (
              <button
                type="button"
                onClick={() => setConfirmCheckOut(true)}
                disabled={checkingOut}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 text-sm font-bold text-white transition hover:bg-[#15345E] disabled:opacity-60 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Absen Pulang</span>
              </button>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                <p className="text-xs text-slate-700 font-medium">
                  Catat jam pulang sekarang? Logbook progress yang terisi juga ikut
                  disimpan.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmCheckOut}
                    disabled={checkingOut}
                    className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3 text-xs font-bold text-white hover:bg-[#15345E] disabled:opacity-60 cursor-pointer"
                  >
                    {checkingOut ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <span>Ya, Absen Pulang</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCheckOut(false)}
                    disabled={checkingOut}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <PhotoPreviewModal
          imageUrl={showFullPhoto ? todayRecord.foto_selfie_url : ''}
          alt="Foto selfie absen masuk"
          onClose={() => setShowFullPhoto(false)}
        />
      </section>
    );
  }

  // === STATE BELUM ABSEN MASUK ===
  const isWithinRadius =
    gpsState.distance !== null &&
    officeLocation &&
    gpsState.distance <= officeLocation.radiusMeter;

  return (
    <section className="rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Presensi Hari Ini
          </p>
          <h2 className="text-base sm:text-lg font-bold text-[#0B1F3A] mt-0.5">
            {formatTanggalIndonesia(getWibDateString())}
          </h2>
        </div>
      </div>

      {/* Pill Status GPS Real-Time + Tombol Refresh GPS */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2">
        <div className="flex items-center gap-2 min-w-0 text-xs">
          {gpsState.loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-slate-400" />
              <span className="text-slate-500 truncate">Mendeteksi lokasi GPS...</span>
            </>
          ) : gpsState.error ? (
            <>
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#E11D48]" />
              <span className="text-slate-700 font-medium truncate">
                GPS nonaktif
              </span>
            </>
          ) : gpsState.distance !== null && officeLocation ? (
            <>
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                {isWithinRadius && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    isWithinRadius ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
              </span>
              <span className="font-semibold text-slate-800 truncate">
                {isWithinRadius ? 'Dalam Radius Kantor' : 'Di Luar Radius Kantor'}
              </span>
              <span className="shrink-0 rounded-full bg-white border border-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-[#0B1F3A] tabular-nums">
                {formatDistance(gpsState.distance)}
              </span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 shrink-0 rounded-full bg-slate-400" />
              <span className="text-slate-500 truncate">Koordinat kantor belum siap</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={refreshGps}
          disabled={gpsState.loading}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-[#0B1F3A] disabled:opacity-50 cursor-pointer"
          title="Refresh GPS"
          aria-label="Refresh GPS"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${gpsState.loading ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      <form onSubmit={handleCheckIn} className="space-y-4">
        {/* Pilihan Status Kehadiran 2x2 Pill Buttons */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Status Kehadiran
          </label>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = status === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setStatus(option.value);
                    setStatusNotice(null);
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white shadow-xs'
                      : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Area Foto Selfie Opsional (Ringkas + Front Camera + Info Ukuran Terkompresi) */}
        <div>
          <input
            ref={fileInputRef}
            id="selfie-upload-input"
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFileChange}
            className="hidden"
          />

          {!selfiePreview ? (
            <label
              htmlFor="selfie-upload-input"
              className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 transition hover:border-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-[#0B1F3A]">
                  {compressing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {compressing
                      ? 'Mengompres foto...'
                      : 'Foto Selfie (Opsional)'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    Ketuk untuk kamera depan / pilih gambar
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A]">
                Ambil
              </span>
            </label>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={selfiePreview}
                  alt="Preview selfie"
                  className="h-12 w-12 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    Selfie siap diunggah
                  </p>
                  {sizeInfo && (
                    <p className="text-[11px] text-emerald-700 font-medium tabular-nums">
                      {formatFileSize(sizeInfo.original)} &rarr;{' '}
                      <strong>{formatFileSize(sizeInfo.compressed)}</strong>
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveFile}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-[#E11D48] cursor-pointer"
                aria-label="Hapus foto selfie"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Status Pill Ringkas Saat Validasi Radius / Error */}
        {statusNotice?.type === 'radius' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs">
            <div className="flex items-center gap-1.5 text-amber-900 font-medium">
              <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
              <span className="tabular-nums">
                Jarak {formatDistance(statusNotice.distance)} melebihi batas{' '}
                {statusNotice.radiusMeter} m
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatus('Liputan Luar / WFA');
                setStatusNotice(null);
              }}
              className="rounded-full bg-[#0B1F3A] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#15345E] cursor-pointer"
            >
              Pilih Liputan / WFA
            </button>
          </div>
        )}

        {statusNotice?.type === 'error' && (
          <div className="inline-flex w-full items-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50 px-3 py-2 text-xs font-medium text-[#E11D48]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48] shrink-0" />
            <span>{statusNotice.text}</span>
          </div>
        )}

        {/* Tombol Utama Absen Masuk */}
        <button
          type="submit"
          disabled={submitting || compressing}
          className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 text-sm font-bold text-white transition hover:bg-[#15345E] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/20 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menyimpan Presensi...</span>
            </>
          ) : (
            <span>Absen Masuk Sekarang</span>
          )}
        </button>
      </form>
    </section>
  );
}
