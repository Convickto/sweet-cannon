import React, { useCallback, useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const completedRef = useRef(false);

  const handleStart = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setStarted(true);
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const start = performance.now();
    const duration = 700;
    let raf = 0;

    const step = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(step);
      } else {
        setReady(true);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ready, handleStart]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#33142e] text-white px-6">
      {/* Spinning Lollipop */}
      <div className="relative mb-6 flex flex-col items-center">
        <svg viewBox="0 0 120 120" className="w-24 h-24 animate-lollipop drop-shadow-lg" aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill="#ff5ca8" stroke="#3b1732" strokeWidth="6" />
          <path
            d="M60,60 m0,-36 a36,36 0 1,1 -0.1,0 M60,60 m0,-22 a22,22 0 1,0 0.1,0"
            fill="none"
            stroke="#fff5f8"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="60" cy="60" r="9" fill="#ffd63b" />
        </svg>
        <div className="w-3 h-10 -mt-2 rounded-b-full bg-[#ffe8cc] border-2 border-[#3b1732]" />
      </div>

      {/* Melt Logo */}
      <h1 className="font-candy text-4xl sm:text-5xl tracking-wide text-[#fff5f8] text-stroke-candy text-center mb-2">
        Sweet Cannon
      </h1>
      <p className="font-candy text-xl text-[#ffd63b] tracking-wider text-stroke-sm mb-8">
        Candy Defense
      </p>

      {/* Progress Bar */}
      <div className="w-64 h-4 rounded-full bg-[#4d2145] border-2 border-[#78396c] overflow-hidden mb-5">
        <div
          className="h-full bg-[#ff5ca8]"
          style={{ width: `${progress}%` }}
        />
      </div>

      {ready ? (
        <button
          type="button"
          disabled={started}
          onClick={handleStart}
          className="px-7 py-3 rounded-2xl bg-[#ffd63b] hover:bg-[#ffe169] active:scale-95 disabled:opacity-80 disabled:scale-95 text-[#3b1732] font-candy text-xl tracking-wide border-2 border-[#3b1732] shadow-[0_4px_0_#3b1732] transition-transform cursor-pointer whitespace-nowrap shrink-0"
        >
          Toque para começar
        </button>
      ) : (
        <p className="font-display font-bold text-sm text-pink-200 tabular-nums">Preparando calda... {progress}%</p>
      )}
    </div>
  );
};
