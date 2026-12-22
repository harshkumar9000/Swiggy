import React from 'react';
import { Clock } from 'lucide-react';
import { useNow } from '../../hooks/useNow';
import { formatCountdown, isEndingSoon } from '../../utils/time';

export function CountdownText({ pickupEnd, showIcon = true, className = '' }) {
  const nowMs = useNow(1000);
  const text = formatCountdown(pickupEnd, nowMs);
  const urgent = isEndingSoon(pickupEnd, nowMs, 45);
  const ended = text === 'Ended';

  return (
    <span
      className={`inline-flex items-center gap-1 font-medium tabular-nums ${
        ended
          ? 'text-lc-muted'
          : urgent
            ? 'text-lc-danger'
            : 'text-lc-orange-dark'
      } ${className}`}
    >
      {showIcon && <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{ended ? 'Window ended' : `${text} left`}</span>
    </span>
  );
}
