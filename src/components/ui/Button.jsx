import React from 'react';
import { motion } from 'framer-motion';

const VARIANTS = {
  primary:
    'bg-lc-orange hover:bg-lc-orange-dark text-white shadow-[0_8px_20px_rgba(252,128,25,0.28)] border border-transparent',
  secondary:
    'bg-lc-orange-soft hover:bg-[#ffe4cc] text-lc-orange-dark border border-[#ffd4ae]',
  outline:
    'bg-white hover:bg-[#fffaf5] text-lc-ink border border-[rgba(37,37,37,0.14)]',
  ghost:
    'bg-transparent hover:bg-lc-orange-soft/70 text-lc-ink border border-transparent',
  danger:
    'bg-lc-danger hover:bg-[#b1332a] text-white border border-transparent shadow-[0_6px_16px_rgba(200,60,50,0.22)]',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-xl',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-5 text-[15px] gap-2 rounded-2xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  onClick,
  ...props
}) {
  const isDisabled = disabled || loading;
  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      onClick={onClick}
      className={`inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && (
        <span
          className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </motion.button>
  );
}
