import { useEffect, useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Displays the brand's productImageUrl with a polished illustrated Manuka Honey jar fallback
 * so the start and victory screens never render a broken image frame.
 */
export function ProductImage({ src, alt, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#fff2be] via-[#f5cb52] to-[#c98718] border border-[#b57b14]/50 shadow-inner p-3 text-[#2a1b08] ${className}`}
      >
        <svg viewBox="0 0 80 96" className="w-4/5 h-4/5 drop-shadow-sm" aria-hidden="true">
          <rect x="20" y="6" width="40" height="14" rx="4" fill="#d4a437" stroke="#6e4b09" strokeWidth="2.5" />
          <rect x="12" y="20" width="56" height="66" rx="14" fill="#b86b14" stroke="#4f2a04" strokeWidth="2.5" />
          <rect x="16" y="34" width="48" height="34" rx="3" fill="#fbf5e6" stroke="#b38728" strokeWidth="1.8" />
          <text x="40" y="49" textAnchor="middle" fill="#1e150b" fontSize="9.5" fontWeight="800">
            MANUKA
          </text>
          <text x="40" y="61" textAnchor="middle" fill="#a86d10" fontSize="9" fontWeight="800">
            UMF 15+
          </text>
          <rect x="21" y="26" width="6" height="52" rx="3" fill="rgba(255,255,255,0.34)" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover rounded-2xl border border-[rgba(255,220,128,0.45)] shadow-[0_10px_28px_rgba(0,0,0,0.4)] bg-[#ffd700] ${className}`}
    />
  );
}
