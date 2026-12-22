import React, { useMemo } from 'react';

function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function isFinderModule(r, c, size) {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= size - 7;
  const inBottomLeft = r >= size - 7 && c < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function finderValue(r, c, size) {
  const lr = r >= size - 7 ? r - (size - 7) : r;
  const lc = c >= size - 7 ? c - (size - 7) : c;
  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return 1;
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return 1;
  return 0;
}

export function PickupQrToken({ code = 'LC-0000', size = 128 }) {
  const grid = useMemo(() => {
    const dim = 21;
    const seed = hashString(String(code));
    const cells = [];
    for (let r = 0; r < dim; r += 1) {
      for (let c = 0; c < dim; c += 1) {
        let on = false;
        if (isFinderModule(r, c, dim)) {
          on = finderValue(r, c, dim) === 1;
        } else {
          const v = hashString(`${seed}-${r}-${c}`);
          on = v % 3 !== 0;
        }
        if (on) cells.push({ r, c });
      }
    }
    return { dim, cells };
  }, [code]);

  return (
    <div className="inline-flex flex-col items-center gap-2 p-3 bg-white rounded-2xl border border-[rgba(37,37,37,0.08)] shadow-sm">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${grid.dim} ${grid.dim}`}
        role="img"
        aria-label={`Demo QR verification token for pickup code ${code}`}
        className="rounded-lg"
      >
        <rect width={grid.dim} height={grid.dim} fill="#FFFFFF" />
        {grid.cells.map(({ r, c }) => (
          <rect
            key={`${r}-${c}`}
            x={c}
            y={r}
            width={0.92}
            height={0.92}
            rx={0.18}
            fill="#252525"
          />
        ))}
      </svg>
      <span className="text-[11px] font-medium tracking-wide text-lc-muted uppercase">
        Demo Pickup Token
      </span>
    </div>
  );
}
