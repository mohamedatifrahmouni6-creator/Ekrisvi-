import {useState} from 'react';

interface EkrisviLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<EkrisviLogoProps['size']>, string> = {
  sm: 'w-10 h-10 rounded-[22.5%]',
  md: 'w-16 h-16 rounded-[22.5%]',
  lg: 'w-28 h-28 sm:w-32 sm:h-32 rounded-[22.5%]',
};

const FALLBACK_TEXT_CLASSES: Record<NonNullable<EkrisviLogoProps['size']>, string> = {
  sm: 'text-2xl',
  md: 'text-4xl',
  lg: 'text-6xl sm:text-7xl',
};

export function EkrisviLogo({size = 'lg', className = ''}: EkrisviLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-b from-[#EE2B22] to-[#D91911] shadow-[0_12px_28px_-6px_rgba(217,25,17,0.38)] ring-1 ring-black/5 select-none shrink-0 flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgFailed ? (
        <img
          src="/assets/aistudio/IMG_2021_c64c8c20.jpeg"
          alt="Ekrisvi red app icon with white Sigma symbol"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-[1.08]"
        />
      ) : (
        <span
          aria-hidden="true"
          className={`font-serif font-semibold text-white leading-none ${FALLBACK_TEXT_CLASSES[size]}`}
        >
          ∑
        </span>
      )}
    </div>
  );
}
