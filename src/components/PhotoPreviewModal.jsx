import { X } from 'lucide-react';

export default function PhotoPreviewModal({ imageUrl, alt = 'Foto selfie absensi', onClose }) {
  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-lg w-full rounded-2xl bg-white p-2 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-3 -right-3 rounded-full bg-[#E11D48] p-1.5 text-white shadow-lg hover:bg-rose-700 cursor-pointer"
          aria-label="Tutup foto"
        >
          <X className="h-4 w-4" />
        </button>
        <img
          src={imageUrl}
          alt={alt}
          className="w-full max-h-[80vh] rounded-xl object-contain"
        />
      </div>
    </div>
  );
}
