import React from 'react';
import { motion } from 'framer-motion';

export function Chip({ active = false, children, icon: Icon, onClick, className = '' }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-all duration-150 border whitespace-nowrap cursor-pointer ${
        active
          ? 'bg-lc-orange text-white border-lc-orange shadow-[0_6px_16px_rgba(252,128,25,0.28)]'
          : 'bg-white text-lc-ink border-[rgba(37,37,37,0.1)] hover:border-lc-orange/50 hover:bg-lc-orange-soft/50'
      } ${className}`}
    >
      {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
      {children}
    </motion.button>
  );
}
