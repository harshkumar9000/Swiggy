import React from 'react';

export function GlassPanel({ children, strong = false, className = '' }) {
  return (
    <div className={`${strong ? 'lc-glass-strong' : 'lc-glass'} rounded-[20px] ${className}`}>
      {children}
    </div>
  );
}
