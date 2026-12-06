import { X } from 'lucide-react'

export default function ImageModal({ src, title, onClose }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <button
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-slate-700"
        aria-label="Tutup"
      >
        <X size={20} />
      </button>
      <div className="max-h-full max-w-full" onClick={(e) => e.stopPropagation()}>
        {title && <p className="mb-2 text-center text-sm text-white">{title}</p>}
        <img src={src} alt={title || 'Foto'} className="max-h-[85vh] max-w-full rounded-lg bg-white object-contain" />
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="mt-2 block text-center text-sm text-white underline"
        >
          Buka gambar asli
        </a>
      </div>
    </div>
  )
}
