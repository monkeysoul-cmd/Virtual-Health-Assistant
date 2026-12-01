'use client';
import React, { useEffect, useState } from 'react';

/**
 * Animated Diagnostic Likelihood Progress Bar
 * @param {{ value: number, color?: 'emerald' | 'amber' | 'rose' }} props
 */
export function LikelihoodBar({ value, color = 'emerald' }) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setWidth(value), 80);
    return () => clearTimeout(timer);
  }, [value]);

  const colorMap = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
  };

  return (
    <div className="likelihood-bar-track w-full mt-1.5 h-1.5 bg-slate-800 rounded-full overflow-hidden">
      <div
        className={`likelihood-bar-fill h-full rounded-full ${colorMap[color] || colorMap.emerald}`}
        style={{ width: `${width}%`, transition: 'width 0.6s cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
    </div>
  );
}

export default LikelihoodBar;
