import React from 'react';
import { MotionConfig } from 'framer-motion';
import { AppProvider } from '../store/AppContext';

export function Providers({ children }) {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>{children}</AppProvider>
    </MotionConfig>
  );
}
