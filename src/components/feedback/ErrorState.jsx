import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div
      className="lc-card p-6 border-[#f5c0bc] bg-[#fffaf9] text-center max-w-md mx-auto"
      role="alert"
    >
      <div className="w-12 h-12 rounded-2xl bg-[#FDECEB] text-lc-danger mx-auto flex items-center justify-center mb-3">
        <AlertCircle className="w-6 h-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-lc-ink">{title}</h3>
      {message && <p className="text-sm text-lc-muted mt-1">{message}</p>}
      {onRetry && (
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
