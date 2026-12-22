import React from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { Button } from '../ui/Button';

export function EmptyState({
  icon: Icon = UtensilsCrossed,
  title = 'Nothing here right now',
  description = 'Try clearing your filters or check back closer to closing time.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="lc-card p-8 sm:p-10 text-center max-w-lg mx-auto">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-lc-orange-soft text-lc-orange-dark flex items-center justify-center mb-4">
        <Icon className="w-7 h-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-lc-ink">{title}</h3>
      <p className="text-sm text-lc-muted mt-1.5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
