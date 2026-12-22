import React from 'react';

export function SkeletonCard() {
  return (
    <div className="lc-card overflow-hidden animate-pulse" aria-hidden="true">
      <div className="aspect-[16/10] bg-[#f3ece4]" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-center">
          <div className="h-3.5 w-28 rounded bg-[#f3ece4]" />
          <div className="h-3.5 w-16 rounded bg-[#f3ece4]" />
        </div>
        <div className="h-5 w-4/5 rounded bg-[#efe4d9]" />
        <div className="h-3.5 w-2/3 rounded bg-[#f3ece4]" />
        <div className="pt-2 flex justify-between items-center border-t border-[rgba(37,37,37,0.06)]">
          <div className="h-6 w-20 rounded bg-[#efe4d9]" />
          <div className="h-9 w-28 rounded-xl bg-[#f3ece4]" />
        </div>
      </div>
    </div>
  );
}
