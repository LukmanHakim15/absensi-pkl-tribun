import { BUCKETS } from './supabase';

/**
 * Mengompres gambar di sisi klien menggunakan HTML5 Canvas.
 * Maksimal lebar 600px (tinggi proporsional) dan kualitas JPEG 0.6.
 *
 * @param {File|Blob} file - File gambar sumber
 * @param {object} [options]
 * @param {number} [options.maxWidth=600] - Lebar maksimum dalam piksel
 * @param {number} [options.quality=0.6] - Kualitas JPEG (0 - 1)
 * @returns {Promise<File>} File JPEG hasil kompresi
 */
export function compressImage(file, { maxWidth = 600, quality = 0.6 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('File yang dipilih harus berupa gambar.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        let targetWidth = img.naturalWidth || img.width;
        let targetHeight = img.naturalHeight || img.height;

        if (targetWidth > maxWidth) {
          targetHeight = Math.round((targetHeight * maxWidth) / targetWidth);
          targetWidth = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D tidak didukung oleh browser.'));
          return;
        }

        // Latar putih untuk menjaga gambar PNG transparan tetap bersih saat dikonversi ke JPEG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal mengompres gambar selfie.'));
              return;
            }
            const originalName = (file.name || 'selfie').replace(/\.[^/.]+$/, '');
            const compressedFile = new File([blob], `${originalName}.jpg`, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          },
          'image/jpeg',
          quality
        );
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal memuat gambar untuk dikompres.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Mengunggah file gambar selfie (sudah terkompresi atau belum) ke bucket storage `selfies`.
 */
export async function uploadSelfie(supabaseClient, file, userId, dateStr, alreadyCompressed = false) {
  if (!supabaseClient) {
    throw new Error('Koneksi Supabase belum dikonfigurasi.');
  }

  const compressedFile = alreadyCompressed
    ? file
    : await compressImage(file, {
        maxWidth: 600,
        quality: 0.6,
      });

  const filePath = `${userId}/${dateStr}_${Date.now()}.jpg`;

  const { error: uploadError } = await supabaseClient.storage
    .from(BUCKETS.SELFIES)
    .upload(filePath, compressedFile, {
      contentType: 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah foto selfie: ${uploadError.message}`);
  }

  const { data } = supabaseClient.storage
    .from(BUCKETS.SELFIES)
    .getPublicUrl(filePath);

  return {
    publicUrl: data.publicUrl,
    path: filePath,
    originalSize: file.size,
    compressedSize: compressedFile.size,
  };
}

/**
 * Memformat ukuran file dalam KB/MB untuk preview di UI.
 */
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
