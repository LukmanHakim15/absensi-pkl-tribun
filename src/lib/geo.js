const EARTH_RADIUS_METERS = 6371000;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

/**
 * Menghitung jarak dalam meter antara dua titik koordinat GPS menggunakan rumus Haversine.
 * @param {number} lat1 - Latitude titik pertama (pengguna)
 * @param {number} lon1 - Longitude titik pertama (pengguna)
 * @param {number} lat2 - Latitude titik kedua (kantor)
 * @param {number} lon2 - Longitude titik kedua (kantor)
 * @returns {number} Jarak dalam meter
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const phi1 = Number(lat1);
  const lambda1 = Number(lon1);
  const phi2 = Number(lat2);
  const lambda2 = Number(lon2);

  if (
    !Number.isFinite(phi1) ||
    !Number.isFinite(lambda1) ||
    !Number.isFinite(phi2) ||
    !Number.isFinite(lambda2)
  ) {
    throw new Error('Koordinat GPS tidak valid untuk perhitungan jarak.');
  }

  const dLat = toRadians(phi2 - phi1);
  const dLon = toRadians(lambda2 - lambda1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(phi1)) *
      Math.cos(toRadians(phi2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Mengekstrak koordinat dan radius kantor secara aman dari baris office_settings.
 */
export function extractOfficeLocation(officeSettings) {
  if (!officeSettings) return null;

  const rawLat = officeSettings.latitude ?? officeSettings.lat;
  const rawLng =
    officeSettings.longitude ?? officeSettings.lng ?? officeSettings.lon;
  const latitude = Number(rawLat);
  const longitude = Number(rawLng);
  const radiusMeter = Number(officeSettings.radius_meter ?? 100);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  return {
    latitude,
    longitude,
    radiusMeter: Number.isFinite(radiusMeter) && radiusMeter > 0 ? radiusMeter : 100,
    namaKantor: officeSettings.nama_kantor || 'Kantor Tribun Banyumas',
  };
}

/**
 * Memformat jarak meter agar mudah dibaca pengguna.
 */
export function formatDistance(meters) {
  if (!Number.isFinite(meters)) return '-';
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2).replace('.', ',')} km`;
}

/**
 * Mengambil koordinat GPS terkini dari browser menggunakan Geolocation API.
 */
export function getCurrentPosition(options = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Browser Anda tidak mendukung fitur lokasi GPS.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(
              new Error(
                'Izin lokasi (GPS) ditolak. Aktifkan izin lokasi di browser Anda untuk melanjutkan absen.'
              )
            );
            break;
          case error.POSITION_UNAVAILABLE:
            reject(
              new Error(
                'Informasi lokasi tidak tersedia saat ini. Pastikan GPS perangkat aktif.'
              )
            );
            break;
          case error.TIMEOUT:
            reject(
              new Error(
                'Waktu pengambilan lokasi GPS habis. Coba lagi di tempat dengan sinyal lebih baik.'
              )
            );
            break;
          default:
            reject(new Error('Gagal mendapatkan lokasi GPS dari browser.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
        ...options,
      }
    );
  });
}
