import React from 'react';

export function DietaryMarker({ type = 'veg', showLabel = false, className = '' }) {
  const isVeg = type === 'veg';
  return (
    <span
      className={`inline-flex items-center gap-1.5 ${className}`}
      title={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
    >
      <span
        className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border-[1.5px] bg-white shrink-0 ${
          isVeg ? 'border-[#16834A]' : 'border-[#B83227]'
        }`}
        aria-hidden="true"
      >
        {isVeg ? (
          <span className="w-2 h-2 rounded-full bg-[#16834A]" />
        ) : (
          <span
            className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[7px] border-l-transparent border-r-transparent border-b-[#B83227]"
          />
        )}
      </span>
      <span className={showLabel ? 'text-xs font-medium text-lc-ink' : 'sr-only'}>
        {isVeg ? 'Veg' : 'Non-veg'}
      </span>
    </span>
  );
}
