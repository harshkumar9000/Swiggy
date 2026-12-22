import React from 'react';

const TONES = {
  orange: 'bg-lc-orange-soft text-lc-orange-dark border-[#ffd4ae]',
  solidOrange: 'bg-lc-orange text-white border-transparent',
  success: 'bg-[#E9F7EF] text-lc-success border-[#bde6ce]',
  warning: 'bg-[#FEF6E6] text-lc-warning border-[#f4dba4]',
  danger: 'bg-[#FDECEB] text-lc-danger border-[#f5c0bc]',
  muted: 'bg-[#F3F2EF] text-lc-muted border-[rgba(37,37,37,0.08)]',
  glass: 'lc-glass text-lc-ink',
};

export function Badge({ children, tone = 'orange', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${TONES[tone] || TONES.orange} ${className}`}
    >
      {children}
    </span>
  );
}
