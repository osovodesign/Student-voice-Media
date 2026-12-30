export type WordmarkVariant = 'primary' | 'compact' | 'reversed' | 'mark';

interface WordmarkProps {
  variant?: WordmarkVariant;
  className?: string;
}

export function Wordmark({ variant = 'primary', className = '' }: WordmarkProps) {
  if (variant === 'mark') {
    return (
      <span
        className={`font-editorial inline-block font-semibold tracking-[0.06em] text-[1.125rem] leading-none text-[#242323] whitespace-nowrap shrink-0 select-none ${className}`}
        aria-label="Student Voice Media"
      >
        SVM
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <span
        className={`font-editorial inline-block font-semibold tracking-[0.06em] text-[0.95rem] sm:text-[1.05rem] leading-none text-[#242323] whitespace-nowrap shrink-0 select-none ${className}`}
      >
        STUDENT VOICE MEDIA
      </span>
    );
  }

  if (variant === 'reversed') {
    return (
      <span
        className={`font-editorial inline-block font-semibold tracking-[0.07em] text-[1.125rem] leading-none text-white whitespace-nowrap shrink-0 select-none ${className}`}
      >
        STUDENT VOICE MEDIA
      </span>
    );
  }

  return (
    <span
      className={`font-editorial inline-block font-semibold tracking-[0.07em] text-[1.125rem] sm:text-[1.25rem] leading-none text-[#242323] whitespace-nowrap shrink-0 select-none ${className}`}
    >
      STUDENT VOICE MEDIA
    </span>
  );
}
