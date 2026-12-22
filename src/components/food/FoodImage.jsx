import React, { useState } from 'react';
import { Utensils } from 'lucide-react';

export function FoodImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[16/10]',
  children,
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#f8efe6] ${aspectClass} ${className}`}>
      {!failed && src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF1E5] via-[#ffe2c8] to-[#ffd2ad] text-lc-orange-dark p-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/80 flex items-center justify-center shadow-sm mb-2">
            <Utensils className="w-6 h-6" aria-hidden="true" />
          </div>
          <span className="text-xs font-medium text-lc-ink/80 line-clamp-2 max-w-[180px]">
            {alt}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
