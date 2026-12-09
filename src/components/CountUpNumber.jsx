import { useEffect, useState } from 'react';

export default function CountUpNumber({
  value,
  decimals = 0,
  duration = 650,
  fallback = '—',
  className = '',
}) {
  const numericValue =
    value === null || value === undefined || value === '' ? null : Number(value);
  const [displayValue, setDisplayValue] = useState(numericValue ?? 0);

  useEffect(() => {
    if (numericValue === null || Number.isNaN(numericValue)) {
      return undefined;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayValue(numericValue);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(numericValue * eased);

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [numericValue, duration]);

  if (numericValue === null || Number.isNaN(numericValue)) {
    return <span className={`tabular-nums ${className}`}>{fallback}</span>;
  }

  return (
    <span className={`tabular-nums ${className}`}>
      {decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue)}
    </span>
  );
}
